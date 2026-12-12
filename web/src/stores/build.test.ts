import { beforeEach, describe, expect, it } from "vitest";
import type { BuildEvent, BuildResult } from "@contracts";
import exampleResult from "@examples/BuildResult.json";
import { previewUrl, stepState, useBuild, withVersion } from "./build";

const initial = useBuild.getState();

function event(stage: BuildEvent["stage"], message = "working"): BuildEvent {
  return { project_id: "fade-lab-bookings", version: 1, stage: stage, message: message, at: "2026-12-12T10:00:00Z" };
}

function result(version: number): BuildResult {
  const base = exampleResult as unknown as BuildResult;
  return { ...base, version: version, preview_url: `/p/fade-lab-bookings/v${version}/` };
}

beforeEach(() => {
  useBuild.setState(initial, true);
});

describe("build store", () => {
  it("follows a build from queued to ready", () => {
    const store = useBuild.getState();
    store.start();
    store.receive(event("queued", "Your app is in the queue"));
    expect(useBuild.getState().stage).toBe("queued");
    expect(stepState("queued", useBuild.getState())).toBe("current");
    expect(stepState("building", useBuild.getState())).toBe("todo");

    store.receive(event("checking"));
    expect(stepState("queued", useBuild.getState())).toBe("done");
    expect(stepState("checking", useBuild.getState())).toBe("current");

    store.receive(event("ready"));
    store.finish(result(1));
    const state = useBuild.getState();
    expect(state.building).toBe(false);
    expect(stepState("ready", state)).toBe("done");
    expect(state.viewing).toBe(1);
    expect(previewUrl(state)).toBe("/p/fade-lab-bookings/v1/");
  });

  it("shows a failed build with its message at the stage it reached", () => {
    const store = useBuild.getState();
    store.start();
    store.receive(event("building"));
    store.receive(event("failed", "The build failed: disk full"));
    const state = useBuild.getState();
    expect(state.building).toBe(false);
    expect(state.error).toBe("The build failed: disk full");
    expect(stepState("building", state)).toBe("failed");
    expect(stepState("queued", state)).toBe("done");
    expect(stepState("ready", state)).toBe("todo");
  });

  it("ignores late events when no build is running", () => {
    useBuild.getState().receive(event("building"));
    expect(useBuild.getState().stage).toBe(null);
  });

  it("switches the preview between versions (rollback)", () => {
    const store = useBuild.getState();
    store.setVersions([result(2), result(1)]);
    expect(useBuild.getState().viewing).toBe(2);
    store.view(1);
    expect(previewUrl(useBuild.getState())).toBe("/p/fade-lab-bookings/v1/");
  });

  it("keeps versions newest first without duplicates", () => {
    const list = withVersion([result(1), result(2)], result(2));
    const numbers = list.map((v) => v.version);
    expect(numbers).toEqual([2, 1]);
  });

  it("has no preview before anything is built", () => {
    expect(previewUrl(useBuild.getState())).toBe(null);
  });
});
