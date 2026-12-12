# Repo survey for v2

What the Prosit 2 code gives v2, what has to change, and where the new parts go. Written at the start of WP0, 12 Dec 2026, against commit `fdd3333`.

## What is here

| Area | Where | What it does |
| --- | --- | --- |
| Gateway | `server/app.py` (FastAPI, ~800 lines) | The only thing the browser talks to. Cookie sessions, Server-Sent Events at `GET /api/events`, chat, approve, build, files, uploads, run, proxy to the running API at `/api/app/...`, publish to `<name>.<PUBLISH_URL>` by Host header (Traefik routes when hosted) |
| Orchestrator | `agents/orchestrator.py` | Plain Python, not a model. Runs requirements, then architect, waits for approval, then coder and tester with at most `MAX_FIX_ROUNDS` fix rounds, and restores the last working code if a fix breaks it |
| Agents | `agents/requirements.py`, `architect.py`, `coder.py`, `tester.py`, `single.py`, `schema_check.py` | Claude Agent SDK agents. Each is `async def run(state, emit) -> state`. `single.py` is the one-agent baseline for the evaluation |
| SDK wrapper | `core/sdk.py` | `run_agent()` serves each agent's Python tools as one in-process MCP server (`mcp__prosit__<name>`), with file-write guards and cost and turn limits |
| Contracts | `core/spec.py`, `core/state.py`, `core/events.py` | Pydantic models: `Requirements`, `Spec` (entities, endpoints, rules), `Failure`, `ProjectState`, `BuildResult` (API URLs and test summary), `Event` |
| Sandbox | `core/sandbox.py`, `sandbox/Dockerfile` | Check sandbox (no network, read-only code, 120 s limit) and serve sandbox (only `data/` writable, bound to 127.0.0.1). `SANDBOX=local` runs without Docker and without isolation |
| Stubs | `server/stubs.py`, `golden/clinic/` | Offline agents that replay the clinic example. `REQUIREMENTS_AGENT=stub` switches all four |
| RAG | `rag/` | Pattern library the Coder searches (`RAG=on/off` for the comparison) |
| Evaluation | `eval/`, `benchmark/` | Spec comparison, log export and benchmark scenarios |
| UI | `ui/static/` (`index.html`, `app.js` ~1,300 lines, `app.css`) | Plain HTML, CSS and JavaScript, no build step. Installable as a PWA |
| Tests | `tests/` | 348 passed, 4 skipped, offline, about 2.5 minutes |

## How a build runs today

1. The user chats with the requirements agent until it produces a `Requirements` summary and the user confirms it.
2. The architect turns that into a `Spec` (entities and endpoints). The user approves it.
3. The orchestrator splits the spec into tasks. The coder writes a FastAPI app with SQLite into the workspace, and the tester writes and runs pytest plus a Schemathesis fuzz check.
4. Failures go back to the coder for up to `MAX_FIX_ROUNDS` rounds.
5. The gateway starts the API in the serve sandbox and proxies it at `/api/app/...`. Publishing gives it a subdomain.

Change requests already exist: `POST /api/spec/change` sends the user's words (and any `@`-mentioned files) back through the architect, then a rebuild.

## What v2 keeps, changes and adds

| Keep as is | Change | Add |
| --- | --- | --- |
| Orchestrator rules (confirm before design, approve before build, fix-round limit, restore on failure) | Requirements agent: becomes the voice dialogue that fills an `AppSpec` (WP2) | Frontend generation and a preview of the whole app, not just the API (WP4) |
| Sandbox, serve and publish flow | Architect: reads the backend part of an `AppSpec` and still produces a `Spec` | Element IDs in generated UI and edits targeted by `ChangeRequest` (WP4) |
| `Spec`, `Entity`, `Field`, `Failure` models | `BuildResult` in `core/state.py`: replaced by the richer v2 `BuildResult` once WP4 lands | Speech-to-text, text-to-speech, read-back (WP2) |
| Agent format and `run_agent()` | Gateway: new endpoints for audio, annotations and versions (WP1) | Image-to-design-spec and comparison (WP3) |
| Stubs and golden example as the offline baseline | UI: rebuilt in Vite, React, Tailwind and Zustand (WP1) | Publishing safety checks (WP5) |

## UI panels v2 replaces

The centre of `ui/static/index.html` switches between `view-home` (chat tabs), `view-files`, `view-map`, `view-tests`, `view-search`, `view-activity`, `view-run` and `view-settings`, plus "Download code" in two places. In v2 the centre becomes the live preview. Files, map, tests and search move to a hidden developer view, and "Download code" becomes the export.

## Running it locally

The README's Getting started section is accurate:

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
REQUIREMENTS_AGENT=stub python -m server      # offline, no model calls: http://localhost:8000
python -m pytest -q                           # offline tests
```

Real agents need `claude` logged in or `ANTHROPIC_API_KEY` set (see `.env.example`). Docker is needed for `SANDBOX=docker`.

## Where v2 code goes

```
shared/contracts/   v2 data shapes (Pydantic source of truth, JSON Schema, TypeScript types, examples)   WP0
shared/mocks/       fake speech-to-text, image-to-spec, build engine and a sample generated app          WP0
web/                new Vite + React + Tailwind + Zustand workspace                                     WP1
voice/              speech-to-text, text-to-speech, dialogue manager                                    WP2
vision/             image-to-design-spec and comparison                                                  WP3
agents/, core/      build and edit engine extends the existing agents                                   WP4
server/             new endpoints alongside the existing ones                                            WP1, WP4
```

`ui/static/` stays working until `web/` can replace it, so `main` always runs end to end.

## Risks

- **Two `BuildResult` classes.** `core.state.BuildResult` (Prosit 2) and `shared.contracts.BuildResult` (v2) coexist until WP4 switches the orchestrator over. Import the v2 one from `shared.contracts` only.
- **Frontend generation is the biggest unknown.** Today's agents only write a FastAPI backend. WP4 should start with one template (the booking app) and get it fully working before adding others.
- **Preview hosting.** The serve sandbox proxies one API per session. A generated frontend needs static files served next to it, per version, with rollback. WP1 and WP4 must agree on this early.
- **Cost.** Voice dialogue, image analysis and visual checks all add model calls per build. Keep the stubs path working so development and tests stay free.
- **The old README describes Prosit 2.** Its roles, milestones and contracts sections need updating as v2 lands, so they don't contradict the work order.
