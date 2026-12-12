"""Fake versions of every v2 service (WP0), so each work package can be built and tested alone.

Each mock returns the matching example from shared/contracts/examples/, needs no network and no
API key, and has the same methods as the interface in shared/contracts/services.py.

    from shared.mocks import MockSpeechToText, MockBuildEngine

When a real implementation lands, its owner adds it to the factory functions below, chosen by
an environment variable (for example STT=mock or STT=whisper), so nobody else's code changes.
"""
import os
from pathlib import Path

from shared.mocks.build import MockBuildEngine
from shared.mocks.image_to_spec import MockImageToSpec
from shared.mocks.speech import MockSpeechToText, MockTextToSpeech

__all__ = ["MockBuildEngine", "MockImageToSpec", "MockSpeechToText", "MockTextToSpeech",
           "speech_to_text", "text_to_speech", "image_to_spec", "build_engine"]


def _choice(var: str) -> str:
    value = os.getenv(var, "mock")
    if value != "mock":
        raise NotImplementedError(f"{var}={value} has no implementation yet; only 'mock' exists")
    return value


def speech_to_text():
    _choice("STT")
    return MockSpeechToText()


def text_to_speech():
    _choice("TTS")
    return MockTextToSpeech()


def image_to_spec():
    _choice("IMAGE_TO_SPEC")
    return MockImageToSpec()


def build_engine(output_dir: Path, base_url: str = ""):
    _choice("BUILD_ENGINE")
    return MockBuildEngine(output_dir=output_dir, base_url=base_url)
