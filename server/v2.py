"""Workspace v2 endpoints (WP1): build an app from an AppSpec, list its versions, serve its previews.

    POST /api/v2/build                          build from a confirmed AppSpec, return the BuildResult
    POST /api/v2/build/cancel                   stop this session's running build (or change round)
    POST /api/v2/changes                        apply one round of changes, return the new BuildResult
    GET  /api/v2/projects/{project_id}/versions  every built version, newest first
    GET  /p/{project_id}/v{n}/{path}             the files of one version, shown in the preview iframe

Build progress goes over the existing SSE stream (/api/events) as
Event(type="status", agent="build", detail=message, data=<BuildEvent>).

Files live under the workspace directory:
    workspace/previews/<project_id>/v<n>/           what the build engine wrote
    workspace/previews/<project_id>/results/v<n>.json  the BuildResult of that version
"""
import asyncio
import os
import re
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, HTMLResponse

import server.app as gw   # the gateway: sessions and the workspace folder
from core.events import Event
from shared.contracts import AppSpec, BuildEvent, BuildResult, ChangeRequest
from shared.mocks import build_engine

router = APIRouter()

# The running build of each session, by session id, so Cancel can stop it.
RUNNING: dict[str, asyncio.Task] = {}

PROJECT_ID_RE = re.compile(r"[a-z0-9][a-z0-9-]{0,63}")
RESULT_NAME_RE = re.compile(r"v([0-9]+)\.json")
BRIDGE = Path(__file__).resolve().parent / "static" / "mesora-bridge.js"

# Sent with every preview file. Even when someone opens a preview URL directly in a tab,
# the browser runs it in a sandbox with no access to the workspace's cookies or storage.
PREVIEW_HEADERS = {
    "Content-Security-Policy": "sandbox allow-scripts allow-forms",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-cache",
}


def previews_dir() -> Path:
    """The folder that holds every project's built versions."""
    return gw.WORKSPACES / "previews"


def with_bridge(page: str) -> str:
    """Add the bridge script to an HTML page, just before </body> (or at the end if there is none).
    The bridge answers the workspace's questions about the page, such as which elements are in a box."""
    # Read every time, so edits to the bridge show up without restarting the gateway.
    script = "<script>\n" + BRIDGE.read_text() + "\n</script>\n"
    position = page.lower().rfind("</body>")
    if position == -1:
        return page + script
    return page[:position] + script + page[position:]


def make_engine():
    """The build engine from the shared factory, so WP4's real engine can replace the mock."""
    engine = build_engine(output_dir=previews_dir(), base_url="")
    # The mock finishes instantly. A short pause between its stages lets people watch the
    # timeline move. Real engines are slow on their own and have no such setting.
    if hasattr(engine, "delay"):
        engine.delay = float(os.getenv("BUILD_STAGE_DELAY", "0.5"))
    return engine


def status_event(build_event: BuildEvent) -> Event:
    """Wrap a BuildEvent in the gateway's own event format for the SSE stream."""
    data = build_event.model_dump(mode="json")
    return Event(type="status", agent="build", detail=build_event.message, data=data)


def save_result(result: BuildResult) -> None:
    """Keep a version's BuildResult next to its files, so the versions list survives a restart."""
    # Not inside v<n>/ itself: that folder is served to the public under /p/.
    folder = previews_dir() / result.project_id / "results"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"v{result.version}.json"
    path.write_text(result.model_dump_json(indent=1))


def project_folder(project_id: str) -> Path:
    """The folder of one project. 404 if the id is malformed or nothing was built for it."""
    if not PROJECT_ID_RE.fullmatch(project_id):
        raise HTTPException(404, "No such project")
    folder = previews_dir() / project_id
    if not folder.is_dir():
        raise HTTPException(404, "No such project")
    return folder


async def run_engine(s, project_id: str, work) -> BuildResult:
    """Run one engine job (a build or a change round) for a session.

    work is an async function that takes the on_event callback and returns a BuildResult.
    Each stage goes to the session's SSE stream; the result is saved as a new version.
    """
    # The project id of the latest stage, so a failure can be reported against the same project.
    last_project_id = project_id

    async def send(build_event: BuildEvent) -> None:
        """Forward one stage to the browser."""
        nonlocal last_project_id
        last_project_id = build_event.project_id
        await s.emit(status_event(build_event))

    try:
        result = await work(send)
        save_result(result)
        return result
    except Exception as e:
        # The engine raised instead of finishing: show a failed stage with the reason.
        s.error = f"The build failed: {str(e)[:300]}"
        failed = BuildEvent(project_id=last_project_id, stage="failed", message=s.error,
                            at=datetime.now(timezone.utc))
        await send(failed)
        raise
    finally:
        s.busy = None


