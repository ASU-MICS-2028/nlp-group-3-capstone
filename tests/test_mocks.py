"""WP0: the mock services in shared/mocks/."""
import asyncio
import json
import re
import wave
from pathlib import Path

import pytest

from shared import mocks
from shared.contracts import ELEMENT_ID, AppSpec, BuildEvent, ChangeRequest, DesignSpec, ImageRef, Transcript
from shared.mocks.build import PAGES, SAMPLE_APP, element_ids

EXAMPLES = Path(__file__).resolve().parent.parent / "shared" / "contracts" / "examples"


def load(name: str) -> dict:
    return json.loads((EXAMPLES / f"{name}.json").read_text())


def run(coro):
    return asyncio.run(coro)


# ---------- speech ----------

def test_speech_to_text_returns_a_transcript(tmp_path):
    audio = tmp_path / "note.webm"
    audio.write_bytes(b"fake audio")
    t = run(mocks.MockSpeechToText().transcribe(audio, language="tw"))
    assert isinstance(t, Transcript) and t.language == "tw" and "barbershop" in t.text


def test_speech_to_text_can_be_told_what_to_return(tmp_path):
    audio = tmp_path / "note.webm"
    audio.write_bytes(b"x")
    assert run(mocks.MockSpeechToText("Make it green.").transcribe(audio)).text == "Make it green."


def test_speech_to_text_needs_a_real_file(tmp_path):
    with pytest.raises(FileNotFoundError):
        run(mocks.MockSpeechToText().transcribe(tmp_path / "missing.webm"))


def test_text_to_speech_writes_a_wav_file(tmp_path):
    path = run(mocks.MockTextToSpeech(out_dir=tmp_path).speak("Shall I build it?"))
    with wave.open(str(path)) as w:
        assert w.getframerate() == 16000 and w.getnframes() > 0


# ---------- image to spec ----------

def test_image_to_spec_uses_the_given_image():
    img = ImageRef(id="my-sketch", filename="s.jpg", url="/api/uploads/s.jpg", screen="order page")
    spec = run(mocks.MockImageToSpec().describe([img], ["layout", "colors"]))
    assert isinstance(spec, DesignSpec)
    assert spec.images == [img] and spec.copy_parts == ["layout", "colors"]
    assert all(s.image_id == "my-sketch" and s.name == "order page" for s in spec.screens)


def test_image_to_spec_needs_an_image():
    with pytest.raises(ValueError):
        run(mocks.MockImageToSpec().describe([], ["layout"]))


# ---------- build engine ----------

@pytest.fixture
def engine(tmp_path):
    return mocks.MockBuildEngine(output_dir=tmp_path, base_url="https://mesora.example")


def spec() -> AppSpec:
    return AppSpec.model_validate(load("AppSpec"))


def test_build_produces_a_ready_result_and_files(engine, tmp_path):
    events: list[BuildEvent] = []

    async def collect(ev):
        events.append(ev)

    result = run(engine.build(spec(), collect))
    assert result.status == "ready" and result.version == 1
    assert result.preview_url == "https://mesora.example/p/fade-lab-bookings/v1/"
    assert (tmp_path / "fade-lab-bookings" / "v1" / "index.html").exists()
    assert [e.stage for e in events] == ["queued", "understanding", "building", "checking", "deploying", "ready"]
    assert events[-1].message == result.summary


def test_build_reports_the_sample_apps_element_ids(engine):
    result = run(engine.build(spec()))
    assert result.element_ids == load("BuildResult")["element_ids"]


def test_build_refuses_an_unconfirmed_spec(engine):
    s = spec().model_copy(update={"confirmed": False, "confirmed_at": None})
    with pytest.raises(ValueError, match="confirmed"):
        run(engine.build(s))


def test_apply_changes_makes_a_new_version(engine, tmp_path):
    run(engine.build(spec()))
    change = ChangeRequest.model_validate(load("ChangeRequest"))
    result = run(engine.apply_changes(change))
    assert result.version == 2
    assert "book.change-notice.1" in result.element_ids
    page = (tmp_path / "fade-lab-bookings" / "v2" / "index.html").read_text()
    assert "Make this bigger and green." in page
    assert "change-notice" not in (tmp_path / "fade-lab-bookings" / "v1" / "index.html").read_text()


def test_apply_changes_escapes_what_the_user_said(engine, tmp_path):
    run(engine.build(spec()))
    data = load("ChangeRequest") | {"items": [], "general_instruction": "<script>alert(1)</script>"}
    run(engine.apply_changes(ChangeRequest.model_validate(data)))
    page = (tmp_path / "fade-lab-bookings" / "v2" / "index.html").read_text()
    assert "<script>alert(1)" not in page and "&lt;script&gt;" in page


def test_apply_changes_needs_an_existing_version(engine):
    with pytest.raises(FileNotFoundError):
        run(engine.apply_changes(ChangeRequest.model_validate(load("ChangeRequest"))))


# ---------- factories ----------

def test_factories_return_mocks_by_default(monkeypatch, tmp_path):
    for var in ("STT", "TTS", "IMAGE_TO_SPEC", "BUILD_ENGINE"):
        monkeypatch.delenv(var, raising=False)
    assert isinstance(mocks.speech_to_text(), mocks.MockSpeechToText)
    assert isinstance(mocks.build_engine(tmp_path), mocks.MockBuildEngine)


def test_factories_refuse_unknown_implementations(monkeypatch):
    monkeypatch.setenv("STT", "whisper")
    with pytest.raises(NotImplementedError, match="STT=whisper"):
        mocks.speech_to_text()


# ---------- sample app ----------

def test_sample_app_ids_follow_the_rules():
    for page_id, page in PAGES.items():
        ids = re.findall(r'data-mesora-id="([^"]+)"', (SAMPLE_APP / page).read_text())
        assert ids and len(ids) == len(set(ids)), page
        for i in ids:
            assert re.match(ELEMENT_ID, i) and i.startswith(page_id + "."), i


def test_example_change_request_points_at_real_elements():
    ids = set(element_ids(SAMPLE_APP))
    for item in load("ChangeRequest")["items"]:
        assert set(item["element_ids"]) <= ids


def test_sample_app_avoids_banned_design_patterns():
    css = (SAMPLE_APP / "style.css").read_text()
    pages = "".join((SAMPLE_APP / p).read_text() for p in PAGES.values())
    assert "gradient" not in css
    assert not re.search(r"\b(Inter|Roboto|Poppins|Montserrat)\b", css)
    assert "text-transform: uppercase" not in css
    assert "prefers-reduced-motion" in css
    assert "localhost" not in pages
