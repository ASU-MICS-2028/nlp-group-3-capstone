// Marks on the preview (boxes, circles, pins), each with what to change, waiting for "Apply changes".
import { create } from "zustand";
import type { Box, ChangeItem, ChangeRequest } from "@contracts";

export type Tool = "box" | "circle" | "pin";

export interface Mark {
  id: string;            // "change-1", "change-2"…: also the number shown on the preview
  kind: Tool;
  page: string;          // which page of the app it is on, e.g. "book"
  elementIds: string[];  // data-mesora-id values inside the mark
  box: Box;              // where it is, as fractions of the whole page
  instruction: string;   // what to change, typed (voice comes in slice 3)
}

interface AnnotationsState {
  tool: Tool | null;         // the drawing tool picked, or null to use the app normally
  marks: Mark[];
  activeId: string | null;   // the mark whose instruction is being typed
  general: string;           // a change not tied to one place
  counter: number;           // numbers new marks, never reused within a round
  chooseTool: (tool: Tool | null) => void;
  addMark: (mark: Omit<Mark, "id" | "instruction">) => string;
  setInstruction: (id: string, text: string) => void;
  select: (id: string | null) => void;
  remove: (id: string) => void;
  setGeneral: (text: string) => void;
  clear: () => void;
}

export const useAnnotations = create<AnnotationsState>()((set, get) => ({
  tool: null,
  marks: [],
  activeId: null,
  general: "",
  counter: 0,

  // Picking the same tool again puts it down.
  chooseTool(tool) {
    if (get().tool === tool) {
      set({ tool: null });
      return;
    }
    set({ tool: tool });
  },

  // A new mark becomes the active one, so its instruction can be typed straight away.
  addMark(mark) {
    const number = get().counter + 1;
    const id = `change-${number}`;
    const full: Mark = { ...mark, id: id, instruction: "" };
    set({ marks: [...get().marks, full], activeId: id, counter: number });
    return id;
  },

  setInstruction(id, text) {
    const updated: Mark[] = [];
    for (const mark of get().marks) {
      if (mark.id === id) {
        updated.push({ ...mark, instruction: text });
      } else {
        updated.push(mark);
      }
    }
    set({ marks: updated });
  },

  select(id) {
    set({ activeId: id });
  },

  remove(id) {
    const kept: Mark[] = [];
    for (const mark of get().marks) {
      if (mark.id !== id) {
        kept.push(mark);
      }
    }
    let activeId = get().activeId;
    if (activeId === id) {
      activeId = null;
    }
    set({ marks: kept, activeId: activeId });
  },

  setGeneral(text) {
    set({ general: text });
  },

  // After a round is applied, or when starting a new app.
  clear() {
    set({ tool: null, marks: [], activeId: null, general: "", counter: 0 });
  },
}));

const KIND_WORDS: Record<Tool, string> = { box: "Box", circle: "Circle", pin: "Comment" };

// A mark in plain words for the list: "Circle on the submit button", "Comment on the header and 1 more".
export function describeMark(mark: Pick<Mark, "kind" | "elementIds">): string {
  const kind = KIND_WORDS[mark.kind];
  if (mark.elementIds.length === 0) {
    return `${kind} on the page`;
  }
  // "book.submit-button.1" -> "submit button"
  const parts = mark.elementIds[0].split(".");
  const name = parts[1].split("-").join(" ");
  const others = mark.elementIds.length - 1;
  if (others === 0) {
    return `${kind} on the ${name}`;
  }
  return `${kind} on the ${name} and ${others} more`;
}

// Why "Apply changes" can't be pressed yet, or null when it can.
export function notReadyReason(state: Pick<AnnotationsState, "marks" | "general">): string | null {
  if (state.marks.length === 0 && state.general.trim() === "") {
    return "Mark something on your app, or type a change.";
  }
  for (const mark of state.marks) {
    if (mark.instruction.trim() === "") {
      return "Say what to change for every mark.";
    }
  }
  return null;
}

// One ChangeRequest for all pending marks. The round follows the version: changing v1 is round 1.
export function toChangeRequest(
  state: Pick<AnnotationsState, "marks" | "general">,
  projectId: string,
  baseVersion: number,
): ChangeRequest {
  const items: ChangeItem[] = [];
  for (const mark of state.marks) {
    items.push({
      id: mark.id,
      kind: mark.kind,
      page: mark.page,
      element_ids: mark.elementIds,
      box: mark.box,
      screenshot_url: null, // WP4 takes screenshots
      instruction: mark.instruction.trim(),
      audio_url: null,
    });
  }
  let general: string | null = state.general.trim();
  if (general === "") {
    general = null;
  }
  return {
    contract_version: "1",
    project_id: projectId,
    base_version: baseVersion,
    round: baseVersion,
    items: items,
    general_instruction: general,
  };
}
