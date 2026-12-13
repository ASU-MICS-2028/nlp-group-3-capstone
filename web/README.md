# Mesora workspace (v2, WP1)

The page where people describe an app, watch it get built and use it. Vite, React, TypeScript, Tailwind and Zustand.

## Run it

```bash
# terminal 1, from the repo root: the gateway on :8000
REQUIREMENTS_AGENT=stub python -m server

# terminal 2: the workspace on :5173, which forwards /api and /p to the gateway
cd web
npm install
npm run dev
```

Open http://localhost:5173, type anything (or press the record button, talk, and press it again) and the sample booking app is built and shown in the centre.

`npm run build` writes `web/dist/`, and the gateway serves it at http://localhost:8000/studio. The old UI stays at `/`.

`npm test` runs the Vitest tests for the stores, the microphone levels and the preview bridge.

`BUILD_STAGE_DELAY` (seconds, default 0.5) slows the mock build engine down between stages, so the timeline can be watched. It has no effect on a real engine.

## How it fits together

| Part | Where | Job |
| --- | --- | --- |
| Gateway endpoints | `server/v2.py` | `POST /api/v2/build`, `POST /api/v2/changes`, `POST /api/v2/build/cancel`, `GET /api/v2/projects/{id}/versions`, `GET /p/{id}/v{n}/{path}`, `POST /api/v2/voice`, `GET /api/v2/voice/{name}`, and the developer view's `GET /api/v2/projects/{id}/v{n}/files`, `/file`, `/map`, `/export` |
| Speech-to-text | `shared/mocks` factory `speech_to_text()` | The mock today (it always returns the example transcript), WP2's provider later. Recordings are kept in `workspace/voice/<session>/` |
| Preview bridge | `server/static/mesora-bridge.js` | Added to every HTML page under `/p/`. Answers "which `data-mesora-id` elements are inside this box?" over `postMessage` |
| Build engine | `shared/mocks` factory `build_engine()` | The mock today, WP4's engine later. Writes to `workspace/previews/<id>/v<n>/` |
| Progress | existing SSE stream `/api/events` | Each `BuildEvent` arrives as `Event(type="status", agent="build", data=<BuildEvent>)` |
| Stores | `src/stores/` | `build` (progress, versions, which version is shown), `session` (current project, kept across reloads), `recording` (record button and typed text), `annotations` (marks waiting to be applied) |
| Contract types | `@contracts` | Imported from `shared/contracts/ts/contracts.ts`, never redefined |

The preview iframe uses `sandbox="allow-scripts allow-forms"` with no `allow-same-origin`, and the gateway sends every preview file with `Content-Security-Policy: sandbox allow-scripts allow-forms`. A generated app can't read the workspace's cookies or session, even when its URL is opened directly.

## Marking changes

On the complete screen, pick a box, a circle or a comment pin, then draw on the preview or tap it. The workspace asks the bridge inside the preview which elements the mark covers (an element counts when at least half of it is inside), names the mark ("Circle on the submit button") and asks what should change. Marks wait until **Apply changes**, which sends one `ChangeRequest` to `POST /api/v2/changes`. That calls `build_engine().apply_changes()`, shows the same four steps over the preview and moves to the new version. A typed change without any marks works too. While marks are waiting, the version pill and earlier versions are locked so the marks can't end up on the wrong version.

Boxes are stored as 0–1 fractions of the whole page (the `Box` contract), so a mark stays on its element when the preview scrolls. `screenshot_url` stays empty for now.

The preview stays sandboxed: the workspace and the bridge only talk through `postMessage`. Both check the message type and the sender (`event.source` is the preview's window, or the page's parent), and the bridge replies only to the origin that said hello.

| Marking (390) | Marking (1440) |
| --- | --- |
| ![](../docs/screenshots/wp1-marking-390.png) | ![](../docs/screenshots/wp1-marking-1440.png) |

| Applying | Applied: version 4 with the mock's notice |
| --- | --- |
| ![](../docs/screenshots/wp1-applying-1440.png) | ![](../docs/screenshots/wp1-applied-1440.png) |

## Voice

The mic records with the browser's `MediaRecorder` (webm or ogg in Chrome and Firefox, mp4 in Safari) on the same stream that drives the level bars. Pressing it again shows "Got it" while the recording goes to `POST /api/v2/voice`, and the transcript appears in "You said". Edit puts the transcript in the typing box to fix. A blocked microphone, an empty recording or a failed transcription gets a plain message and the typing box.

The same recorder makes voice notes on marks: the mic beside the instruction box records, the transcript is added to that mark's instruction, and the recording becomes the mark's `audio_url` in the `ChangeRequest`, with a player under the box to hear it back. With no mark selected, the note goes into the general change. Apply waits until the note is written down. Recordings are played back only to the session that made them.

| Voice note, listening (390) | Voice note written down (390) |
| --- | --- |
| ![](../docs/screenshots/wp1-voice-note-listening-390.png) | ![](../docs/screenshots/wp1-voice-note-390.png) |

## Developer view

