"""Mock build engine (WP4 replaces this).

build() copies the sample app in sample_app/ into <output_dir>/<project_id>/v1/ and reports it
as a ready BuildResult. apply_changes() copies the base version to the next version and adds a
visible notice listing the requested changes, so the preview visibly changes between versions.
Both send the same BuildEvent stages the real engine will.
"""
import asyncio
import html
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from shared.contracts import AppSpec, BuildEvent, BuildResult, ChangeRequest, OnEvent
from shared.mocks._examples import example

SAMPLE_APP = Path(__file__).resolve().parent / "sample_app"
ID_RE = re.compile(r'data-mesora-id="([^"]+)"')
PAGES = {"book": "index.html", "bookings": "bookings.html"}


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "project"


def element_ids(folder: Path) -> list[str]:
    """Every data-mesora-id in the HTML files of one built version, in page order."""
    ids: list[str] = []
    for page in PAGES.values():
        ids += ID_RE.findall((folder / page).read_text())
    return ids


class MockBuildEngine:
    def __init__(self, output_dir: Path, base_url: str = "", delay: float = 0.0):
        self.output_dir = Path(output_dir)
        self.base_url = base_url.rstrip("/")   # the gateway's base URL; "" gives relative URLs
        self.delay = delay                      # seconds between stages, to make progress visible in the UI

    def folder(self, project_id: str, version: int) -> Path:
        return self.output_dir / project_id / f"v{version}"

    async def _stage(self, on_event: Optional[OnEvent], project_id: str, version: int, stage: str,
                     message: str, progress: float) -> None:
        if on_event:
            await on_event(BuildEvent(project_id=project_id, version=version, stage=stage, message=message,
                                      progress=progress, at=datetime.now(timezone.utc)))
        if self.delay:
            await asyncio.sleep(self.delay)

    def _result(self, project_id: str, version: int, summary: str) -> BuildResult:
        template = BuildResult.model_validate_json(example("BuildResult"))
        base = f"{self.base_url}/p/{project_id}/v{version}/"
        shots = [s.model_copy(update={"url": f"{self.base_url}/api/previews/{project_id}/v{version}/{s.page}.png"})
                 for s in template.screenshots]
        return template.model_copy(update={
            "project_id": project_id, "version": version, "preview_url": base, "screenshots": shots,
            "element_ids": element_ids(self.folder(project_id, version)), "summary": summary,
        })

    async def build(self, spec: AppSpec, on_event: Optional[OnEvent] = None) -> BuildResult:
        if not spec.confirmed:
            raise ValueError("the AppSpec must be confirmed by the user before building")
        pid = slug(spec.project_name)
        await self._stage(on_event, pid, 1, "queued", "Your app is in the queue", 0.0)
        await self._stage(on_event, pid, 1, "understanding", "Reading your description", 0.15)
        await self._stage(on_event, pid, 1, "building", f"Building {len(spec.pages)} pages", 0.4)
        out = self.folder(pid, 1)
        shutil.rmtree(out, ignore_errors=True)
        shutil.copytree(SAMPLE_APP, out)
        await self._stage(on_event, pid, 1, "checking", "Checking the pages work", 0.7)
        await self._stage(on_event, pid, 1, "deploying", "Putting it online", 0.9)
        result = self._result(pid, 1, f"Your app, {spec.project_name}, is ready.")
        await self._stage(on_event, pid, 1, "ready", result.summary, 1.0)
        return result

    async def apply_changes(self, change: ChangeRequest, on_event: Optional[OnEvent] = None) -> BuildResult:
        pid, base = change.project_id, change.base_version
        src = self.folder(pid, base)
        if not src.exists():
            raise FileNotFoundError(f"no version {base} of project {pid}")
        version = max(int(p.name[1:]) for p in src.parent.glob("v*")) + 1
        n = len(change.items) + (1 if change.general_instruction else 0)
        await self._stage(on_event, pid, version, "understanding", f"Reading {n} change{'s' * (n != 1)}", 0.15)
        await self._stage(on_event, pid, version, "building", "Making the changes", 0.4)
        out = self.folder(pid, version)
        shutil.rmtree(out, ignore_errors=True)
        shutil.copytree(src, out)
        wanted = [i.instruction for i in change.items] + ([change.general_instruction] if change.general_instruction else [])
        notice = (f'<p class="notice" data-mesora-id="book.change-notice.{change.round}">Round {change.round} '
                  f'(mock, nothing really changed): ' + html.escape("; ".join(wanted)) + "</p>\n")
        page = out / PAGES["book"]
        page.write_text(page.read_text().replace("<main>\n", "<main>\n  " + notice, 1))
        await self._stage(on_event, pid, version, "checking", "Checking the pages work", 0.7)
        result = self._result(pid, version, f"Done: I made {n} change{'s' * (n != 1)}.")
        await self._stage(on_event, pid, version, "ready", result.summary, 1.0)
        return result
