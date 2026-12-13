import { beforeEach, describe, expect, it } from "vitest";
import { formatDuration, useRecording } from "./recording";

const initial = useRecording.getState();

beforeEach(() => {
  useRecording.setState(initial, true);
});

describe("recording store", () => {
  it("listens, then keeps what was heard", () => {
    const store = useRecording.getState();
    store.startListening(1000);
    expect(useRecording.getState().phase).toBe("listening");
    store.finishListening();
    expect(useRecording.getState().phase).toBe("heard");
    expect(useRecording.getState().startedAt).toBe(null);
    store.hear("a booking page for my barbershop");
    expect(useRecording.getState().lastRequest).toBe("a booking page for my barbershop");
    store.settle();
    expect(useRecording.getState().phase).toBe("idle");
  });

  it("goes back to the start with the reason when the recording can't be written down", () => {
    const store = useRecording.getState();
    store.startListening(1000);
    store.finishListening();
    store.failHearing("The recording was empty.");
    expect(useRecording.getState().phase).toBe("idle");
    expect(useRecording.getState().micError).toBe("The recording was empty.");
    expect(useRecording.getState().lastRequest).toBe("");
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
