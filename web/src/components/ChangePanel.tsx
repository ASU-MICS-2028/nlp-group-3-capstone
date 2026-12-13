// "Mark what to change": pick a tool, mark the preview, say what to change, then apply it all at once.
import { applyChanges, cancelVoiceNote, finishVoiceNote, startVoiceNote } from "../actions";
import { describeMark, notReadyReason, useAnnotations, type Mark, type Tool } from "../stores/annotations";
import { useBuild } from "../stores/build";
import { BoxToolIcon, CheckIcon, CircleToolIcon, CloseIcon, CommentIcon, CurrentCircleIcon, MicIcon, PinIcon, PointerIcon, StopIcon } from "./Icons";
import { Elapsed } from "./MicButton";

const TOOLS: { tool: Tool; label: string; icon: () => React.JSX.Element }[] = [
  { tool: "box", label: "Draw a box", icon: BoxToolIcon },
  { tool: "circle", label: "Draw a circle", icon: CircleToolIcon },
  { tool: "pin", label: "Add a comment pin", icon: () => <PinIcon /> },
];

function ToolButtons() {
  const current = useAnnotations((s) => s.tool);
  const chooseTool = useAnnotations((s) => s.chooseTool);
  const building = useBuild((s) => s.building);

  return (
    <div className="flex gap-2" role="group" aria-label="Marking tools">
      {TOOLS.map((entry) => {
        const picked = entry.tool === current;
        const Icon = entry.icon;
        return (
          <button key={entry.tool} type="button" onClick={() => chooseTool(entry.tool)} disabled={building}
            aria-pressed={picked} aria-label={entry.label} title={entry.label}
            className={`flex size-12 items-center justify-center rounded-sm border transition-colors duration-150 active:scale-95 disabled:opacity-50 ${picked ? "border-brand bg-brand-soft text-brand-ink" : "border-field bg-surface hover:bg-fill"}`}>
            <Icon />
          </button>
        );
      })}
    </div>
  );
}

// One box for typing: the instruction of the selected mark, or a general change when no mark is selected.
function InstructionInput() {
  const marks = useAnnotations((s) => s.marks);
  const activeId = useAnnotations((s) => s.activeId);
  const general = useAnnotations((s) => s.general);
  const setInstruction = useAnnotations((s) => s.setInstruction);
  const setGeneral = useAnnotations((s) => s.setGeneral);
  const voice = useAnnotations((s) => s.voice);
  const voiceError = useAnnotations((s) => s.voiceError);
  const building = useBuild((s) => s.building);

  let number = 0;
  let active: Mark | null = null;
  for (let i = 0; i < marks.length; i++) {
    if (marks[i].id === activeId) {
      active = marks[i];
      number = i + 1;
    }
  }

  let label = "Tell us what to change";
  let value = general;
  let placeholder = "Tell us what to change…";
  if (active !== null) {
    label = `What should change at mark ${number}?`;
    value = active.instruction;
    placeholder = "For example: make this bigger and green";
  }

  if (voice === "writing") {
    placeholder = "Writing down what you said…";
  }

  function handleChange(text: string) {
    if (active !== null) {
      setInstruction(active.id, text);
      return;
    }
    setGeneral(text);
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="instruction" className={active === null ? "sr-only" : "text-sm font-bold"}>{label}</label>
      <div className="flex items-center gap-3">
        <span className="text-muted"><CommentIcon /></span>
        {voice === "listening" ? (
          <ListeningStrip />
        ) : (
          // Keyed by the mark, so picking another mark moves the cursor into a fresh box.
          <input id="instruction" key={activeId ?? "general"} type="text" value={value}
            disabled={building || voice === "writing"}
            onChange={(e) => handleChange(e.target.value)} placeholder={placeholder} autoComplete="off"
            autoFocus={active !== null}
            className="h-12 min-w-0 flex-1 rounded-sm border border-field bg-surface px-3 text-base placeholder:text-muted disabled:opacity-60" />
        )}
        <VoiceNoteButton />
      </div>
      {voiceError ? <p role="alert" className="rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger">{voiceError}</p> : null}
      {active !== null && active.audioUrl !== null && voice === "idle" ? (
        // The browser's own player: keyboard and screen-reader ready.
        <audio controls src={active.audioUrl} preload="none" className="h-11 w-full" aria-label={`Voice note for mark ${number}`} />
      ) : null}
    </div>
  );
}

