import { beforeEach, describe, expect, it } from "vitest";
import { describeMark, notReadyReason, toChangeRequest, useAnnotations } from "./annotations";

const initial = useAnnotations.getState();
const submitBox = { x: 0.3, y: 0.7, width: 0.4, height: 0.08 };

beforeEach(() => {
  useAnnotations.setState(initial, true);
});

describe("annotations store", () => {
  it("numbers marks and makes the newest one active", () => {
    const store = useAnnotations.getState();
    const first = store.addMark({ kind: "circle", page: "book", elementIds: ["book.submit-button.1"], box: submitBox });
    const second = store.addMark({ kind: "pin", page: "book", elementIds: ["book.header.1"], box: submitBox });
    expect(first).toBe("change-1");
    expect(second).toBe("change-2");
    expect(useAnnotations.getState().activeId).toBe("change-2");
  });

  it("does not reuse a number after a mark is removed", () => {
    const store = useAnnotations.getState();
    store.addMark({ kind: "box", page: "book", elementIds: [], box: submitBox });
    store.remove("change-1");
    const next = store.addMark({ kind: "box", page: "book", elementIds: [], box: submitBox });
    expect(next).toBe("change-2");
    expect(useAnnotations.getState().marks.length).toBe(1);
  });

  it("puts a tool down when it is picked twice", () => {
    const store = useAnnotations.getState();
    store.chooseTool("circle");
    expect(useAnnotations.getState().tool).toBe("circle");
    store.chooseTool("circle");
    expect(useAnnotations.getState().tool).toBe(null);
  });

  it("waits until every mark has an instruction", () => {
    const store = useAnnotations.getState();
    expect(notReadyReason(useAnnotations.getState())).not.toBe(null);
    store.addMark({ kind: "circle", page: "book", elementIds: ["book.submit-button.1"], box: submitBox });
    expect(notReadyReason(useAnnotations.getState())).toBe("Say what to change for every mark.");
    store.setInstruction("change-1", "make this bigger and green");
    expect(notReadyReason(useAnnotations.getState())).toBe(null);
  });

  it("accepts a general change with no marks", () => {
    useAnnotations.getState().setGeneral("add opening hours");
    expect(notReadyReason(useAnnotations.getState())).toBe(null);
  });
});

describe("voice notes", () => {
  it("writes a voice note into the mark it was started for, with the recording", () => {
    const store = useAnnotations.getState();
    store.addMark({ kind: "circle", page: "book", elementIds: ["book.submit-button.1"], box: submitBox });
    store.setInstruction("change-1", "make it green");
    store.startVoice(1000);
    expect(notReadyReason(useAnnotations.getState())).toBe("Finish your voice note first.");
    // Picking another mark while talking doesn't move the note.
    store.addMark({ kind: "pin", page: "book", elementIds: ["book.header.1"], box: submitBox });
    store.writeVoice();
    store.attachVoice("and bigger", "/api/v2/voice/abc.webm");

    const marks = useAnnotations.getState().marks;
    expect(marks[0].instruction).toBe("make it green and bigger");
    expect(marks[0].audioUrl).toBe("/api/v2/voice/abc.webm");
    expect(marks[1].instruction).toBe("");
    expect(useAnnotations.getState().voice).toBe("idle");
    const request = toChangeRequest(useAnnotations.getState(), "fade-lab-bookings", 1);
    expect(request.items?.[0].audio_url).toBe("/api/v2/voice/abc.webm");
    expect(request.items?.[1].audio_url).toBe(null);
  });

  it("writes a voice note into the general change when no mark is selected", () => {
    const store = useAnnotations.getState();
    store.startVoice(0);
    store.attachVoice("add opening hours", "/api/v2/voice/abc.webm");
    expect(useAnnotations.getState().general).toBe("add opening hours");
  });

  it("drops a note whose mark was removed while it was written down", () => {
    const store = useAnnotations.getState();
    store.addMark({ kind: "box", page: "book", elementIds: [], box: submitBox });
    store.startVoice(0);
    store.remove("change-1");
    store.attachVoice("make it red", "/api/v2/voice/abc.webm");
    expect(useAnnotations.getState().marks.length).toBe(0);
    expect(useAnnotations.getState().general).toBe("");
  });

  it("keeps the reason a note failed until the next one starts", () => {
    const store = useAnnotations.getState();
    store.startVoice(0);
    store.failVoice("The recording was empty.");
    expect(useAnnotations.getState().voice).toBe("idle");
    expect(useAnnotations.getState().voiceError).toBe("The recording was empty.");
    store.startVoice(0);
    expect(useAnnotations.getState().voiceError).toBe(null);
  });
});

describe("toChangeRequest", () => {
  it("builds one round from every mark", () => {
    const store = useAnnotations.getState();
    store.addMark({ kind: "circle", page: "book", elementIds: ["book.submit-button.1"], box: submitBox });
    store.setInstruction("change-1", "  make this bigger and green ");
    store.addMark({ kind: "pin", page: "book", elementIds: ["book.header.1"], box: submitBox });
    store.setInstruction("change-2", "add opening hours");

    const request = toChangeRequest(useAnnotations.getState(), "fade-lab-bookings", 1);
    expect(request.project_id).toBe("fade-lab-bookings");
    expect(request.base_version).toBe(1);
    expect(request.round).toBe(1);
    expect(request.general_instruction).toBe(null);
    const items = request.items ?? [];
    expect(items.length).toBe(2);
    expect(items[0].instruction).toBe("make this bigger and green");
    expect(items[0].element_ids).toEqual(["book.submit-button.1"]);
    expect(items[1].kind).toBe("pin");
    expect(items[1].screenshot_url).toBe(null);
  });

  it("sends a general instruction when there is one", () => {
    useAnnotations.getState().setGeneral(" add opening hours ");
    const request = toChangeRequest(useAnnotations.getState(), "fade-lab-bookings", 2);
    expect(request.items).toEqual([]);
    expect(request.general_instruction).toBe("add opening hours");
    expect(request.round).toBe(2);
  });
});

describe("describeMark", () => {
  it("names the element in plain words", () => {
    expect(describeMark({ kind: "circle", elementIds: ["book.submit-button.1"] })).toBe("Circle on the submit button");
    expect(describeMark({ kind: "pin", elementIds: ["book.header.1", "book.shop-name.1"] })).toBe("Comment on the header and 1 more");
    expect(describeMark({ kind: "box", elementIds: [] })).toBe("Box on the page");
  });
});
