// What the person is saying or typing before it is sent.
// Slice 1 only tracks the record button's state; capturing audio comes with the voice slice.
import { create } from "zustand";

interface RecordingState {
  recording: boolean;
  text: string;         // the typed fallback
  lastRequest: string;  // what was last sent, shown back to the person
  startRecording: () => void;
  stopRecording: () => string;
  setText: (text: string) => void;
  submitText: () => string;
}

export const useRecording = create<RecordingState>()((set, get) => ({
  recording: false,
  text: "",
  lastRequest: "",

  startRecording() {
    set({ recording: true });
  },

  // Returns what was "heard". Until speech-to-text lands, that is a fixed placeholder.
  stopRecording() {
    const heard = "A spoken request";
    set({ recording: false, lastRequest: heard });
    return heard;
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
