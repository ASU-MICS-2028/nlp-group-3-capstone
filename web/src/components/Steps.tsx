// The four build steps, each with its state, driven by the BuildEvents of the running job.
// Used on the building screen and over the preview while changes are applied.
import { STEPS, stepState, useBuild } from "../stores/build";
import { CheckCircleIcon, CurrentCircleIcon, FailedCircleIcon, TodoCircleIcon } from "./Icons";

function StepIcon({ state }: { state: string }) {
  if (state === "done") {
    return <CheckCircleIcon />;
  }
  if (state === "failed") {
    return <FailedCircleIcon />;
  }
  if (state === "current") {
    return <CurrentCircleIcon />;
  }
  return <TodoCircleIcon />;
}

// Screen readers hear each step's state as words, since the icons are hidden from them.
const SPOKEN: Record<string, string> = { done: "done", current: "in progress", failed: "failed", todo: "not started" };

export function Steps() {
  const stage = useBuild((s) => s.stage);
  const error = useBuild((s) => s.error);
  const message = useBuild((s) => s.message);

  return (
    <section aria-label="Progress">
      <ol className="flex flex-col">
        {STEPS.map((step, index) => {
          const state = stepState(index, { stage, error });
          const last = index === STEPS.length - 1;
          let text = "text-muted";
          if (state === "current" || state === "failed") {
            text = "font-bold";
          }
          if (state === "done") {
            text = "";
          }
          return (
            // Steps arrive one after another, and each tick pops in when its step finishes.
            <li key={step.label} className="flex animate-enter gap-4" style={{ animationDelay: `${120 + index * 80}ms` }}>
              {/* The icon, with a thin line down to the next step. */}
              <div className="flex flex-col items-center">
                <span key={state} className={state === "done" ? "animate-pop" : ""}>
                  <StepIcon state={state} />
                </span>
                {last ? null : <span className="my-1 w-0.5 flex-1 rounded-full bg-line" aria-hidden="true" />}
              </div>
              <p className={`pb-6 text-lg ${text}`}>
                {step.label}
                {state === "current" ? "…" : ""}
                <span className="sr-only">, {SPOKEN[state]}</span>
              </p>
            </li>
          );
        })}
      </ol>
      <p className="sr-only" aria-live="polite">{message}</p>
    </section>
  );
}
