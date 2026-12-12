// What happens when the person asks for an app. Joins the stores and the gateway.
import type { AppSpec } from "@contracts";
import exampleSpec from "@examples/AppSpec.json";
import { getVersions, postBuild, postCancel, postChanges } from "./api";
import { closeMicrophone, microphoneProblem, openMicrophone } from "./microphone";
import { notReadyReason, toChangeRequest, useAnnotations } from "./stores/annotations";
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
  useAnnotations.getState().clear();
}

// "Apply changes": send every pending mark as one change round on the version being shown.
// The marks are cleared only when the new version is ready, so a failed round loses nothing.
export async function applyChanges(): Promise<void> {
  const build = useBuild.getState();
  const projectId = useSession.getState().projectId;
  const baseVersion = build.viewing;
  const marks = useAnnotations.getState();
  if (build.building || projectId === null || baseVersion === null) {
    return;
  }
  if (notReadyReason(marks) !== null) {
    return;
  }
  const request = toChangeRequest(marks, projectId, baseVersion);
  marks.chooseTool(null);
  build.start();
  currentRun += 1;
  const run = currentRun;
  try {
    const result = await postChanges(request);
    if (run !== currentRun) {
      return;
    }
    useBuild.getState().finish(result);
    useAnnotations.getState().clear();
    await loadVersions();
  } catch (error) {
    if (run !== currentRun) {
      return; // the person cancelled this round: the marks are still there
    }
    const message = error instanceof Error ? error.message : String(error);
    useBuild.getState().fail(message);
  }
}

// How long the "Got it" tick shows before the building screen takes over.
const GOT_IT_MS = 600;

// The mic button, first press: ask for the microphone and start listening.
export async function startListening(): Promise<void> {
  if (useRecording.getState().phase !== "idle") {
    return;
  }
  try {
    await openMicrophone();
  } catch (error) {
    useRecording.getState().setMicError(microphoneProblem(error));
    return;
  }
  useRecording.getState().startListening(Date.now());
}

// The mic button, second press: stop, show "Got it" for a moment, then build.
export async function finishListening(): Promise<void> {
  if (useRecording.getState().phase !== "listening") {
    return;
  }
  closeMicrophone();
  const request = useRecording.getState().finishListening(Date.now());
  await new Promise((resolve) => window.setTimeout(resolve, GOT_IT_MS));
  useRecording.getState().settle();
  buildApp(request);
}

// "Cancel" while listening: switch the microphone off and forget what was said.
export function cancelListening(): void {
  closeMicrophone();
  useRecording.getState().cancelListening();
}
