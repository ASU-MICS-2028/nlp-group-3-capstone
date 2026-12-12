// Build progress and versions: what the status timeline and the preview show.
import { create } from "zustand";
import type { BuildEvent, BuildResult } from "@contracts";

export type Stage = BuildEvent["stage"];

// The steps the building screen shows, and which build stages each one covers.
// "ready" finishes the last step; "failed" marks the step the build was on.
export const STEPS: { label: string; stages: Stage[] }[] = [
  { label: "Understanding your request", stages: ["queued", "understanding"] },
  { label: "Building pages", stages: ["building"] },
  { label: "Checking it works", stages: ["checking"] },
  { label: "Putting it online", stages: ["deploying"] },
];

interface BuildState {
  building: boolean;
  stage: Stage | null;          // the latest stage of the current build
  message: string;              // the latest plain-words message, e.g. "Checking the pages work"
  error: string | null;
  versions: BuildResult[];      // newest first
  viewing: number | null;       // the version shown in the preview
  start: () => void;
  receive: (event: BuildEvent) => void;
  fail: (message: string) => void;
  finish: (result: BuildResult) => void;
  setVersions: (versions: BuildResult[]) => void;
  view: (version: number) => void;
  cancel: () => void;
  dismissError: () => void;
  reset: () => void;
}

export const useBuild = create<BuildState>()((set, get) => ({
  building: false,
  stage: null,
  message: "",
  error: null,
  versions: [],
  viewing: null,

  // A new build begins: clear the last one's progress.
  start() {
    set({ building: true, stage: null, message: "", error: null });
  },

  // One stage arrived over the event stream.
  receive(event) {
    if (!get().building) {
      return; // a late event from a build that already finished
    }
    if (event.stage === "failed") {
      get().fail(event.message);
      return;
    }
    set({ stage: event.stage, message: event.message });
  },

  // The build broke. Keep the stage it reached, so the timeline can mark where.
  fail(message) {
    set({ building: false, error: message });
  },

  // The build finished: show its version.
  finish(result) {
    set({ building: false, stage: "ready", message: result.summary });
    get().setVersions(withVersion(get().versions, result));
    set({ viewing: result.version });
  },

  setVersions(versions) {
    set({ versions: versions });
    // Show the newest version if nothing (or a version that no longer exists) is selected.
    const current = get().viewing;
    const stillThere = versions.some((v) => v.version === current);
    if (!stillThere && versions.length > 0) {
      set({ viewing: versions[0].version });
    }
  },

  // The version switcher: this is the rollback.
  view(version) {
    set({ viewing: version });
  },

  // The person pressed Cancel: back to where they were before the build.
  cancel() {
    set({ building: false, stage: null, message: "", error: null });
  },

  // Close the failed message.
  dismissError() {
    set({ stage: null, message: "", error: null });
  },

  // Start a new app: forget this one's versions.
  reset() {
    set({ building: false, stage: null, message: "", error: null, versions: [], viewing: null });
  },
}));

// Put a result into the list, replacing the same version if it is already there, newest first.
export function withVersion(versions: BuildResult[], result: BuildResult): BuildResult[] {
  const list: BuildResult[] = [];
  for (const v of versions) {
    if (v.version !== result.version) {
      list.push(v);
    }
  }
  list.push(result);
  list.sort((a, b) => b.version - a.version);
  return list;
}

// The preview URL of the version being viewed, or null before anything is built.
export function previewUrl(state: Pick<BuildState, "versions" | "viewing">): string | null {
  for (const v of state.versions) {
    if (v.version === state.viewing) {
      return v.preview_url ?? null;
    }
  }
  return null;
}

// Which of STEPS a build stage belongs to. Stages before the first step count as step 0.
function stepOf(stage: Stage): number {
  for (let i = 0; i < STEPS.length; i++) {
    if (STEPS[i].stages.includes(stage)) {
      return i;
    }
  }
  return 0;
}

// How far one step is: done, happening now, failed here, or still to come.
export function stepState(step: number, state: Pick<BuildState, "stage" | "error">): "done" | "current" | "failed" | "todo" {
  if (state.stage === "ready") {
    return "done";
  }
  // Before the first event arrives the build is already on step 0.
  let reached = 0;
  if (state.stage !== null) {
    reached = stepOf(state.stage);
  }
  if (step < reached) {
    return "done";
  }
  if (step > reached) {
    return "todo";
  }
  if (state.error) {
    return "failed";
  }
  return "current";
}
