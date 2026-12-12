"""The interfaces each work package implements (WP0).

A real implementation and its mock in shared/mocks/ have the same methods, so code written
against the mock works unchanged when the real one lands. Swap them with environment variables
(see shared/mocks/__init__.py).
"""
from pathlib import Path
from typing import Awaitable, Callable, Optional, Protocol

from shared.contracts.models import AppSpec, BuildEvent, BuildResult, ChangeRequest, DesignSpec, ImageRef, Transcript

# Called by the build engine for each progress update. The gateway forwards it to the browser.
OnEvent = Callable[[BuildEvent], Awaitable[None]]


class SpeechToText(Protocol):
    """WP2. Turns one recording into text. Twi and Ewe later plug in here (WP7)."""

    async def transcribe(self, audio: Path, language: str = "en") -> Transcript: ...


class TextToSpeech(Protocol):
    """WP2. Turns a question or read-back into audio. Returns the path of the audio file."""

    async def speak(self, text: str, language: str = "en") -> Path: ...


class ImageToSpec(Protocol):
    """WP3. Reads uploaded screenshots or sketches. `copy_parts` comes from asking the user."""

    async def describe(self, images: list[ImageRef], copy_parts: list[str]) -> DesignSpec: ...


class BuildEngine(Protocol):
    """WP4. Builds a confirmed AppSpec, and applies change rounds to an existing build."""

    async def build(self, spec: AppSpec, on_event: Optional[OnEvent] = None) -> BuildResult: ...

    async def apply_changes(self, change: ChangeRequest, on_event: Optional[OnEvent] = None) -> BuildResult: ...
