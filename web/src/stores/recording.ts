// What the person is saying or typing before it is sent.
// The microphone is opened only to show the sound level; capturing the audio comes with the voice slice.
import { create } from "zustand";

// idle: nothing happening. listening: the mic is on. heard: the "Got it" moment before the build starts.
export type Phase = "idle" | "listening" | "heard";

interface RecordingState {
  phase: Phase;
  startedAt: number | null;  // when listening began, in milliseconds
  micError: string | null;   // why the microphone didn't start, in plain words
  text: string;              // the typed fallback
  lastRequest: string;       // what was last sent, shown back to the person
  spoken: boolean;           // true if the last request was a recording, not typed text
  startListening: (now: number) => void;
  finishListening: (now: number) => string;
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
  spoken: false,

  startListening(now) {
    set({ phase: "listening", startedAt: now, micError: null });
  },

  // Returns what was "heard". Until speech-to-text lands, that is the note and its length.
  finishListening(now) {
    const startedAt = get().startedAt ?? now;
    const heard = `A voice note, ${formatDuration(now - startedAt)}`;
    set({ phase: "heard", startedAt: null, lastRequest: heard, spoken: true });
    return heard;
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
    set({ text: "", lastRequest: request, spoken: false });
    return request;
  },
}));