async def start_job(request: Request, label: str, project_id: str, work) -> dict:
    """Run an engine job for this session and wait for its BuildResult.
    409 if the session is already busy or the job is cancelled; 500 if the engine fails."""
    s = gw.sess(request)
    if s.busy:
        raise HTTPException(409, f"Busy: {s.busy}")
    s.busy = label
    s.error = None

    # The job runs as its own task, and shield() keeps it going if the browser drops this request.
    task = asyncio.create_task(run_engine(s, project_id, work))
    RUNNING[request.state.sid] = task
    try:
        result = await asyncio.shield(task)
    except asyncio.CancelledError:
        if task.cancelled():
            # The person pressed Cancel.
            raise HTTPException(409, "The build was cancelled")
        raise  # the browser dropped this request; the job itself carries on
    except Exception:
        raise HTTPException(500, s.error)
    return result.model_dump(mode="json")


@router.post("/api/v2/build")
async def build(spec: AppSpec, request: Request) -> dict:
    """Build an app from a confirmed AppSpec. Progress streams over SSE; the BuildResult comes back here."""
    # FastAPI has already checked the body against AppSpec and answered 422 if it doesn't fit.
    if not spec.confirmed:
        raise HTTPException(422, "The app description has to be confirmed before it can be built")

    async def work(on_event):
        """Build the app with the engine from the shared factory."""
        engine = make_engine()
        return await engine.build(spec, on_event=on_event)

    return await start_job(request, "Building your app", "unknown", work)


@router.post("/api/v2/changes")
async def apply_changes(change: ChangeRequest, request: Request) -> dict:
    """Apply one round of changes (all pending marks) to a version. Returns the new version's BuildResult."""
    # FastAPI has already checked the body against ChangeRequest and answered 422 if it doesn't fit.
    folder = project_folder(change.project_id)
    if not (folder / f"v{change.base_version}").is_dir():
        raise HTTPException(404, "No such version")

    async def work(on_event):
        """Make the next version with the engine from the shared factory."""
        engine = make_engine()
        return await engine.apply_changes(change, on_event=on_event)

    return await start_job(request, "Making your changes", change.project_id, work)


@router.post("/api/v2/build/cancel")
async def cancel_build(request: Request) -> dict:
    """Stop this session's running build. 409 if nothing is running."""
    task = RUNNING.get(request.state.sid)
    if task is None or task.done():
        raise HTTPException(409, "No build is running")
    task.cancel()
    return {"cancelled": True}


def version_number(path: Path) -> int:
    """The n in results/v<n>.json, for sorting versions as numbers (v10 after v9)."""
    match = RESULT_NAME_RE.fullmatch(path.name)
    return int(match.group(1))


@router.get("/api/v2/projects/{project_id}/versions")
def versions(project_id: str) -> list:
    """Every built version of a project, newest first, as BuildResults."""
    folder = project_folder(project_id)
    paths = []
    for path in (folder / "results").glob("v*.json"):
        if RESULT_NAME_RE.fullmatch(path.name):
            paths.append(path)
    paths.sort(key=version_number, reverse=True)

    results = []
    for path in paths:
        result = BuildResult.model_validate_json(path.read_text())
        results.append(result.model_dump(mode="json"))
    return results


# ponytail: previews are public by URL and project ids come from the app's name, so two sessions
# building the same app share one folder. Per-user ownership comes with sign-in (WP5).
@router.get("/p/{project_id}/v{version:int}/{path:path}")
def preview_file(project_id: str, version: int, path: str):
    """Serve one file of one built version. Nothing outside that version's folder can be reached."""
    folder = project_folder(project_id) / f"v{version}"
    if not folder.is_dir():
        raise HTTPException(404, "No such version")
    if path == "":
        path = "index.html"

    # Resolve "..", symlinks and absolute paths first, then check the file is still inside the folder.
    root = folder.resolve()
    target = (root / path).resolve()
    if not target.is_relative_to(root):
        raise HTTPException(404, "No such file")
    if not target.is_file():
        raise HTTPException(404, "No such file")
    if target.suffix == ".html":
        page = with_bridge(target.read_text())
        return HTMLResponse(page, headers=PREVIEW_HEADERS)
    return FileResponse(target, headers=PREVIEW_HEADERS)
