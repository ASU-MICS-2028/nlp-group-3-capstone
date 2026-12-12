// The drawing layer over the preview: shows every pending mark where it sits on the page, and,
// while a tool is picked, lets the person drag a box or circle, or tap to drop a comment pin.
import { useRef, useState, type PointerEvent } from "react";
import type { Box } from "@contracts";
import { askBox, askPin, pageBoxToViewport, type Selection, type View } from "../bridge";
import { useAnnotations, type Mark, type Tool } from "../stores/annotations";
import { PinIcon } from "./Icons";

// A drag shorter than this (as a share of the preview) is treated as a slip, not a mark.
const MIN_DRAG = 0.02;

const HINTS: Record<Tool, string> = {
  box: "Drag a box around the part to change",
  circle: "Drag to circle the part to change",
  pin: "Tap where your comment goes",
};

// The position of a pointer as fractions (0 to 1) of the layer.
function fractionOf(event: PointerEvent<HTMLDivElement>): { x: number; y: number } {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  return { x: Math.min(Math.max(x, 0), 1), y: Math.min(Math.max(y, 0), 1) };
}

// A box from two corners, whichever way the drag went.
function boxBetween(a: { x: number; y: number }, b: { x: number; y: number }): Box {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}

function percent(box: Box) {
  return {
    left: `${box.x * 100}%`,
    top: `${box.y * 100}%`,
    width: `${box.width * 100}%`,
    height: `${box.height * 100}%`,
  };
}

// Where a mark sits on screen now. Without word from the preview yet, the page box is used as is.
function onScreen(mark: Mark, view: View | null): Box {
  if (view === null) {
    return mark.box;
  }
  return pageBoxToViewport(mark.box, view);
}

function MarkShape({ mark, view, number }: { mark: Mark; view: View | null; number: number }) {
  const activeId = useAnnotations((s) => s.activeId);
  const select = useAnnotations((s) => s.select);
  const box = onScreen(mark, view);
  const active = mark.id === activeId;

  // The number badge links the mark on the preview to its line in the list.
  // Its ::before ring grows the tap area to 44px without growing the badge.
  const badge = (
    <button type="button" onClick={() => select(mark.id)} aria-label={`Mark ${number}`}
      className={`pointer-events-auto relative flex size-7 items-center before:absolute before:-inset-2 before:content-[""] justify-center rounded-full text-sm font-bold text-on-brand ${active ? "bg-brand-ink" : "bg-ink"}`}>
      {number}
    </button>
  );

  if (mark.kind === "pin") {
    const centre = { left: `${(box.x + box.width / 2) * 100}%`, top: `${(box.y + box.height / 2) * 100}%` };
    return (
      // The pin's tip sits on the point. The badge goes beside it, so a pin near the top edge keeps its number.
      <div className="absolute animate-pop -translate-x-1/2 -translate-y-full text-brand" style={centre}>
        <PinIcon size={30} />
        <div className="absolute top-0 left-full ml-1">{badge}</div>
      </div>
    );
  }

  let shape = "rounded-sm";
  if (mark.kind === "circle") {
    shape = "rounded-[50%]";
  }
  return (
    <div className={`absolute animate-pop border-3 border-brand ${shape} ${active ? "bg-brand/10" : ""}`} style={percent(box)}>
      <div className="absolute -top-3.5 -left-3.5">{badge}</div>
    </div>
  );
}

export function MarkLayer({ view }: { view: View | null }) {
  const tool = useAnnotations((s) => s.tool);
  const marks = useAnnotations((s) => s.marks);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<Box | null>(null);
  const busy = useRef(false);

  // Turn what the bridge found into a mark. If the preview didn't answer, keep the drawn box
  // (correct as long as the page wasn't scrolled) with no element ids.
  function addMark(kind: Tool, selection: Selection | null, drawn: Box) {
    let page = "main";
    let elementIds: string[] = [];
    let box = drawn;
    if (selection !== null) {
      elementIds = selection.elementIds;
      box = selection.box;
      if (selection.page !== "") {
        page = selection.page;
      }
    }
    const store = useAnnotations.getState();
    store.addMark({ kind: kind, page: page, elementIds: elementIds, box: box });
    // Put the tool down so the app can be used again; the instruction box is next.
    store.chooseTool(null);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (tool === null || busy.current) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = fractionOf(event);
    setStart(point);
    setDraft({ x: point.x, y: point.y, width: 0, height: 0 });
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (start === null || tool === "pin") {
      return;
    }
    setDraft(boxBetween(start, fractionOf(event)));
  }

  async function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (start === null || tool === null) {
      return;
    }
    const end = fractionOf(event);
    const drawn = boxBetween(start, end);
    setStart(null);
    setDraft(null);
    busy.current = true;
    if (tool === "pin") {
      const selection = await askPin(end);
      addMark("pin", selection, { x: end.x, y: end.y, width: 0.0001, height: 0.0001 });
    } else if (drawn.width >= MIN_DRAG && drawn.height >= MIN_DRAG) {
      const selection = await askBox(drawn);
      addMark(tool, selection, drawn);
    }
    busy.current = false;
  }

  const drawing = tool !== null;
  let numbering = 0;
  return (
    <div onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}
      className={`absolute inset-0 overflow-hidden rounded-lg ${drawing ? "cursor-crosshair touch-none bg-ink/5" : "pointer-events-none"}`}>
      {marks.map((mark) => {
        numbering += 1;
        return <MarkShape key={mark.id} mark={mark} view={view} number={numbering} />;
      })}
      {draft !== null && tool !== "pin" ? (
        <div className={`absolute border-3 border-dashed border-brand ${tool === "circle" ? "rounded-[50%]" : "rounded-sm"}`}
          style={percent(draft)} />
      ) : null}
      {drawing ? (
        <p className="absolute top-3 left-1/2 -translate-x-1/2 animate-enter rounded-full bg-ink px-4 py-2 text-sm font-bold whitespace-nowrap text-surface">
          {HINTS[tool]}
        </p>
      ) : null}
    </div>
  );
}
