// Screen 3: the app is built. The live app fills the screen; its link and versions sit beside it.
import { useRef, useState } from "react";
import { applyChanges, cancelBuild, newApp } from "../actions";
import { Header } from "../components/Header";
import { ChevronDownIcon, HistoryIcon, LinkIcon, MoreIcon } from "../components/Icons";
import { ChangePanel } from "../components/ChangePanel";
import { DeveloperView } from "../components/DeveloperView";
import { Preview } from "../components/Preview";
import { Steps } from "../components/Steps";
import { useAnnotations } from "../stores/annotations";
import { previewUrl, useBuild } from "../stores/build";

// The full address of the version being shown, for copying and sharing.
function useShownUrl(): string | null {
  const versions = useBuild((s) => s.versions);
  const viewing = useBuild((s) => s.viewing);
  const url = previewUrl({ versions, viewing });
  if (!url) {
    return null;
  }
  return new URL(url, window.location.origin).href;
}

const LOCKED_HINT = "Apply or remove your marks before switching versions: they belong to this one.";

// Marks belong to the version they were drawn on, so switching is locked while any are pending,
// and while a build or change round runs.
function useVersionLocked(): boolean {
  const pending = useAnnotations((s) => s.marks.length > 0);
  const building = useBuild((s) => s.building);
  return pending || building;
}

