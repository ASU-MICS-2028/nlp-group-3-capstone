"""v2 shared contracts (WP0). Every work package reads and writes these.

The Pydantic models here are the source of truth. `python -m shared.contracts.export` writes
JSON Schema to shared/contracts/schema/ and TypeScript types to shared/contracts/ts/, so the
frontend uses exactly the same shapes. Changing anything here needs approval from all four
members, the same rule as core/spec.py.

Flow: Transcript (WP2) and DesignSpec (WP3) -> AppSpec (confirmed by the user) -> build (WP4)
-> BuildResult, with BuildEvent updates on the way -> preview (WP1) -> ChangeRequest -> build ...
"""
import re
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from core.spec import Entity, Failure

CONTRACT_VERSION = "1"

HEX_COLOR = r"^#[0-9a-fA-F]{6}$"
# data-mesora-id="<page>.<component>.<n>", e.g. "book.submit-button.1"
ELEMENT_ID = r"^[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+(?:-[a-z0-9]+)*\.[0-9]+$"
SLUG = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"


class Contract(BaseModel):
    """Base for every contract: unknown fields are an error, so typos are caught early."""
    model_config = ConfigDict(extra="forbid")


# ---------- small shared parts ----------

class Box(Contract):
    """A rectangle as fractions (0 to 1) of the page or image it sits on, so it survives resizing."""
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    width: float = Field(gt=0, le=1)
    height: float = Field(gt=0, le=1)

    @model_validator(mode="after")
    def _inside(self) -> "Box":
        if self.x + self.width > 1.0001 or self.y + self.height > 1.0001:
            raise ValueError("box must fit inside the page (x + width and y + height at most 1)")
        return self


class StyleTokens(Contract):
    """Design tokens a generated app is styled with. Colours are named by job, not hue."""
    colors: dict[Literal["text", "text_muted", "bg", "surface", "line", "accent", "danger"], str] = Field(
        description="Hex colour per role, e.g. {'accent': '#0a6cff'}")
    font_display: str = Field(description="Font family for headings")
    font_body: str = Field(description="Font family for body text")
    radius_px: list[int] = Field(default=[8, 12, 20], description="About three corner radii, or [0] for square")
    density: Literal["compact", "comfortable", "spacious"] = "comfortable"

    @field_validator("colors")
    @classmethod
    def _hex(cls, v: dict[str, str]) -> dict[str, str]:
        bad = [k for k, c in v.items() if not re.match(HEX_COLOR, c)]
        if bad:
            raise ValueError(f"colours must be #rrggbb hex: {', '.join(bad)}")
        return v


# ---------- WP2: speech-to-text output ----------

class Transcript(Contract):
    """What speech-to-text returns for one recording."""
    text: str
    language: str = Field(default="en", description="BCP-47 tag, e.g. en, tw (Twi), ee (Ewe)")
    confidence: Optional[float] = Field(default=None, ge=0, le=1)
    duration_s: float = Field(ge=0)
    provider: str = Field(description="Which speech-to-text produced it, e.g. 'mock'")


# ---------- WP3: what an uploaded image says about the design ----------

class ImageRef(Contract):
    id: str = Field(pattern=SLUG)
    filename: str
    url: str = Field(description="Where the gateway serves it, e.g. /api/uploads/sketch.jpg")
    screen: str = Field(description="Which screen it shows, in the user's words, e.g. 'booking page'")


class Region(Contract):
    """One part of an uploaded screen, e.g. the header or the form."""
    id: str = Field(pattern=SLUG)
    kind: Literal["header", "nav", "hero", "form", "list", "table", "card", "detail", "chart", "text", "image", "footer", "other"]
    box: Box
    description: str
    components: list[str] = Field(default=[], description="e.g. ['text input: name', 'button: Book']")


class Screen(Contract):
    image_id: str
    name: str
    regions: list[Region]


class DesignSpec(Contract):
    """WP3 output: what to copy from the uploaded images. Merged into AppSpec.design."""
    images: list[ImageRef] = Field(min_length=1)
    copy_parts: list[Literal["everything", "layout", "colors", "typography", "content"]] = Field(
        min_length=1, description="What the user wants copied from the images")
    screens: list[Screen]
    tokens: Optional[StyleTokens] = Field(default=None, description="Colours and fonts read from the images")
    notes: list[str] = []


# ---------- the confirmed description of the app ----------

class Section(Contract):
    """One part of a page. The build engine turns each into components with element IDs."""
    id: str = Field(pattern=SLUG)
    kind: Literal["header", "nav", "hero", "form", "list", "table", "detail", "chart", "text", "footer", "custom"]
    title: str = ""
    entity: Optional[str] = Field(default=None, description="Entity it shows or edits, e.g. 'Booking'")
    fields: list[str] = Field(default=[], description="Field names of that entity shown here")
    actions: list[str] = Field(default=[], description="What the user can do here, e.g. 'book a time'")
    notes: str = ""


class Page(Contract):
    id: str = Field(pattern=SLUG, description="Used in URLs and element IDs, e.g. 'book'")
    title: str
    purpose: str
    audience: str = Field(description="Who uses this page, one of AppSpec.users")
    sections: list[Section] = Field(min_length=1)


