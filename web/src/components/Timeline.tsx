// The status timeline, driven by the BuildEvents of the current build.
import { buildApp } from "../actions";
import { STAGES, stepState, useBuild, type Stage } from "../stores/build";
import { useRecording } from "../stores/recording";

const LABELS: Record<Stage, string> = {
  queued: "In the queue",
  understanding: "Reading your request",
  building: "Building the pages",
  checking: "Checking it works",
  deploying: "Putting it online",
  ready: "Ready to use",
  failed: "Something went wrong",
};

function StepIcon({ state }: { state: string }) {
  if (state === "done") {
    return (
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="text-success">
        <circle cx="10" cy="10" r="9" fill="currentColor" />
        <path d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="var(--surface)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (state === "failed") {
    return (
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="text-danger">
        <circle cx="10" cy="10" r="9" fill="currentColor" />
        <path d="M7 7l6 6M13 7l-6 6" stroke="var(--surface)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (state === "current") {
    return (
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="text-accent">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="10" cy="10" r="4" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="text-field">
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

// Screen readers hear the state as words, since the icons are hidden from them.
const SPOKEN: Record<string, string> = { done: "done", current: "in progress", failed: "failed", todo: "not started" };

export function Timeline() {
  const stage = useBuild((s) => s.stage);
  const error = useBuild((s) => s.error);
  const message = useBuild((s) => s.message);
  const building = useBuild((s) => s.building);

  function handleRetry() {
    buildApp(useRecording.getState().lastRequest);
  }

  return (
    <section aria-labelledby="progress-title" className="flex flex-col gap-3">
      <h2 id="progress-title" className="text-lg font-bold">Progress</h2>
      <ol className="flex flex-col gap-3">
        {STAGES.map((step) => {
          const state = stepState(step, { stage, error });
          const isNow = step === stage;
          return (
            <li key={step} className="flex items-start gap-3">
              <span className="mt-0.5"><StepIcon state={state} /></span>
              <span className="flex flex-col">
                <span className={state === "todo" ? "text-muted" : "font-bold"}>
                  {LABELS[step]}<span className="sr-only">, {SPOKEN[state]}</span>
                </span>
                {isNow && message && !error ? <span className="text-sm text-muted">{message}</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="sr-only" aria-live="polite">{building ? message : ""}</p>
      {error ? (
        <div role="alert" className="flex flex-col gap-3 rounded-md bg-danger-soft p-4">
          <p className="font-bold text-danger">The build stopped.</p>
          <p className="text-sm">{error}</p>
          <button type="button" onClick={handleRetry} disabled={building}
            className="h-11 self-start rounded-sm border border-field bg-surface px-4 font-bold transition-colors duration-150 hover:bg-bg active:bg-line">
            Try again
          </button>
        </div>
      ) : null}
    </section>
  );
}
