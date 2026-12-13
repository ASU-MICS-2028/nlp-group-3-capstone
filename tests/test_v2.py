"""Workspace v2 endpoints (WP1): build from an AppSpec, list versions, serve previews safely."""
import asyncio
import importlib
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

EXAMPLE_SPEC = Path(__file__).resolve().parent.parent / "shared" / "contracts" / "examples" / "AppSpec.json"
PROJECT = "fade-lab-bookings"   # the slug of the example spec's project name


@pytest.fixture
def gw(tmp_path, monkeypatch):
    """A fresh gateway module whose workspace is a temporary folder."""
    monkeypatch.setenv("WORKSPACE_DIR", str(tmp_path))
    monkeypatch.setenv("BUILD_STAGE_DELAY", "0")
    import server.app
    return importlib.reload(server.app)


@pytest.fixture
def client(gw):
    with TestClient(gw.app) as c:
        c.get("/")   # gets the session cookie
        yield c


def spec() -> dict:
    """The example AppSpec as a dict."""
    return json.loads(EXAMPLE_SPEC.read_text())


def listen(gw, client) -> asyncio.Queue:
    """A queue that receives every event this client's session sends over SSE."""
    sid = client.cookies["sid"]
    session = gw.Session(sid)
    gw.SESSIONS[sid] = session
    queue = asyncio.Queue()
    session.listeners.add(queue)
    return queue


def test_build_returns_result_and_streams_stages(gw, client):
    queue = listen(gw, client)
    r = client.post("/api/v2/build", json=spec())
    assert r.status_code == 200, r.text
    result = r.json()
    assert result["project_id"] == PROJECT
    assert result["version"] == 1
    assert result["status"] == "ready"
    assert result["preview_url"] == f"/p/{PROJECT}/v1/"

    stages = []
    while not queue.empty():
        ev = queue.get_nowait()
        assert ev["type"] == "status" and ev["agent"] == "build"
        assert ev["detail"] == ev["data"]["message"]
        stages.append(ev["data"]["stage"])
    assert stages[0] == "queued"
    assert stages[-1] == "ready"


def test_versions_lists_built_versions(client):
    client.post("/api/v2/build", json=spec())
    r = client.get(f"/api/v2/projects/{PROJECT}/versions")
    assert r.status_code == 200
    versions = r.json()
    assert len(versions) == 1
    assert versions[0]["version"] == 1
    assert versions[0]["preview_url"] == f"/p/{PROJECT}/v1/"


def test_preview_serves_files_sandboxed(client):
    client.post("/api/v2/build", json=spec())
    page = client.get(f"/p/{PROJECT}/v1/")
    assert page.status_code == 200
    assert "data-mesora-id" in page.text
    assert page.headers["content-security-policy"] == "sandbox allow-scripts allow-forms"
    css = client.get(f"/p/{PROJECT}/v1/style.css")
    assert css.status_code == 200
    assert css.headers["content-type"].startswith("text/css")


@pytest.mark.parametrize("path", [
    "%2e%2e/results/v1.json",            # the saved result, one folder up
    "..%2fresults%2fv1.json",
    "%2e%2e/%2e%2e/%2e%2e/%2e%2e/etc/passwd",
    "%2fetc%2fpasswd",                   # an absolute path
    "missing.html",
])
def test_preview_blocks_paths_outside_the_version(client, path):
    client.post("/api/v2/build", json=spec())
    r = client.get(f"/p/{PROJECT}/v1/{path}")
    assert r.status_code == 404


def test_invalid_spec_is_rejected(client):
    bad = spec()
    bad["pages"] = "not a list"
    assert client.post("/api/v2/build", json=bad).status_code == 422
    typo = spec()
    typo["project_nmae"] = "x"   # unknown fields are an error
    assert client.post("/api/v2/build", json=typo).status_code == 422


def test_unconfirmed_spec_is_rejected(client):
    draft = spec()
    draft["confirmed"] = False
    draft["confirmed_at"] = None
    assert client.post("/api/v2/build", json=draft).status_code == 422


def test_unknown_project_and_version(client):
    assert client.get("/api/v2/projects/nope/versions").status_code == 404
    assert client.get("/api/v2/projects/..%2f..%2fetc/versions").status_code == 404
    assert client.get("/p/nope/v1/").status_code == 404
    client.post("/api/v2/build", json=spec())
    assert client.get(f"/p/{PROJECT}/v9/").status_code == 404


def test_second_build_while_busy_is_refused(gw, client):
    listen(gw, client)
    gw.SESSIONS[client.cookies["sid"]].busy = "Building your app"
    assert client.post("/api/v2/build", json=spec()).status_code == 409