"For developers" in the ⋮ menu opens a full-screen, read-only view of the version on screen: its checks (from the version's `BuildResult`), its files, the code map of its Python API (empty for the mock, which makes plain HTML) and **Download code** as a zip. It reads its own v2 endpoints, because the old `/api/files`, `/api/map` and `/api/export` follow the old UI's session project, not v2 versions. The code is shown as built, without the preview bridge. It is a native `<dialog>`, so focus stays inside it and Escape closes it.

| Developer view (1440) | Developer view (390) |
| --- | --- |
| ![](../docs/screenshots/wp1-developer-1440.png) | ![](../docs/screenshots/wp1-developer-390.png) |

For now every request builds the example `AppSpec` (`shared/contracts/examples/AppSpec.json`). Turning the transcript into a real spec, with follow-up questions, is WP2's job.

## Design

Built from the team mockup "Mesora Blocks: From Voice to App" (three phone screens: empty, building, complete), adapted to desktop. It follows `docs/design/unvibe.md` where the mockup doesn't decide. All values are in `src/styles/tokens.css`, and Tailwind reads them through `@theme` in `src/styles/index.css`. Tailwind's own colours, fonts, radii and shadows are switched off, so components can only use tokens.

| Screen | Shown when | What's on it |
| --- | --- | --- |
| Empty (`screens/EmptyScreen.tsx`) | Nothing built yet, or after "Start a new app" | The mic (press to talk, press again to build), "Or type your idea…" |
| Building (`screens/BuildingScreen.tsx`) | A build is running or just failed | "You said" with Edit, four steps driven by `BuildEvent`, Cancel, and the failed message with Try again |
| Complete (`screens/CompleteScreen.tsx`) | A version exists | The live app, the version pill (rollback), the ⋮ menu, Copy link, View earlier versions |

Parts of the mockup that wait for other work: upload a screenshot (WP3), the follow-up question card (WP2), and the account avatar (sign-in, WP5).

**Quality line:** someone who has never seen code can say what they want, watch it get built and use the result, one-handed on a phone.

**Logo:** the Mesora mark from the production workspace (`eugene-sew/mesorablocks`, `ui/static/icon.svg`), kept exactly as drawn, gradient included. It is the only gradient in the workspace: the brand mark outranks the unvibe rule.

**Font:** Figtree (variable, self-hosted). It's a friendly geometric sans close to the mockup's look, and it stays clear from the 44 px headline down to 15 px captions. Weights 500 and 700 only. Code in the developer view uses the system monospace (`--font-code`), so nothing extra is downloaded.

**Colour tokens and contrast (WCAG 2.2, calculated):**

| Pair | Ratio | Needs |
| --- | --- | --- |
| `--ink` #111111 on `--surface` #ffffff | 18.9:1 | 4.5 |
| `--ink` on `--page` #f7f7f8 | 17.6:1 | 4.5 |
| `--ink` on `--brand-soft` #fef1ea ("You said" card, selected mark) | 17.1:1 | 4.5 |
| `--on-brand` #ffffff on `--ink` (mark number) | 18.9:1 | 4.5 |
| `--on-brand` on `--brand-ink` (selected mark number) | 5.2:1 | 4.5 |
| `--muted` #52525b on `--surface` / `--page` / `--brand-soft` | 7.7 / 7.2 / 7.0:1 | 4.5 |
| `--brand-ink` #c2410c on `--surface` (orange text) | 5.2:1 | 4.5 |
| `--brand-ink` on `--brand-soft` ("Edit", "Showing") | 4.7:1 | 4.5 |
| `--on-brand` #ffffff on `--brand` #f26522: mic and arrow icons | 3.15:1 | 3 (graphics) |
| `--on-brand` on `--brand`: "Try again" label, 19 px bold | 3.15:1 | 3 (large text) |
| `--brand` on `--surface` (progress marks, focus ring, mark outlines) | 3.15:1 | 3 |
| `--field` #8a8a93 on `--surface` (input and pill edges) | 3.4:1 | 3 |
| `--danger` #b42318 on `--danger-soft` #fdf0ef | 5.9:1 | 4.5 |
| `--success` #15803d on `--surface` (shield) | 5.0:1 | 3 |

**Talking to the mic:** the first press asks for the microphone and starts recording. While it listens, two rings pulse out of the button, the halo swells with your voice, seven level bars and a timer run under it, the words switch to "Listening…" with a hint on what to say, and Cancel replaces the typing box. The second press shows "Got it" while the recording is written down (at least 0.6 s), then the building screen slides in: "You said" first, then the steps one after another, and each step's tick pops in when it finishes. A blocked or missing microphone gets a plain message above the typing box. Reduced motion turns off the pulse, the swell and the slide-ins; the level bars stay, since they show the mic hears you.

White on the brand orange is 3.15:1, so orange is never behind small text: only icons, or labels at 19 px bold or larger. Every control is at least 44 px on a phone and has hover, pressed, focus and disabled states. The page has no horizontal scroll at 390 px. The progress ring turns only while a step is running, and stops when reduced motion is on.
