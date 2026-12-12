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

Open http://localhost:5173, type anything (or press the record button twice) and the sample booking app is built and shown in the centre.

`npm run build` writes `web/dist/`, and the gateway serves it at http://localhost:8000/studio. The old UI stays at `/`.

`npm test` runs the Vitest tests for the stores.

`BUILD_STAGE_DELAY` (seconds, default 0.5) slows the mock build engine down between stages, so the timeline can be watched. It has no effect on a real engine.

## How it fits together

| Part | Where | Job |
| --- | --- | --- |
| Gateway endpoints | `server/v2.py` | `POST /api/v2/build`, `GET /api/v2/projects/{id}/versions`, `GET /p/{id}/v{n}/{path}` |
| Build engine | `shared/mocks` factory `build_engine()` | The mock today, WP4's engine later. Writes to `workspace/previews/<id>/v<n>/` |
| Progress | existing SSE stream `/api/events` | Each `BuildEvent` arrives as `Event(type="status", agent="build", data=<BuildEvent>)` |
| Stores | `src/stores/` | `build` (progress, versions, which version is shown), `session` (current project, kept across reloads), `recording` (record button and typed text) |
| Contract types | `@contracts` | Imported from `shared/contracts/ts/contracts.ts`, never redefined |

The preview iframe uses `sandbox="allow-scripts allow-forms"` with no `allow-same-origin`, and the gateway sends every preview file with `Content-Security-Policy: sandbox allow-scripts allow-forms`. A generated app can't read the workspace's cookies or session, even when its URL is opened directly.

For now every request builds the example `AppSpec` (`shared/contracts/examples/AppSpec.json`). The voice dialogue that writes a real spec is WP2's job.

## Design

Followed: `docs/design/unvibe.md`. All values are in `src/styles/tokens.css`, and Tailwind reads them through `@theme` in `src/styles/index.css`. Tailwind's own colours, fonts and radii are switched off, so components can only use tokens. The team design system replaces `tokens.css` and nothing else.

**Quality line:** someone who has never seen code can say what they want, watch it get built and use the result, one-handed on a phone.

**Font:** Atkinson Hyperlegible Next, self-hosted. It was drawn for readers with low vision, which suits people who have never used a developer tool. One family, two weights.

**Colour tokens and contrast (WCAG 2.2, calculated):**

| Pair | Ratio | Needs |
| --- | --- | --- |
| `--text` #11161d on `--bg` #f3f5f7 | 16.6:1 | 4.5 |
| `--text` on `--surface` #ffffff | 18.2:1 | 4.5 |
| `--text-muted` #4a5361 on `--bg` | 7.1:1 | 4.5 |
| `--text-muted` on `--surface` | 7.8:1 | 4.5 |
| `--on-accent` #ffffff on `--accent` #0e6170 | 7.1:1 | 3 (icon) |
| `--on-accent` on `--danger` #b42318 (record button while listening) | 6.6:1 | 3 (icon) |
| `--accent` on `--surface` (focus ring) | 7.1:1 | 3 |
| `--danger` on `--danger-soft` #fdf0ef (failed message) | 5.9:1 | 4.5 |
| `--text` on `--danger-soft` | 16.3:1 | 4.5 |
| `--success` #1d6b3a on `--surface` (done ticks) | 6.5:1 | 3 |
| `--field` #6b7480 on `--surface` (input edges) | 4.7:1 | 3 |
| `--field` on `--bg` | 4.3:1 | 3 |

The accent marks only the record button. Every control is at least 44 px tall on a phone, has hover, pressed, focus and disabled states, and the page has no horizontal scroll at 390 px.
