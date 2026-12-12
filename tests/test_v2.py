"""Workspace v2 endpoints (WP1): build from an AppSpec, list versions, serve previews safely."""
import asyncio
import importlib
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

EXAMPLE_SPEC = Path(__file__).resolve().parent.parent / "shared" / "contracts" / "examples" / "AppSpec.json"
PROJECT = "fade-lab-bookings"   # the slug of the example spec's project name


@pytest.fixture
def gw(tmp_path, monkeypatch):
    """A fresh gateway module whose workspace is a temporary folder."""
    monkeypatch.setenv("WORKSPACE_DIR", str(tmp_path))
    monkeypatch.setenv("BUILD_STAGE_DELAY", "0")
    import server.app
    return importlib.reload(server.app)


@pytest.fixture
def client(gw):
    with TestClient(gw.app) as c:
        c.get("/")   # gets the session cookie
        yield c


def spec() -> dict:
    """The example AppSpec as a dict."""
    return json.loads(EXAMPLE_SPEC.read_text())


def listen(gw, client) -> asyncio.Queue:
    """A queue that receives every event this client's session sends over SSE."""
    sid = client.cookies["sid"]
    session = gw.Session(sid)
    gw.SESSIONS[sid] = session
    queue = asyncio.Queue()
    session.listeners.add(queue)
    return queue


def test_build_returns_result_and_streams_stages(gw, client):
    queue = listen(gw, client)
    r = client.post("/api/v2/build", json=spec())
    assert r.status_code == 200, r.text
    result = r.json()
    assert result["project_id"] == PROJECT
    assert result["version"] == 1
    assert result["status"] == "ready"
    assert result["preview_url"] == f"/p/{PROJECT}/v1/"

    stages = []
    while not queue.empty():
        ev = queue.get_nowait()
        assert ev["type"] == "status" and ev["agent"] == "build"
        assert ev["detail"] == ev["data"]["message"]
        stages.append(ev["data"]["stage"])
    assert stages[0] == "queued"
    assert stages[-1] == "ready"


def test_versions_lists_built_versions(client):
    client.post("/api/v2/build", json=spec())
    r = client.get(f"/api/v2/projects/{PROJECT}/versions")
    assert r.status_code == 200
    versions = r.json()
    assert len(versions) == 1
    assert versions[0]["version"] == 1
    assert versions[0]["preview_url"] == f"/p/{PROJECT}/v1/"


def test_preview_serves_files_sandboxed(client):
    client.post("/api/v2/build", json=spec())
    page = client.get(f"/p/{PROJECT}/v1/")
    assert page.status_code == 200
    assert "data-mesora-id" in page.text
    assert page.headers["content-security-policy"] == "sandbox allow-scripts allow-forms"
    css = client.get(f"/p/{PROJECT}/v1/style.css")
    assert css.status_code == 200
    assert css.headers["content-type"].startswith("text/css")


@pytest.mark.parametrize("path", [
    "%2e%2e/results/v1.json",            # the saved result, one folder up
    "..%2fresults%2fv1.json",
    "%2e%2e/%2e%2e/%2e%2e/%2e%2e/etc/passwd",
    "%2fetc%2fpasswd",                   # an absolute path
    "missing.html",
])
def test_preview_blocks_paths_outside_the_version(client, path):
    client.post("/api/v2/build", json=spec())
    r = client.get(f"/p/{PROJECT}/v1/{path}")
    assert r.status_code == 404


def test_invalid_spec_is_rejected(client):
    bad = spec()
    bad["pages"] = "not a list"
    assert client.post("/api/v2/build", json=bad).status_code == 422
    typo = spec()
    typo["project_nmae"] = "x"   # unknown fields are an error
    assert client.post("/api/v2/build", json=typo).status_code == 422


def test_unconfirmed_spec_is_rejected(client):
    draft = spec()
    draft["confirmed"] = False
    draft["confirmed_at"] = None
    assert client.post("/api/v2/build", json=draft).status_code == 422


def test_unknown_project_and_version(client):
    assert client.get("/api/v2/projects/nope/versions").status_code == 404
    assert client.get("/api/v2/projects/..%2f..%2fetc/versions").status_code == 404
    assert client.get("/p/nope/v1/").status_code == 404
    client.post("/api/v2/build", json=spec())
    assert client.get(f"/p/{PROJECT}/v9/").status_code == 404


def test_second_build_while_busy_is_refused(gw, client):
    listen(gw, client)
    gw.SESSIONS[client.cookies["sid"]].busy = "Building your app"
    assert client.post("/api/v2/build", json=spec()).status_code == 409


def test_failed_build_reports_the_error(gw, client, monkeypatch):
    class BrokenEngine:
        async def build(self, spec, on_event=None):
            raise RuntimeError("disk full")

    monkeypatch.setattr(gw.v2, "make_engine", BrokenEngine)
    queue = listen(gw, client)
    r = client.post("/api/v2/build", json=spec())
    assert r.status_code == 500
    assert "disk full" in r.json()["detail"]

    last = None
    while not queue.empty():
        last = queue.get_nowait()
    assert last["data"]["stage"] == "failed"
    assert "disk full" in last["data"]["message"]
    assert gw.SESSIONS[client.cookies["sid"]].busy is None


def test_old_ui_still_served(client):
    assert client.get("/").status_code == 200
    assert client.get("/api/state").status_code == 200


def test_cancel_with_nothing_running(client):
    assert client.post("/api/v2/build/cancel").status_code == 409


def test_cancel_stops_a_running_build(gw, client, monkeypatch):
    import threading
    import time

    class SlowEngine:
        async def build(self, spec, on_event=None):
            await asyncio.sleep(30)

    monkeypatch.setattr(gw.v2, "make_engine", SlowEngine)
    listen(gw, client)
    session = gw.SESSIONS[client.cookies["sid"]]

    answers = []

    def start_build():
        """Send the build request from another thread, since it waits until the build ends."""
        answers.append(client.post("/api/v2/build", json=spec()))

    worker = threading.Thread(target=start_build)
    worker.start()
    end = time.time() + 5
    while session.busy is None and time.time() < end:
        time.sleep(0.02)
    assert session.busy is not None

    assert client.post("/api/v2/build/cancel").status_code == 200
    worker.join(5)
    assert answers[0].status_code == 409
    assert session.busy is None
