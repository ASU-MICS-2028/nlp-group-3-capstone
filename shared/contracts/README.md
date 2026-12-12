# Shared contracts (WP0)

The data shapes every v2 work package agrees on, so the four of us can build separately and still fit together. **Changing any of them needs approval from all four members**, the same rule as `core/spec.py`.

`models.py` is the source of truth. The JSON Schema in `schema/` and the TypeScript types in `ts/` are generated from it.

| Contract | Produced by | Used by | What it carries |
| --- | --- | --- | --- |
| `Transcript` | WP2 speech-to-text | WP2 dialogue, WP1 annotations | Text, language, confidence and length of one recording |
| `DesignSpec` | WP3 image to spec | WP2, WP4 | Uploaded images, what to copy from them, regions per screen, colours and fonts read from them |
| `AppSpec` | WP2 (with WP3's `DesignSpec`) | WP4 | The confirmed app: pages and sections, data (`core.spec.Entity`), rules, style tokens, the read-back sentence |
| `ChangeRequest` | WP1 annotations + WP2 transcripts | WP4 | One round of changes: each circle, box or pin with its element IDs, position, screenshot and instruction |
| `BuildResult` | WP4 | WP1, WP2 | Version, preview URL, screenshots, every element ID, check results, a one-sentence summary to read aloud |
| `BuildEvent` | WP4 | WP1 | Progress for the status timeline, sent inside the existing `core.events.Event` as `type="status"` |

The service interfaces each work package implements are in `services.py`: `SpeechToText`, `TextToSpeech`, `ImageToSpec` and `BuildEngine`. Their mocks are in `shared/mocks/`.

## Rules the models enforce

- **Element IDs** look like `page.component.n`, for example `book.submit-button.1`. Every meaningful element in a generated app carries one as `data-mesora-id`, and IDs stay the same across edits unless the element is removed.
- **Boxes** are fractions (0 to 1) of the page or image, so they survive resizing.
- **Colours** are `#rrggbb` hex, named by job (`text`, `accent` and so on), not by hue.
- **An `AppSpec` can't be confirmed** while it has open questions, and every section's entity must exist.
- **A change item** needs element IDs or a box. A change request needs at least one item or a general instruction.
- **A ready `BuildResult`** needs a preview URL, and a failed one needs an error. URLs are built from the gateway's base URL, never `localhost`.
- **Unknown fields are an error**, so typos fail loudly instead of being dropped.

## Using them

```python
from shared.contracts import AppSpec, ChangeRequest, BuildResult

spec = AppSpec.model_validate_json(text)        # raises if the shape is wrong
payload = result.model_dump(mode="json")        # for JSON responses
```

In TypeScript, import from `shared/contracts/ts/contracts.ts`, or load `examples/*.json` as test data.

## After changing `models.py`

1. Update the matching file in `examples/` so it still validates.
2. Regenerate the schema and types, and commit them:

   ```bash
   python -m shared.contracts.export --ts     # --ts needs Node; it runs json-schema-to-typescript through npx
   ```

3. Run `python -m pytest tests/test_contracts.py`. It fails if an example no longer validates or the committed schema is out of date.
4. Say in the pull request which contract changed, and get all four approvals.