def test_failed_build_reports_the_error(gw, client, monkeypatch):
    class BrokenEngine:
        async def build(self, spec, on_event=None):
            raise RuntimeError("disk full")

    monkeypatch.setattr(gw.v2, "make_engine", BrokenEngine)
    queue = listen(gw, client)
    r = client.post("/api/v2/build", json=spec())
    assert r.status_code == 500
    assert "disk full" in r.json()["detail"]

    last = None
    while not queue.empty():
        last = queue.get_nowait()
    assert last["data"]["stage"] == "failed"
    assert "disk full" in last["data"]["message"]
    assert gw.SESSIONS[client.cookies["sid"]].busy is None


def test_old_ui_still_served(client):
    assert client.get("/").status_code == 200
    assert client.get("/api/state").status_code == 200


def test_cancel_with_nothing_running(client):
    assert client.post("/api/v2/build/cancel").status_code == 409


def test_cancel_stops_a_running_build(gw, client, monkeypatch):
    import threading
    import time

    class SlowEngine:
        async def build(self, spec, on_event=None):
            await asyncio.sleep(30)

    monkeypatch.setattr(gw.v2, "make_engine", SlowEngine)
    listen(gw, client)
    session = gw.SESSIONS[client.cookies["sid"]]

    answers = []

    def start_build():
        """Send the build request from another thread, since it waits until the build ends."""
        answers.append(client.post("/api/v2/build", json=spec()))

    worker = threading.Thread(target=start_build)
    worker.start()
    end = time.time() + 5
    while session.busy is None and time.time() < end:
        time.sleep(0.02)
    assert session.busy is not None

    assert client.post("/api/v2/build/cancel").status_code == 200
    worker.join(5)
    assert answers[0].status_code == 409
    assert session.busy is None


def change_request(base_version: int = 1) -> dict:
    """The example ChangeRequest, pointed at a version of the example project."""
    example = Path(__file__).resolve().parent.parent / "shared" / "contracts" / "examples" / "ChangeRequest.json"
    data = json.loads(example.read_text())
    data["base_version"] = base_version
    return data


def test_changes_make_the_next_version(gw, client):
    client.post("/api/v2/build", json=spec())
    queue = listen(gw, client)
    r = client.post("/api/v2/changes", json=change_request())
    assert r.status_code == 200, r.text
    result = r.json()
    assert result["version"] == 2
    assert result["preview_url"] == f"/p/{PROJECT}/v2/"

    # The mock adds a visible notice listing the instructions.
    page = client.get(f"/p/{PROJECT}/v2/").text
    assert "Make this bigger and green." in page

    versions = client.get(f"/api/v2/projects/{PROJECT}/versions").json()
    numbers = [v["version"] for v in versions]
    assert numbers == [2, 1]

    stages = []
    while not queue.empty():
        stages.append(queue.get_nowait()["data"]["stage"])
    assert stages[-1] == "ready"


def test_changes_reject_bad_requests(client):
    client.post("/api/v2/build", json=spec())
    empty = change_request()
    empty["items"] = []           # no items and no general instruction
    assert client.post("/api/v2/changes", json=empty).status_code == 422
    unplaced = change_request()
    unplaced["items"][0]["element_ids"] = []
    unplaced["items"][0]["box"] = None   # an item needs element ids or a box
    assert client.post("/api/v2/changes", json=unplaced).status_code == 422


def test_changes_unknown_project_or_version(client):
    missing = change_request()
    missing["project_id"] = "nope"
    assert client.post("/api/v2/changes", json=missing).status_code == 404
    client.post("/api/v2/build", json=spec())
    assert client.post("/api/v2/changes", json=change_request(base_version=7)).status_code == 404


def test_changes_while_busy_are_refused(gw, client):
    client.post("/api/v2/build", json=spec())
    listen(gw, client)
    gw.SESSIONS[client.cookies["sid"]].busy = "Building your app"
    assert client.post("/api/v2/changes", json=change_request()).status_code == 409


def test_bridge_is_added_to_html_only(client):
    client.post("/api/v2/build", json=spec())
    page = client.get(f"/p/{PROJECT}/v1/").text
    assert "mesora:select" in page
    assert page.index("mesora:select") < page.rindex("</body>")
    css = client.get(f"/p/{PROJECT}/v1/style.css").text
    assert "mesora" not in css


# ---------- slice 3: voice ----------

def wav_bytes() -> bytes:
    """A tenth of a second of silence as a WAV file."""
    import io
    import wave
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16000)
        w.writeframes(b"\x00\x00" * 1600)
    return buffer.getvalue()


