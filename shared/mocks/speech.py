"""Mock speech-to-text and text-to-speech (WP2 replaces these)."""
import tempfile
import wave
from pathlib import Path

from shared.contracts import Transcript
from shared.mocks._examples import example


class MockSpeechToText:
    """Returns the example transcript whatever the recording says."""

    def __init__(self, text: str | None = None):
        self.text = text  # set to make it return a different sentence in a test

    async def transcribe(self, audio: Path, language: str = "en") -> Transcript:
        if not Path(audio).exists():
            raise FileNotFoundError(audio)
        t = Transcript.model_validate_json(example("Transcript"))
        return t.model_copy(update={"language": language, **({"text": self.text} if self.text else {})})


class MockTextToSpeech:
    """Writes a short silent WAV file, so the UI's audio playback can be built and tested."""

    def __init__(self, out_dir: Path | None = None, seconds: float = 0.5):
        self.out_dir = Path(out_dir or tempfile.gettempdir())
        self.seconds = seconds

    async def speak(self, text: str, language: str = "en") -> Path:
        if not text.strip():
            raise ValueError("nothing to say")
        path = self.out_dir / f"mock-tts-{abs(hash((text, language))) % 10**8}.wav"
        rate = 16000
        with wave.open(str(path), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(rate)
            w.writeframes(b"\x00\x00" * int(rate * self.seconds))
        return path
