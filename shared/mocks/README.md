# Mocks (WP0)

Fake versions of every v2 service, so each work package can be built and tested without waiting for the others. They need no network and no API key, and they have the same methods as the interfaces in `shared/contracts/services.py`.

| Mock | Stands in for | What it does |
| --- | --- | --- |
| `MockSpeechToText` | WP2 speech-to-text | Returns the example transcript (or the text you pass it) for any audio file |
| `MockTextToSpeech` | WP2 text-to-speech | Writes a short silent WAV file and returns its path |
| `MockImageToSpec` | WP3 image to spec | Returns the example `DesignSpec`, relabelled with the images you pass |
| `MockBuildEngine` | WP4 build engine | `build()` copies `sample_app/` into `<output_dir>/<project_id>/v1/`. `apply_changes()` makes the next version with a visible notice listing the changes. Both send the real `BuildEvent` stages |

```python
from pathlib import Path
from shared.mocks import build_engine
from shared.contracts import AppSpec

engine = build_engine(output_dir=Path("workspace/previews"), base_url="")
result = await engine.build(AppSpec.model_validate_json(text))
```

Use the factory functions (`speech_to_text()`, `text_to_speech()`, `image_to_spec()`, `build_engine()`) rather than the classes. When your real implementation is ready, add it to the factory behind its environment variable (`STT`, `TTS`, `IMAGE_TO_SPEC`, `BUILD_ENGINE`), and everyone else's code switches over without changes. The default is `mock`.

## The sample app

`sample_app/` is what a generated app is expected to look like: the barbershop booking app from the demo script, with `data-mesora-id` on every meaningful element and styled with the example tokens. WP1 can build the preview and the annotation layer against it today:

```bash
python -m http.server 8090 -d shared/mocks/sample_app     # then open http://localhost:8090
```

Its element IDs are the ones in `shared/contracts/examples/BuildResult.json`, and the example `ChangeRequest` points at them. `tests/test_mocks.py` checks that they stay in step.
