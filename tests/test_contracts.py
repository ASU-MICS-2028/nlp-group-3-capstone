"""WP0: the v2 shared contracts in shared/contracts/."""
import json
import re
from pathlib import Path

import pytest
from pydantic import ValidationError

from core.events import Event
from shared.contracts import ALL, ELEMENT_ID, AppSpec, BuildEvent, BuildResult, ChangeRequest, StyleTokens
from shared.contracts.export import SCHEMA_DIR, render, schemas

EXAMPLES = Path(__file__).resolve().parent.parent / "shared" / "contracts" / "examples"


def load(name: str) -> dict:
    return json.loads((EXAMPLES / f"{name}.json").read_text())


@pytest.mark.parametrize("name", sorted(ALL))
def test_example_validates(name):
    ALL[name].model_validate(load(name))


@pytest.mark.parametrize("name", sorted(ALL))
def test_committed_schema_is_up_to_date(name):
    path = SCHEMA_DIR / f"{name}.json"
    assert path.exists(), f"run: python -m shared.contracts.export"
    assert path.read_text() == render(schemas()[name]), "schema is stale; run: python -m shared.contracts.export"


def test_every_contract_has_an_example_and_a_schema():
    assert {p.stem for p in EXAMPLES.glob("*.json")} == set(ALL)
    assert {p.stem for p in SCHEMA_DIR.glob("*.json")} == set(ALL)


def test_unknown_fields_are_rejected():
    data = load("Transcript") | {"txet": "typo"}
    with pytest.raises(ValidationError):
        ALL["Transcript"].model_validate(data)


# ---------- AppSpec ----------

def test_cannot_confirm_with_open_questions():
    data = load("AppSpec") | {"open_questions": ["What are the opening hours?"]}
    with pytest.raises(ValidationError, match="open_questions"):
        AppSpec.model_validate(data)


def test_unconfirmed_spec_may_have_open_questions():
    data = load("AppSpec") | {"open_questions": ["What are the opening hours?"], "confirmed": False, "confirmed_at": None}
    assert AppSpec.model_validate(data).open_questions


def test_section_entity_must_exist():
    data = load("AppSpec")
    data["pages"][0]["sections"][1]["entity"] = "Haircut"
    with pytest.raises(ValidationError, match="unknown entity 'Haircut'"):
        AppSpec.model_validate(data)


def test_page_ids_are_unique():
    data = load("AppSpec")
    data["pages"][1]["id"] = "book"
    with pytest.raises(ValidationError, match="unique"):
        AppSpec.model_validate(data)


def test_colours_must_be_hex():
    style = load("AppSpec")["style"]
    style["colors"]["accent"] = "blue"
    with pytest.raises(ValidationError, match="hex"):
        StyleTokens.model_validate(style)


def _luminance(hex_colour: str) -> float:
    rgb = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(a: str, b: str) -> float:
    hi, lo = sorted((_luminance(a), _luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


@pytest.mark.parametrize("fg,bg", [("text", "bg"), ("text_muted", "bg"), ("text", "surface"), ("text_muted", "surface"),
                                   ("accent", "bg"), ("danger", "bg")])
def test_example_style_passes_wcag_aa(fg, bg):
    colors = load("AppSpec")["style"]["colors"]
    assert contrast(colors[fg], colors[bg]) >= 4.5, f"{fg} on {bg}"


def test_white_text_on_accent_passes_wcag_aa():
    assert contrast("#ffffff", load("AppSpec")["style"]["colors"]["accent"]) >= 4.5


# ---------- ChangeRequest ----------

def test_element_ids_must_match_the_pattern():
    data = load("ChangeRequest")
    data["items"][0]["element_ids"] = ["submit button"]
    with pytest.raises(ValidationError, match="page.component.1"):
        ChangeRequest.model_validate(data)


def test_change_item_needs_element_ids_or_a_box():
    data = load("ChangeRequest")
    data["items"][1]["element_ids"] = []
    with pytest.raises(ValidationError, match="element_ids or a box"):
        ChangeRequest.model_validate(data)


def test_box_must_fit_inside_the_page():
    data = load("ChangeRequest")
    data["items"][0]["box"] = {"x": 0.8, "y": 0.1, "width": 0.5, "height": 0.1}
    with pytest.raises(ValidationError, match="fit inside"):
        ChangeRequest.model_validate(data)


def test_change_request_cannot_be_empty():
    data = load("ChangeRequest") | {"items": [], "general_instruction": None}
    with pytest.raises(ValidationError, match="at least one item"):
        ChangeRequest.model_validate(data)


def test_general_instruction_alone_is_enough():
    data = load("ChangeRequest") | {"items": [], "general_instruction": "Use a darker blue everywhere."}
    assert ChangeRequest.model_validate(data).general_instruction


# ---------- BuildResult and BuildEvent ----------

def test_ready_build_needs_a_preview_url():
    data = load("BuildResult") | {"preview_url": None}
    with pytest.raises(ValidationError, match="preview_url"):
        BuildResult.model_validate(data)


def test_failed_build_needs_an_error():
    data = load("BuildResult") | {"status": "failed", "error": None}
    with pytest.raises(ValidationError, match="error"):
        BuildResult.model_validate(data)


def test_example_urls_never_use_localhost():
    text = json.dumps(load("BuildResult"))
    assert "localhost" not in text and "127.0.0.1" not in text


def test_example_element_ids_match_the_pattern():
    for i in load("BuildResult")["element_ids"]:
        assert re.match(ELEMENT_ID, i), i


def test_build_event_travels_inside_the_existing_event():
    ev = BuildEvent.model_validate(load("BuildEvent"))
    wrapped = Event(type="status", agent="build", detail=ev.message, data=ev.model_dump(mode="json"))
    assert BuildEvent.model_validate(wrapped.data) == ev


# ---------- TypeScript export ----------

def _walk(node, path=""):
    if isinstance(node, dict):
        yield path, node
        for k, v in node.items():
            yield from _walk(v, f"{path}/{k}")
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from _walk(v, f"{path}/{i}")


def test_ts_export_keeps_only_model_titles():
    """Field titles make json2ts emit an alias per field and rename clashing models (Entity -> Entity1)."""
    from shared.contracts.export import ts_wrapper
    wrapper = ts_wrapper()
    titled = {p for p, n in _walk(wrapper) if "title" in n and not p.endswith("/properties")}  # a field named title is fine
    allowed = {""} | {f"/$defs/{name}" for name in wrapper["$defs"]}
    assert titled <= allowed, sorted(titled - allowed)
    assert {"AppSpec", "Entity", "Screen", "CheckResult", "ChangeRequest"} <= set(wrapper["$defs"])


def test_ts_export_refs_have_no_siblings():
    """A $ref next to a description makes json2ts emit duplicates (CheckResult1, CheckResult2, ...)."""
    from shared.contracts.export import ts_wrapper
    bad = [p for p, n in _walk(ts_wrapper()) if "$ref" in n and len(n) > 1]
    assert not bad, bad