class AppSpec(Contract):
    """The confirmed description of the app. Built from voice (WP2) and images (WP3), read by WP4.

    The backend part (entities, rules) reuses core.spec models, so the existing architect can turn
    it into an API Spec.
    """
    contract_version: Literal["1"] = CONTRACT_VERSION
    project_name: str
    purpose: str = Field(description="One or two sentences in the user's terms")
    app_type: Literal["booking", "inventory", "orders", "signup", "custom"]
    source: Literal["voice", "text", "image", "mixed"]
    language: str = Field(default="en", description="Language the user spoke, BCP-47")
    users: list[str] = Field(min_length=1, description="e.g. ['customers', 'barber']")
    pages: list[Page] = Field(min_length=1)
    entities: list[Entity] = Field(description="Data to store; same shape as core.spec.Entity")
    rules: list[str] = Field(default=[], description="Business rules, e.g. 'no double booking'")
    style: Optional[StyleTokens] = Field(default=None, description="None = the team design system's defaults")
    design: Optional[DesignSpec] = None
    open_questions: list[str] = Field(default=[], description="Still to ask; must be empty before confirming")
    readback: str = Field(description="Short summary read aloud for confirmation")
    confirmed: bool = False
    confirmed_at: Optional[datetime] = None

    @model_validator(mode="after")
    def _consistent(self) -> "AppSpec":
        names = {e.name for e in self.entities}
        for page in self.pages:
            for s in page.sections:
                if s.entity and s.entity not in names:
                    raise ValueError(f"section '{page.id}.{s.id}' uses unknown entity '{s.entity}'")
        ids = [p.id for p in self.pages]
        if len(ids) != len(set(ids)):
            raise ValueError("page ids must be unique")
        if self.confirmed and self.open_questions:
            raise ValueError("can't confirm while open_questions is not empty")
        if self.confirmed and self.confirmed_at is None:
            raise ValueError("confirmed_at is required when confirmed is true")
        return self


# ---------- WP1 + WP2 -> WP4: what the user wants changed ----------

class ChangeItem(Contract):
    """One circle, box or pin on the preview, with what the user said or typed about it."""
    id: str = Field(pattern=SLUG)
    kind: Literal["circle", "box", "pin"]
    page: str = Field(pattern=SLUG)
    element_ids: list[str] = Field(default=[], description="data-mesora-id values inside the mark")
    box: Optional[Box] = Field(default=None, description="Where the mark is, as fractions of the page")
    screenshot_url: Optional[str] = Field(default=None, description="Cropped screenshot of the marked area")
    instruction: str = Field(min_length=1, description="Typed text, or the transcript of the voice note")
    audio_url: Optional[str] = None

    @field_validator("element_ids")
    @classmethod
    def _ids(cls, v: list[str]) -> list[str]:
        bad = [i for i in v if not re.match(ELEMENT_ID, i)]
        if bad:
            raise ValueError(f"element ids must look like 'page.component.1': {', '.join(bad)}")
        return v

    @model_validator(mode="after")
    def _located(self) -> "ChangeItem":
        if not self.element_ids and self.box is None:
            raise ValueError("a change item needs element_ids or a box")
        return self


class ChangeRequest(Contract):
    """One round of changes, sent when the user presses Apply changes."""
    contract_version: Literal["1"] = CONTRACT_VERSION
    project_id: str
    base_version: int = Field(ge=1, description="The version the user was looking at")
    round: int = Field(ge=1)
    items: list[ChangeItem] = []
    general_instruction: Optional[str] = Field(default=None, description="A change not tied to one place")

    @model_validator(mode="after")
    def _not_empty(self) -> "ChangeRequest":
        if not self.items and not self.general_instruction:
            raise ValueError("a change request needs at least one item or a general_instruction")
        return self


# ---------- WP4 -> WP1, WP2: the result of a build ----------

class CheckResult(Contract):
    status: Literal["passed", "failed", "skipped"]
    summary: str
    details: list[str] = []


class Checks(Contract):
    build: CheckResult
    tests: CheckResult
    visual: CheckResult = Field(description="Pages render with no console errors")
    design: CheckResult = Field(description="Design rules: contrast, banned fonts, gradients, tap targets")
    match: CheckResult = Field(description="Similarity to uploaded images (WP3); skipped without images")
    safety: CheckResult = Field(description="Publishing safety scan (WP5)")


class Screenshot(Contract):
    page: str
    url: str
    width: int = Field(gt=0)
    height: int = Field(gt=0)


class BuildResult(Contract):
    """What a build or change round produced. Replaces core.state.BuildResult once WP4 lands."""
    contract_version: Literal["1"] = CONTRACT_VERSION
    project_id: str
    version: int = Field(ge=1)
    status: Literal["ready", "failed"]
    preview_url: Optional[str] = Field(default=None, description="Built from the gateway's base URL, never localhost")
    api_docs_url: Optional[str] = None
    screenshots: list[Screenshot] = []
    element_ids: list[str] = Field(default=[], description="Every data-mesora-id in this version")
    checks: Checks
    summary: str = Field(max_length=240, description="One sentence for read-back, e.g. 'Your booking app is ready.'")
    known_failures: list[Failure] = []
    error: Optional[str] = None

    @model_validator(mode="after")
    def _ready_has_url(self) -> "BuildResult":
        if self.status == "ready" and not self.preview_url:
            raise ValueError("a ready build needs a preview_url")
        if self.status == "failed" and not self.error:
            raise ValueError("a failed build needs an error message")
        return self


# ---------- progress updates to the UI ----------

class BuildEvent(Contract):
    """Progress streamed to the UI. Sent inside the existing core.events.Event as
    Event(type="status", agent="build", detail=message, data=build_event.model_dump(mode="json"))."""
    project_id: str
    version: Optional[int] = None
    stage: Literal["queued", "understanding", "building", "checking", "deploying", "ready", "failed"]
    message: str = Field(description="Short, plain, can be read aloud, e.g. 'Checking the booking form'")
    progress: Optional[float] = Field(default=None, ge=0, le=1)
    at: datetime


ALL = {
    "Transcript": Transcript,
    "DesignSpec": DesignSpec,
    "AppSpec": AppSpec,
    "ChangeRequest": ChangeRequest,
    "BuildResult": BuildResult,
    "BuildEvent": BuildEvent,
}
