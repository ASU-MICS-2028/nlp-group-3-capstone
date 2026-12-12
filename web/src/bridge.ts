// The workspace's side of the conversation with the bridge script inside the preview
// (server/static/mesora-bridge.js). The preview is sandboxed, so this is the only way in.
// Every message is checked: it must come from the preview's own window and have a known type.
import type { Box } from "@contracts";

export interface View {
  scrollX: number;
  scrollY: number;
  pageWidth: number;
  pageHeight: number;
  viewWidth: number;
  viewHeight: number;
}

export interface Selection {
  elementIds: string[];
  box: Box;      // fractions of the whole page
  page: string;  // e.g. "book"
}

// How long to wait for the preview to answer before giving up.
const ANSWER_TIMEOUT_MS = 2000;

let frame: HTMLIFrameElement | null = null;
let requestCounter = 0;
const waiting = new Map<string, (selection: Selection | null) => void>();
let onView: (view: View) => void = () => {};

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isView(value: unknown): value is View {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return isNumber(v.scrollX) && isNumber(v.scrollY) && isNumber(v.pageWidth) && isNumber(v.pageHeight)
    && isNumber(v.viewWidth) && isNumber(v.viewHeight);
}

function isSelection(value: Record<string, unknown>): boolean {
  if (!Array.isArray(value.elementIds) || typeof value.page !== "string") {
    return false;
  }
  for (const id of value.elementIds) {
    if (typeof id !== "string") {
      return false;
    }
  }
  const box = value.box as Record<string, unknown> | null;
  if (typeof box !== "object" || box === null) {
    return false;
  }
  return isNumber(box.x) && isNumber(box.y) && isNumber(box.width) && isNumber(box.height);
}

// Answers from the preview. Anything not from the current preview frame, or of an unknown type, is ignored.
function handleMessage(event: MessageEvent) {
  if (frame === null || event.source !== frame.contentWindow) {
    return;
  }
  const data = event.data;
  if (typeof data !== "object" || data === null) {
    return;
  }
  if (data.type === "mesora:viewport" && isView(data.view)) {
    onView(data.view);
    return;
  }
  if (data.type === "mesora:selected" && typeof data.requestId === "string" && isSelection(data)) {
    const resolve = waiting.get(data.requestId);
    if (resolve) {
      waiting.delete(data.requestId);
      resolve({ elementIds: data.elementIds, box: data.box, page: data.page });
    }
  }
}

// Start talking to a preview frame. Call again whenever the frame loads a new page.
// Returns a function that stops listening.
export function connectBridge(iframe: HTMLIFrameElement, viewChanged: (view: View) => void): () => void {
  frame = iframe;
  onView = viewChanged;
  window.addEventListener("message", handleMessage);
  // The sandboxed preview has no origin of its own ("null"), so "*" is the only target that reaches it.
  // Nothing private is sent: only boxes and points.
  iframe.contentWindow?.postMessage({ type: "mesora:hello" }, "*");
  return () => {
    window.removeEventListener("message", handleMessage);
    if (frame === iframe) {
      frame = null;
    }
  };
}

// Send a question and wait for its answer, or null if the preview doesn't answer in time.
function ask(message: Record<string, unknown>): Promise<Selection | null> {
  if (frame === null || frame.contentWindow === null) {
    return Promise.resolve(null);
  }
  requestCounter += 1;
  const requestId = `r${requestCounter}`;
  const target = frame.contentWindow;
  return new Promise((resolve) => {
    waiting.set(requestId, resolve);
    target.postMessage({ ...message, requestId: requestId }, "*");
    window.setTimeout(() => {
      if (waiting.has(requestId)) {
        waiting.delete(requestId);
        resolve(null);
      }
    }, ANSWER_TIMEOUT_MS);
  });
}

// Which elements are in a box drawn on the preview (fractions of the visible part).
export function askBox(box: Box): Promise<Selection | null> {
  return ask({ type: "mesora:select", box: box });
}

// Which element is at a point tapped on the preview (fractions of the visible part).
export function askPin(point: { x: number; y: number }): Promise<Selection | null> {
  return ask({ type: "mesora:pin", point: point });
}

// Where a box on the whole page sits in the visible part, to draw it (same maths as the bridge).
export function pageBoxToViewport(box: Box, view: View): Box {
  return {
    x: (box.x * view.pageWidth - view.scrollX) / view.viewWidth,
    y: (box.y * view.pageHeight - view.scrollY) / view.viewHeight,
    width: (box.width * view.pageWidth) / view.viewWidth,
    height: (box.height * view.pageHeight) / view.viewHeight,
  };
}