def test_voice_returns_a_transcript_and_plays_back(client):
    r = client.post("/api/v2/voice", files={"audio": ("note.webm", b"fake-opus-bytes", "audio/webm;codecs=opus")})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["transcript"]["provider"] == "mock"
    assert body["transcript"]["text"]
    assert body["audio_url"].startswith("/api/v2/voice/") and body["audio_url"].endswith(".webm")

    played = client.get(body["audio_url"])
    assert played.status_code == 200
    assert played.content == b"fake-opus-bytes"


def test_voice_accepts_wav(client):
    r = client.post("/api/v2/voice", files={"audio": ("note.wav", wav_bytes(), "audio/wav")})
    assert r.status_code == 200, r.text
    assert r.json()["audio_url"].endswith(".wav")


def test_voice_rejects_bad_uploads(gw, client, monkeypatch):
    not_audio = client.post("/api/v2/voice", files={"audio": ("page.html", b"<script>", "text/html")})
    assert not_audio.status_code == 415
    empty = client.post("/api/v2/voice", files={"audio": ("note.webm", b"", "audio/webm")})
    assert empty.status_code == 422
    missing = client.post("/api/v2/voice")
    assert missing.status_code == 422

    import server.v2 as v2
    monkeypatch.setattr(v2, "VOICE_MAX", 10)
    too_big = client.post("/api/v2/voice", files={"audio": ("note.webm", b"x" * 11, "audio/webm")})
    assert too_big.status_code == 413


def test_voice_reports_a_failed_transcription(client, monkeypatch):
    import server.v2 as v2

    class BrokenSpeech:
        async def transcribe(self, audio, language="en"):
            raise RuntimeError("provider down")

    monkeypatch.setattr(v2, "speech_to_text", lambda: BrokenSpeech())
    r = client.post("/api/v2/voice", files={"audio": ("note.webm", b"abc", "audio/webm")})
    assert r.status_code == 502
    assert "provider down" not in r.text   # no internals in the message


def test_voice_playback_is_private_to_the_session(gw, client):
    url = client.post("/api/v2/voice", files={"audio": ("note.webm", b"mine", "audio/webm")}).json()["audio_url"]
    with TestClient(gw.app) as other:
        other.get("/")
        assert other.get(url).status_code == 404


@pytest.mark.parametrize("name", ["..%2f..%2fstate.json", "%2e%2e", "short.webm", "aaaaaaaaaaaaaaaaaaaa.html"])
def test_voice_playback_blocks_bad_names(client, name):
    assert client.get(f"/api/v2/voice/{name}").status_code == 404


# ---------- slice 3: developer view ----------

def test_developer_view_lists_and_reads_files(client):
    client.post("/api/v2/build", json=spec())
    files = client.get(f"/api/v2/projects/{PROJECT}/v1/files")
    assert files.status_code == 200
    names = files.json()["files"]
    assert "index.html" in names and "style.css" in names

    page = client.get(f"/api/v2/projects/{PROJECT}/v1/file", params={"path": "index.html"})
    assert page.status_code == 200
    assert "data-mesora-id" in page.json()["content"]
    assert "MesoraBridge" not in page.json()["content"]   # the code as built, without the preview bridge


def test_developer_view_map_is_empty_without_a_python_api(client):
    client.post("/api/v2/build", json=spec())
    r = client.get(f"/api/v2/projects/{PROJECT}/v1/map")
    assert r.status_code == 200
    assert r.json() == {"nodes": [], "edges": []}


def test_developer_view_exports_a_zip(client):
    import io
    import zipfile
    client.post("/api/v2/build", json=spec())
    r = client.get(f"/api/v2/projects/{PROJECT}/v1/export")
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/zip"
    assert f'filename="{PROJECT}-v1.zip"' in r.headers["content-disposition"]
    names = zipfile.ZipFile(io.BytesIO(r.content)).namelist()
    assert f"{PROJECT}-v1/index.html" in names
    assert not any("results" in n for n in names)


@pytest.mark.parametrize("path", ["../results/v1.json", "..%2fresults%2fv1.json", "/etc/passwd", "../../../etc/passwd", "missing.html"])
def test_developer_view_blocks_paths_outside_the_version(client, path):
    client.post("/api/v2/build", json=spec())
    r = client.get(f"/api/v2/projects/{PROJECT}/v1/file", params={"path": path})
    assert r.status_code == 404


@pytest.mark.parametrize("endpoint", ["files", "map", "export", "file?path=index.html"])
def test_developer_view_unknown_project_or_version(client, endpoint):
    client.post("/api/v2/build", json=spec())
    assert client.get(f"/api/v2/projects/no-such-app/v1/{endpoint}").status_code == 404
    assert client.get(f"/api/v2/projects/{PROJECT}/v9/{endpoint}").status_code == 404
    assert client.get(f"/api/v2/projects/..%2f..%2fetc/v1/{endpoint}").status_code == 404
