// What happens when the person asks for an app. Joins the stores and the gateway.
import type { AppSpec } from "@contracts";
import exampleSpec from "@examples/AppSpec.json";
import { getVersions, postBuild, postCancel, postChanges, postVoice } from "./api";
import { closeMicrophone, microphoneProblem, openMicrophone, stopRecording } from "./microphone";
import { notReadyReason, toChangeRequest, useAnnotations } from "./stores/annotations";
import { useBuild } from "./stores/build";
import { useRecording } from "./stores/recording";
import { useSession } from "./stores/session";

// Counts builds started on this page. A cancelled build's late answer carries an old number
// and is ignored, so it can't touch a newer build.
let currentRun = 0;

// Whatever was said or typed, build the example booking app.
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

// "Edit" on the "You said" card: stop the build and put the request, typed or spoken, in the box to fix.
export async function editRequest(): Promise<void> {
  const recording = useRecording.getState();
  recording.setText(recording.lastRequest);
  await cancelBuild();
}

// "Start a new app" in the menu: back to the empty screen.
export function newApp(): void {
  closeMicrophone(); // a voice note may still be recording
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

// The shortest time the "Got it" tick shows before the building screen takes over.
const GOT_IT_MS = 600;

// A plain-words reason a recording couldn't be written down.
function voiceProblem(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "We couldn’t make out the recording. Try again, or type it instead.";
}

// Stop recording and write down what was said. Throws with a plain-words reason.
async function writeDown(): Promise<{ text: string; audioUrl: string }> {
  const recording = await stopRecording();
  if (recording === null || recording.size === 0) {
    throw new Error("The recording was empty. Try again, a little closer to the microphone.");
  }
  const heard = await postVoice(recording);
  const text = heard.transcript.text.trim();
  if (text === "") {
    throw new Error("We didn’t catch any words. Try again, or type it instead.");
  }
  return { text: text, audioUrl: heard.audio_url };
}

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

// The mic button, second press: "Got it" while the recording is written down, then build.
export async function finishListening(): Promise<void> {
  if (useRecording.getState().phase !== "listening") {
    return;
  }
  useRecording.getState().finishListening();
  const pause = new Promise((resolve) => window.setTimeout(resolve, GOT_IT_MS));
  let text = "";
  try {
    const heard = await writeDown();
    text = heard.text;
  } catch (error) {
    useRecording.getState().failHearing(voiceProblem(error));
    return;
  }
  await pause;
  useRecording.getState().hear(text);
  useRecording.getState().settle();
  buildApp(text);
}

// "Cancel" while listening: switch the microphone off and forget what was said.
export function cancelListening(): void {
  closeMicrophone();
  useRecording.getState().cancelListening();
}

// The mic beside the instruction box, first press: record a voice note for the selected mark
// (or for the general change when no mark is selected).
export async function startVoiceNote(): Promise<void> {
  if (useAnnotations.getState().voice !== "idle" || useBuild.getState().building) {
    return;
  }
  try {
    await openMicrophone();
  } catch (error) {
    useAnnotations.getState().failVoice(microphoneProblem(error, "what to change"));
    return;
  }
  useAnnotations.getState().startVoice(Date.now());
}

// Second press: write the note down and add it to the instruction.
export async function finishVoiceNote(): Promise<void> {
  if (useAnnotations.getState().voice !== "listening") {
    return;
  }
  useAnnotations.getState().writeVoice();
  try {
    const heard = await writeDown();
    useAnnotations.getState().attachVoice(heard.text, heard.audioUrl);
  } catch (error) {
    useAnnotations.getState().failVoice(voiceProblem(error));
  }
}

// Throw the voice note away.
export function cancelVoiceNote(): void {
  closeMicrophone();
  useAnnotations.getState().failVoice(null);
}
