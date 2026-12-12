// Screen 2: the build is running (or just failed). What was asked, the steps, and a way out.
import { buildApp, cancelBuild, editRequest } from "../actions";
import { Header } from "../components/Header";
import { CheckCircleIcon, CurrentCircleIcon, FailedCircleIcon, PencilIcon, TodoCircleIcon } from "../components/Icons";
import { STEPS, stepState, useBuild } from "../stores/build";
import { useRecording } from "../stores/recording";

function YouSaid() {
  const lastRequest = useRecording((s) => s.lastRequest);
  const spoken = useRecording((s) => s.spoken);
  const building = useBuild((s) => s.building);

  let said = `“${lastRequest}”`;
  if (spoken) {
    said = lastRequest; // "A voice note": not a quote of the person's words
  }

  return (
    <section className="flex animate-enter items-start gap-3 rounded-md bg-brand-soft p-5">
      <span className="shrink-0"><CheckCircleIcon /></span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="font-bold">You said:</h2>
        <p className="text-lg">{said}</p>
      </div>
      {building ? (
        <button type="button" onClick={() => editRequest()}
          className="-m-2 flex min-h-11 shrink-0 items-center gap-1 rounded-sm px-2 font-bold text-brand-ink hover:underline">
          <PencilIcon />
          Edit
        </button>
      ) : null}
    </section>
  );
}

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

function Steps() {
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

function FailedCard() {
  const error = useBuild((s) => s.error);
  const hasVersions = useBuild((s) => s.versions.length > 0);
  const dismissError = useBuild((s) => s.dismissError);

  function handleRetry() {
    buildApp(useRecording.getState().lastRequest);
  }

  return (
    <div role="alert" className="flex animate-enter flex-col gap-4 rounded-md bg-danger-soft p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold text-danger">The build stopped</h2>
        <p>{error}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={handleRetry}
          className="h-12 rounded-sm bg-brand px-5 text-lg font-bold text-on-brand transition-colors duration-150 hover:bg-brand-hover active:scale-[0.98]">
          Try again
        </button>
        <button type="button" onClick={dismissError}
          className="h-12 rounded-sm border border-field bg-surface px-5 font-bold transition-colors duration-150 hover:bg-fill">
          {hasVersions ? "Back to my app" : "Start over"}
        </button>
      </div>
    </div>
  );
}

// A web page taking shape: what is being made, drawn flat in the brand colours.
function BuildIllustration() {
  return (
    <svg viewBox="0 0 360 240" className="w-full max-w-[22rem] lg:max-w-[30rem]" aria-hidden="true" focusable="false">
      <path d="M40 120c0-62 60-104 140-104s150 34 150 96-50 112-150 112S40 182 40 120z" fill="var(--brand-soft)" />
      <rect x="70" y="52" width="220" height="140" rx="10" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M70 62a10 10 0 0 1 10-10h200a10 10 0 0 1 10 10v12H70z" fill="var(--ink)" />
      <circle cx="84" cy="63" r="3" fill="var(--brand)" />
      <circle cx="95" cy="63" r="3" fill="var(--surface)" />
      <circle cx="106" cy="63" r="3" fill="var(--surface)" />
      <rect x="84" y="88" width="84" height="74" rx="6" fill="var(--fill)" />
      <path d="M90 154l22-28 16 18 10-10 24 20z" fill="var(--line)" />
      <circle cx="146" cy="104" r="7" fill="var(--line)" />
      <rect x="182" y="92" width="92" height="7" rx="3.5" fill="var(--line)" />
      <rect x="182" y="108" width="92" height="7" rx="3.5" fill="var(--line)" />
      <rect x="182" y="124" width="64" height="7" rx="3.5" fill="var(--line)" />
      <rect x="182" y="146" width="56" height="16" rx="8" fill="var(--brand)" />
      <g stroke="var(--brand)" strokeWidth="5" strokeLinecap="round">
        <path d="M306 34l-8 14M318 52l-14 6M318 70h-12" />
        <path d="M40 168l14 4M44 186l12-4M52 202l8-10" />
      </g>
    </svg>
  );
}

export function BuildingScreen() {
  const building = useBuild((s) => s.building);
  const error = useBuild((s) => s.error);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header>
        {building ? (
          <button type="button" onClick={() => cancelBuild()}
            className="h-11 rounded-sm bg-fill px-5 font-bold transition-colors duration-150 hover:bg-line active:scale-[0.98]">
            Cancel
          </button>
        ) : null}
      </Header>
      <main className="mx-auto grid w-full max-w-[34rem] flex-1 content-start gap-8 px-4 pt-2 pb-10 sm:px-6 lg:max-w-5xl lg:grid-cols-2 lg:content-center lg:gap-16 lg:pt-0">
        <div className="flex flex-col gap-8">
          <YouSaid />
          <Steps />
          {error ? <FailedCard /> : null}
        </div>
        <div className="flex animate-enter items-center justify-center [animation-delay:200ms]">
          <BuildIllustration />
        </div>
      </main>
    </div>
  );
}
