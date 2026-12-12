// The small typed fallback, for noisy places or when speaking isn't possible.
import type { FormEvent } from "react";
import { buildApp } from "../actions";
import { useBuild } from "../stores/build";
import { useRecording } from "../stores/recording";

export function TextFallback() {
  const text = useRecording((s) => s.text);
  const setText = useRecording((s) => s.setText);
  const building = useBuild((s) => s.building);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const request = useRecording.getState().submitText();
    if (request !== "") {
      buildApp(request);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <label htmlFor="request" className="text-sm text-muted">Or type it instead</label>
      <div className="flex gap-2">
        <input id="request" type="text" value={text} onChange={(e) => setText(e.target.value)}
          autoComplete="off" disabled={building}
          className="h-11 min-w-0 flex-1 rounded-sm border border-field bg-surface px-3 text-base disabled:opacity-60" />
        <button type="submit" disabled={building || text.trim() === ""}
          className="h-11 shrink-0 rounded-sm border border-field bg-surface px-4 font-bold transition-colors duration-150 hover:bg-bg active:bg-line disabled:text-muted disabled:opacity-60">
          Build it
        </button>
      </div>
    </form>
  );
}
