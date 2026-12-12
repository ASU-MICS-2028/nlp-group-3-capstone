import { describe, expect, it } from "vitest";
import { bandLevels, microphoneProblem } from "./microphone";

describe("bandLevels", () => {
  it("is silent for silence and full for the loudest input", () => {
    expect(bandLevels(new Array(24).fill(0), 6)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(bandLevels(new Array(24).fill(255), 6)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it("averages each band separately", () => {
    const data = [255, 255, 0, 0];
    const levels = bandLevels(data, 2);
    expect(levels[0]).toBe(1);
    expect(levels[1]).toBe(0);
  });

  it("lifts quiet sounds so speech shows", () => {
    const quiet = bandLevels([64, 64], 1)[0];
    expect(quiet).toBeGreaterThan(64 / 255);
  });
});

describe("microphoneProblem", () => {
  it("explains a blocked microphone", () => {
    const blocked = new DOMException("denied", "NotAllowedError");
    expect(microphoneProblem(blocked)).toContain("blocked");
  });

  it("explains a missing microphone", () => {
    const missing = new DOMException("none", "NotFoundError");
    expect(microphoneProblem(missing)).toContain("couldn’t find");
  });
});
