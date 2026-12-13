// What the person is saying or typing before it is sent.
import { create } from "zustand";

// idle: nothing happening. listening: the mic is on.
// heard: "Got it" while the recording is written down, just before the build starts.
export type Phase = "idle" | "listening" | "heard";

interface RecordingState {
  phase: Phase;
  startedAt: number | null;  // when listening began, in milliseconds
  micError: string | null;   // why the microphone didn't start, in plain words
  text: string;              // the typed fallback
  lastRequest: string;       // what was last sent, shown back to the person
  startListening: (now: number) => void;
  finishListening: () => void;
  hear: (text: string) => void;
  failHearing: (message: string) => void;
  cancelListening: () => void;
  settle: () => void;
  setMicError: (message: string | null) => void;
  setText: (text: string) => void;
  submitText: () => string;
}

// 7000 milliseconds -> "0:07"
export function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.round(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const padded = String(seconds).padStart(2, "0");
  return `${minutes}:${padded}`;
}

export const useRecording = create<RecordingState>()((set, get) => ({
  phase: "idle",
  startedAt: null,
  micError: null,
  text: "",
  lastRequest: "",

  startListening(now) {
    set({ phase: "listening", startedAt: now, micError: null });
  },

  // The person pressed the button again: stop the timer while the recording is written down.
  finishListening() {
    set({ phase: "heard", startedAt: null });
  },

  // The recording came back as text: that is what the person asked for.
  hear(text) {
    set({ lastRequest: text });
  },

  // The recording couldn't be written down: back to the start, with the reason.
  failHearing(message) {
    set({ phase: "idle", micError: message });
  },

  // Throw the recording away and go back to the start.
  cancelListening() {
    set({ phase: "idle", startedAt: null });
  },

  // The "Got it" moment is over.
  settle() {
    set({ phase: "idle" });
  },

  setMicError(message) {
    set({ micError: message });
  },

  setText(text) {
    set({ text: text });
  },

  // Returns the typed request, trimmed, and clears the box. Empty text sends nothing.
  submitText() {
    const request = get().text.trim();
    if (request === "") {
      return "";
    }
    set({ text: "", lastRequest: request });
    return request;
  },
}));
