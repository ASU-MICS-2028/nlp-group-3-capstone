import { beforeEach, describe, expect, it } from "vitest";
import { formatDuration, useRecording } from "./recording";

const initial = useRecording.getState();

beforeEach(() => {
  useRecording.setState(initial, true);
});

describe("recording store", () => {
  it("listens, then reports the note and its length", () => {
    const store = useRecording.getState();
    store.startListening(1000);
    expect(useRecording.getState().phase).toBe("listening");
    const heard = store.finishListening(8200);
    expect(heard).toBe("A voice note, 0:07");
    expect(useRecording.getState().phase).toBe("heard");
    expect(useRecording.getState().lastRequest).toBe(heard);
    expect(useRecording.getState().spoken).toBe(true);
    store.settle();
    expect(useRecording.getState().phase).toBe("idle");
  });

  it("throws a recording away on cancel", () => {
    const store = useRecording.getState();
    store.startListening(1000);
    store.cancelListening();
    expect(useRecording.getState().phase).toBe("idle");
    expect(useRecording.getState().lastRequest).toBe("");
  });

  it("clears an old microphone error when listening starts", () => {
    const store = useRecording.getState();
    store.setMicError("blocked");
    store.startListening(0);
    expect(useRecording.getState().micError).toBe(null);
  });

  it("sends typed text trimmed and clears the box", () => {
    const store = useRecording.getState();
    store.setText("  a booking page for my barbershop  ");
    expect(store.submitText()).toBe("a booking page for my barbershop");
    expect(useRecording.getState().text).toBe("");
    expect(useRecording.getState().spoken).toBe(false);
  });

  it("sends nothing for empty text", () => {
    const store = useRecording.getState();
    store.setText("   ");
    expect(store.submitText()).toBe("");
    expect(useRecording.getState().lastRequest).toBe("");
  });
});

describe("formatDuration", () => {
  it("writes minutes and two-digit seconds", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(7000)).toBe("0:07");
    expect(formatDuration(65400)).toBe("1:05");
    expect(formatDuration(-50)).toBe("0:00");
  });
});
