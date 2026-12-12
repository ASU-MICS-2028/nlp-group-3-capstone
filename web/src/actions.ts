// What happens when the person asks for an app. Joins the stores and the gateway.
import type { AppSpec } from "@contracts";
import exampleSpec from "@examples/AppSpec.json";
import { getVersions, postBuild, postCancel } from "./api";
import { useBuild } from "./stores/build";
import { useRecording } from "./stores/recording";
import { useSession } from "./stores/session";

// Counts builds started on this page. A cancelled build's late answer carries an old number
// and is ignored, so it can't touch a newer build.
let currentRun = 0;

// Slice 1: whatever was said or typed, build the example booking app.
// The voice dialogue that turns a request into a real AppSpec is WP2's job.
export async function buildApp(_request: string): Promise<void> {
  const build = useBuild.getState();
  if (build.building) {
    return;
  }
  build.start();
  currentRun += 1;
  const run = currentRun;
  try {
    // JSON imports lose the contract's "at least one item" lists, so TypeScript needs the cast.
    // The gateway validates the spec against the real contract anyway.
    const result = await postBuild(exampleSpec as unknown as AppSpec);
    if (run !== currentRun) {
      return;
    }
    useSession.getState().setProject(result.project_id);
    useBuild.getState().finish(result);
    // The server may hold versions this page hasn't seen (another tab, an earlier visit).
    await loadVersions();
  } catch (error) {
    if (run !== currentRun) {
      return; // the person cancelled this build: nothing to report
    }
    const message = error instanceof Error ? error.message : String(error);
    useBuild.getState().fail(message);
  }
}

// Load the versions of the project this browser last worked on, e.g. after a reload.
export async function loadVersions(): Promise<void> {
  const projectId = useSession.getState().projectId;
  if (!projectId) {
    return;
  }
  try {
    const versions = await getVersions(projectId);
    useBuild.getState().setVersions(versions);
  } catch {
    // The project is gone or the server can't be reached: keep whatever this page already shows.
  }
}

// The Cancel button on the building screen.
export async function cancelBuild(): Promise<void> {
  currentRun += 1;
  useBuild.getState().cancel();
  await postCancel();
}

// "Edit" on the "You said" card: stop the build and put the typed request back in the box.
export async function editRequest(): Promise<void> {
  const recording = useRecording.getState();
  if (!recording.spoken) {
    recording.setText(recording.lastRequest);
  }
  await cancelBuild();
}

// "Start a new app" in the menu: back to the empty screen.
export function newApp(): void {
  useSession.getState().setProject(null);
  useBuild.getState().reset();
}