// The version pill in the header. Picking an older version is the rollback.
function VersionPill() {
  const versions = useBuild((s) => s.versions);
  const viewing = useBuild((s) => s.viewing);
  const view = useBuild((s) => s.view);
  const locked = useVersionLocked();

  return (
    <label className="relative flex items-center" title={locked ? LOCKED_HINT : undefined}>
      <span className="sr-only">Version shown</span>
      <select value={viewing ?? ""} onChange={(e) => view(Number(e.target.value))} disabled={locked}
        className="h-11 appearance-none rounded-sm border border-field bg-surface pr-9 pl-4 font-bold disabled:opacity-60">
        {versions.map((v) => (
          <option key={v.version} value={v.version}>v{v.version}</option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3"><ChevronDownIcon /></span>
    </label>
  );
}

// The ⋮ menu: things people do now and then.
function MoreMenu() {
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const url = useShownUrl();
  const [developerOpen, setDeveloperOpen] = useState(false);

  function close() {
    menu.current?.removeAttribute("open");
  }

  function handleNewApp() {
    close();
    newApp();
  }

  function handleDeveloper() {
    close();
    setDeveloperOpen(true);
  }

  // Back to the ⋮ button, since the menu item that opened the view is hidden again.
  function handleDeveloperClose() {
    setDeveloperOpen(false);
    trigger.current?.focus();
  }

  return (
    <>
      <details ref={menu} className="relative">
        <summary ref={trigger} aria-label="More options"
          className="flex size-11 list-none items-center justify-center rounded-sm hover:bg-fill">
          <MoreIcon />
        </summary>
        <div className="absolute right-0 z-10 mt-2 flex w-56 flex-col rounded-md border border-line bg-surface p-2 shadow-card">
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer" onClick={close}
              className="flex min-h-11 items-center rounded-sm px-3 hover:bg-fill">
              Open in a new tab
            </a>
          ) : null}
          <button type="button" onClick={handleNewApp}
            className="flex min-h-11 items-center rounded-sm px-3 text-left hover:bg-fill">
            Start a new app
          </button>
          <button type="button" onClick={handleDeveloper}
            className="flex min-h-11 items-center rounded-sm px-3 text-left text-muted hover:bg-fill hover:text-ink">
            For developers
          </button>
        </div>
      </details>
      {/* Outside the menu: a closed <details> hides everything inside it. */}
      <DeveloperView open={developerOpen} onClose={handleDeveloperClose} />
    </>
  );
}

function LinkRow() {
  const url = useShownUrl();
  const [copied, setCopied] = useState("");

  async function handleCopy() {
    if (!url) {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied("Copied");
    } catch {
      setCopied("Couldn’t copy");
    }
    window.setTimeout(() => setCopied(""), 2000);
  }

  if (!url) {
    return null;
  }
  return (
    <div className="flex items-center gap-3 rounded-md border border-line bg-surface py-2 pr-2 pl-4">
      <span className="shrink-0 text-muted"><LinkIcon /></span>
      <p className="min-w-0 flex-1 truncate" title={url}>{url}</p>
      <button type="button" onClick={handleCopy}
        className="h-11 shrink-0 rounded-sm bg-fill px-4 font-bold transition-colors duration-150 hover:bg-line active:scale-[0.98]">
        <span aria-live="polite">{copied || "Copy link"}</span>
      </button>
    </div>
  );
}

function EarlierVersions() {
  const versions = useBuild((s) => s.versions);
  const viewing = useBuild((s) => s.viewing);
  const view = useBuild((s) => s.view);
  const locked = useVersionLocked();

  if (versions.length < 2) {
    return null;
  }
  const newest = versions[0].version;
  return (
    <details className="group">
      <summary className="mx-auto flex min-h-11 w-fit list-none items-center gap-2 rounded-sm px-3 hover:bg-fill">
        <HistoryIcon />
        <span>View earlier versions</span>
        <span className="transition-transform duration-150 group-open:rotate-180"><ChevronDownIcon /></span>
      </summary>
      {locked ? <p className="mt-2 text-center text-sm text-muted">{LOCKED_HINT}</p> : null}
      <ul className="mt-2 flex flex-col gap-1">
        {versions.map((v) => {
          const shown = v.version === viewing;
          let name = `Version ${v.version}`;
          if (v.version === newest) {
            name = `Version ${v.version}, the latest`;
          }
          return (
            <li key={v.version}>
              <button type="button" onClick={() => view(v.version)} aria-current={shown ? "true" : undefined} disabled={locked}
                className={`flex min-h-11 w-full items-center justify-between rounded-sm px-4 text-left hover:bg-fill ${shown ? "bg-brand-soft font-bold" : ""}`}>
                <span>{name}</span>
                {shown ? <span className="text-sm text-brand-ink">Showing</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

// While a change round runs: the steps over the app, with a way to stop.
function ChangeProgress() {
  const building = useBuild((s) => s.building);
  if (!building) {
    return null;
  }
  return (
    <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-page/90 p-4">
      <div className="flex w-full max-w-sm animate-enter flex-col gap-4 rounded-md bg-surface p-6 shadow-card">
        <h2 className="text-xl font-bold">Making your changes</h2>
        <Steps />
        <button type="button" onClick={() => cancelBuild()}
          className="h-11 self-start rounded-sm bg-fill px-5 font-bold transition-colors duration-150 hover:bg-line active:scale-[0.98]">
          Cancel
        </button>
      </div>
    </div>
  );
}

// After a round: what went wrong (the marks are still there to try again), or what was done.
function RoundOutcome() {
  const error = useBuild((s) => s.error);
  const stage = useBuild((s) => s.stage);
  const message = useBuild((s) => s.message);
  const building = useBuild((s) => s.building);
  const dismissError = useBuild((s) => s.dismissError);

  if (error) {
    return (
      <div role="alert" className="flex animate-enter flex-col gap-3 rounded-md bg-danger-soft p-4">
        <p className="font-bold text-danger">The changes didn’t go through</p>
        <p className="text-sm">{error}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => applyChanges()}
            className="h-11 rounded-sm bg-brand px-4 text-lg font-bold text-on-brand hover:bg-brand-hover">
            Try again
          </button>
          <button type="button" onClick={dismissError}
            className="h-11 rounded-sm border border-field bg-surface px-4 font-bold hover:bg-fill">
            Dismiss
          </button>
        </div>
      </div>
    );
  }
  if (!building && stage === "ready" && message) {
    return <p role="status" className="animate-enter text-center text-sm text-muted">{message}</p>;
  }
  return null;
}

export function CompleteScreen() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Header>
        <VersionPill />
        <MoreMenu />
      </Header>
      <main className="flex flex-1 flex-col gap-4 px-4 pb-8 sm:px-8 lg:grid lg:min-h-0 lg:grid-cols-[1fr_24rem] lg:gap-8">
        <div className="relative animate-enter lg:min-h-0">
          <Preview />
          <ChangeProgress />
        </div>
        <aside className="flex flex-col gap-4 lg:overflow-y-auto lg:pb-2">
          <LinkRow />
          <ChangePanel />
          <RoundOutcome />
          <EarlierVersions />
        </aside>
      </main>
    </div>
  );
}
