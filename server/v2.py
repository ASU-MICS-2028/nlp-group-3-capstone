"""Workspace v2 endpoints (WP1): build an app from an AppSpec, list its versions, serve its previews.

    POST /api/v2/build                          build from a confirmed AppSpec, return the BuildResult
    POST /api/v2/build/cancel                   stop this session's running build (or change round)
    POST /api/v2/changes                        apply one round of changes, return the new BuildResult
    GET  /api/v2/projects/{project_id}/versions  every built version, newest first
    GET  /p/{project_id}/v{n}/{path}             the files of one version, shown in the preview iframe
    POST /api/v2/voice                          transcribe one recording, keep it for playback
    GET  /api/v2/voice/{name}                    play a recording back (only to the session that made it)
    GET  /api/v2/projects/{project_id}/v{n}/files    developer view: the files of one version
    GET  /api/v2/projects/{project_id}/v{n}/file     developer view: one file's text
    GET  /api/v2/projects/{project_id}/v{n}/map      developer view: the code map (empty without a Python API)
    GET  /api/v2/projects/{project_id}/v{n}/export   developer view: the version's code as a zip

Build progress goes over the existing SSE stream (/api/events) as
Event(type="status", agent="build", detail=message, data=<BuildEvent>).

Files live under the workspace directory:
    workspace/previews/<project_id>/v<n>/           what the build engine wrote
    workspace/previews/<project_id>/results/v<n>.json  the BuildResult of that version
    workspace/voice/<session id>/<name>                 recordings, kept per session
"""
import asyncio
import io
import os
import re
import secrets
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, Response

import server.app as gw   # the gateway: sessions and the workspace folder
from core.codemap import code_map
from core.events import Event
from shared.contracts import AppSpec, BuildEvent, BuildResult, ChangeRequest
from shared.mocks import build_engine, speech_to_text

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


def version_folder(project_id: str, version: int) -> Path:
    """The folder of one built version. 404 if the project or the version doesn't exist."""
    folder = project_folder(project_id) / f"v{version}"
    if not folder.is_dir():
        raise HTTPException(404, "No such version")
    return folder


def file_inside(folder: Path, path: str) -> Path:
    """A file inside folder. 404 if path leaves the folder (.., symlinks, absolute paths) or isn't a file."""
    # Resolve first, then check the file is still inside the folder.
    root = folder.resolve()
    target = (root / path).resolve()
    if not target.is_relative_to(root):
        raise HTTPException(404, "No such file")
    if not target.is_file():
        raise HTTPException(404, "No such file")
    return target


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
    folder = version_folder(project_id, version)
    if path == "":
        path = "index.html"
    target = file_inside(folder, path)
    if target.suffix == ".html":
        page = with_bridge(target.read_text())
        return HTMLResponse(page, headers=PREVIEW_HEADERS)
    return FileResponse(target, headers=PREVIEW_HEADERS)


# ---------- voice: one recording in, one Transcript out ----------

VOICE_MAX = 10 * 1024 * 1024  # about ten minutes of browser audio; a request is a minute or two
# What browsers' MediaRecorder makes (Chrome and Firefox: webm or ogg, Safari: mp4), plus WAV for tests.
VOICE_TYPES = {"audio/webm": ".webm", "audio/ogg": ".ogg", "audio/mp4": ".m4a",
               "audio/wav": ".wav", "audio/x-wav": ".wav", "audio/wave": ".wav"}
VOICE_NAME_RE = re.compile(r"[A-Za-z0-9_-]{16,32}\.(webm|ogg|m4a|wav)")


def voice_dir(request: Request) -> Path:
    """This session's recordings. Another session's folder is never reachable."""
    return gw.WORKSPACES / "voice" / request.state.sid


@router.post("/api/v2/voice")
async def voice(request: Request, audio: UploadFile = File(...)) -> dict:
    """Transcribe one recording with the speech-to-text from the shared factory.
    Returns the Transcript and the URL to play the recording back (a ChangeItem's audio_url)."""
    # "audio/webm;codecs=opus" -> "audio/webm"
    content_type = (audio.content_type or "").split(";")[0].strip().lower()
    if content_type not in VOICE_TYPES:
        raise HTTPException(415, "That recording isn’t a sound file we can read.")
    data = await audio.read(VOICE_MAX + 1)
    if len(data) > VOICE_MAX:
        raise HTTPException(413, "That recording is too long. Keep it under a few minutes.")
    if len(data) == 0:
        raise HTTPException(422, "The recording was empty. Try again, a little closer to the microphone.")

    folder = voice_dir(request)
    folder.mkdir(parents=True, exist_ok=True)
    name = secrets.token_urlsafe(16) + VOICE_TYPES[content_type]
    path = folder / name
    path.write_bytes(data)

    try:
        transcript = await speech_to_text().transcribe(path)
    except Exception:
        raise HTTPException(502, "We couldn’t make out the recording. Try again, or type it instead.")
    return {"transcript": transcript.model_dump(mode="json"), "audio_url": f"/api/v2/voice/{name}"}


@router.get("/api/v2/voice/{name}")
def voice_file(name: str, request: Request):
    """Play back one of this session's recordings."""
    if not VOICE_NAME_RE.fullmatch(name):
        raise HTTPException(404, "No such recording")
    path = voice_dir(request) / name
    if not path.is_file():
        raise HTTPException(404, "No such recording")
    return FileResponse(path, headers={"X-Content-Type-Options": "nosniff"})


# ---------- developer view: the code of one version, read-only ----------
# ponytail: readable by anyone who knows the project id, like the previews themselves.
# Per-user ownership comes with sign-in (WP5).

def code_files(folder: Path) -> list[Path]:
    """Every file of a version, skipping the same caches and data as the old workspace."""
    found = []
    for path in sorted(folder.rglob("*")):
        if not path.is_file():
            continue
        parts = set(path.relative_to(folder).parts)
        if gw.SKIP & parts:
            continue
        found.append(path)
    return found


@router.get("/api/v2/projects/{project_id}/v{version:int}/files")
def version_files(project_id: str, version: int) -> dict:
    """The file names of one version, as paths inside it."""
    folder = version_folder(project_id, version)
    names = []
    for path in code_files(folder):
        names.append(path.relative_to(folder).as_posix())
    return {"files": names}


@router.get("/api/v2/projects/{project_id}/v{version:int}/file")
def version_file(project_id: str, version: int, path: str) -> dict:
    """The text of one file of one version."""
    folder = version_folder(project_id, version)
    target = file_inside(folder, path)
    return {"path": path, "content": target.read_text(errors="replace")}


@router.get("/api/v2/projects/{project_id}/v{version:int}/map")
def version_map(project_id: str, version: int) -> dict:
    """The code map of one version's Python API. Empty when the version has none (the mock makes plain HTML)."""
    folder = version_folder(project_id, version)
    if not (folder / "app").is_dir():
        return {"nodes": [], "edges": []}
    return code_map(folder)


@router.get("/api/v2/projects/{project_id}/v{version:int}/export")
def version_export(project_id: str, version: int):
    """Download one version's code as <project>-v<n>.zip."""
    folder = version_folder(project_id, version)
    name = f"{project_id}-v{version}"
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in code_files(folder):
            archive.write(path, f"{name}/{path.relative_to(folder).as_posix()}")
    return Response(buffer.getvalue(), media_type="application/zip",
                    headers={"Content-Disposition": f'attachment; filename="{name}.zip"'})