// Shown in place of the instruction box while a voice note records.
function ListeningStrip() {
  const startedAt = useAnnotations((s) => s.voiceStartedAt);
  return (
    <div className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-sm bg-brand-soft px-3" aria-live="polite">
      <span className="font-bold">Listening…</span>
      <Elapsed startedAt={startedAt} className="tabular-nums text-muted" />
      <button type="button" onClick={cancelVoiceNote}
        className="-mr-2 ml-auto min-h-11 rounded-sm px-3 font-bold text-muted hover:bg-brand-softer hover:text-ink">
        Cancel
      </button>
    </div>
  );
}

// Press to say what to change instead of typing it; press again to stop.
function VoiceNoteButton() {
  const voice = useAnnotations((s) => s.voice);
  const building = useBuild((s) => s.building);

  if (voice === "listening") {
    return (
      <button type="button" onClick={() => finishVoiceNote()} aria-label="Stop and write it down"
        className="relative flex size-12 shrink-0 items-center justify-center rounded-sm bg-brand text-on-brand hover:bg-brand-hover active:scale-95">
        <span className="absolute inset-0 animate-ripple rounded-sm bg-brand" aria-hidden="true" />
        <span className="relative"><StopIcon size={20} /></span>
      </button>
    );
  }
  if (voice === "writing") {
    return (
      <span className="flex size-12 shrink-0 items-center justify-center" role="status" aria-label="Writing down what you said">
        <CurrentCircleIcon />
      </span>
    );
  }
  return (
    <button type="button" onClick={() => startVoiceNote()} disabled={building} aria-label="Say it instead" title="Say it instead"
      className="flex size-12 shrink-0 items-center justify-center rounded-sm border border-field bg-surface transition-colors duration-150 hover:bg-fill active:scale-95 disabled:opacity-50">
      <MicIcon size={22} />
    </button>
  );
}

function MarkList() {
  const marks = useAnnotations((s) => s.marks);
  const activeId = useAnnotations((s) => s.activeId);
  const select = useAnnotations((s) => s.select);
  const remove = useAnnotations((s) => s.remove);
  const building = useBuild((s) => s.building);

  if (marks.length === 0) {
    return null;
  }
  let number = 0;
  return (
    <ul className="flex flex-col gap-1" aria-label="Changes waiting to be applied">
      {marks.map((mark) => {
        number += 1;
        const active = mark.id === activeId;
        return (
          <li key={mark.id} className={`flex animate-enter items-center gap-2 rounded-sm ${active ? "bg-brand-soft" : ""}`}>
            <button type="button" onClick={() => select(mark.id)} disabled={building}
              className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-sm px-2 text-left hover:bg-fill">
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-on-brand ${active ? "bg-brand-ink" : "bg-ink"}`}>
                {number}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm text-muted">{describeMark(mark)}</span>
                {mark.instruction.trim() === "" ? (
                  <span className="font-bold text-brand-ink">Say what to change</span>
                ) : (
                  <span className="truncate">{mark.instruction}</span>
                )}
              </span>
            </button>
            <button type="button" onClick={() => remove(mark.id)} disabled={building} aria-label={`Remove mark ${number}`}
              className="flex size-11 shrink-0 items-center justify-center rounded-sm text-muted hover:bg-fill hover:text-ink">
              <CloseIcon />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ApplyButton() {
  const marks = useAnnotations((s) => s.marks);
  const general = useAnnotations((s) => s.general);
  const voice = useAnnotations((s) => s.voice);
  const building = useBuild((s) => s.building);
  const reason = notReadyReason({ marks, general, voice });

  let label = "Apply changes";
  if (building) {
    label = "Applying…";
  }
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => applyChanges()} disabled={reason !== null || building}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-md bg-brand text-lg font-bold text-on-brand transition-colors duration-150 hover:bg-brand-hover active:scale-[0.99] disabled:bg-fill disabled:text-muted">
        <CheckIcon />
        {label}
      </button>
      {reason !== null && !building ? <p className="text-center text-sm text-muted" aria-live="polite">{reason}</p> : null}
    </div>
  );
}

export function ChangePanel() {
  return (
    <section aria-labelledby="mark-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-md border border-line bg-surface p-4">
        <div className="flex items-center gap-3">
          <PointerIcon />
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 id="mark-title" className="font-bold">Mark what to change</h2>
            <p className="text-sm text-muted">Circle, box or add a comment</p>
          </div>
        </div>
        <ToolButtons />
        <MarkList />
        <InstructionInput />
      </div>
      <ApplyButton />
    </section>
  );
}
