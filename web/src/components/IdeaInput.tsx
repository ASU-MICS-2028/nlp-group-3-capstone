// The typed fallback under the mic, for noisy places or when speaking isn't possible.
import type { FormEvent } from "react";
import { buildApp } from "../actions";
import { useRecording } from "../stores/recording";
import { ArrowUpIcon, KeyboardIcon } from "./Icons";

export function IdeaInput() {
  const text = useRecording((s) => s.text);
  const setText = useRecording((s) => s.setText);
  const empty = text.trim() === "";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const request = useRecording.getState().submitText();
    if (request !== "") {
      buildApp(request);
    }
  }

  return (
    <form onSubmit={handleSubmit}
      className="flex h-16 w-full items-center gap-3 rounded-md border border-field bg-fill pr-2 pl-4 focus-within:bg-surface focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
      <span className="text-muted"><KeyboardIcon /></span>
      <label htmlFor="idea" className="sr-only">Or type your idea</label>
      <input id="idea" type="text" value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Or type your idea…" autoComplete="off" enterKeyHint="go"
        className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted" />
      <button type="submit" disabled={empty} aria-label="Build this idea"
        className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-brand text-on-brand transition-colors duration-150 hover:bg-brand-hover active:scale-95 disabled:bg-fill disabled:text-field">
        <ArrowUpIcon />
      </button>
    </form>
  );
}
