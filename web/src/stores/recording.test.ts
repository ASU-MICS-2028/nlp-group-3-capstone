import { beforeEach, describe, expect, it } from "vitest";
import { useRecording } from "./recording";

const initial = useRecording.getState();

beforeEach(() => {
  useRecording.setState(initial, true);
});

describe("recording store", () => {
  it("toggles recording and remembers the request", () => {
    const store = useRecording.getState();
    store.startRecording();
    expect(useRecording.getState().recording).toBe(true);
    const heard = store.stopRecording();
    expect(useRecording.getState().recording).toBe(false);
    expect(useRecording.getState().lastRequest).toBe(heard);
    expect(useRecording.getState().spoken).toBe(true);
  });

  it("sends typed text trimmed and clears the box", () => {
    const store = useRecording.getState();
    store.setText("  a booking page for my barbershop  ");
    expect(store.submitText()).toBe("a booking page for my barbershop");
    expect(useRecording.getState().text).toBe("");
  });

  it("sends nothing for empty text", () => {
    const store = useRecording.getState();
    store.setText("   ");
    expect(store.submitText()).toBe("");
    expect(useRecording.getState().lastRequest).toBe("");
  });
});
