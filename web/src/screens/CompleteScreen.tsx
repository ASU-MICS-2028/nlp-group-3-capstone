// Screen 3: the app is built. The live app fills the screen; its link and versions sit beside it.
import { useRef, useState } from "react";
import { newApp } from "../actions";
import { Header } from "../components/Header";
import { ChevronDownIcon, HistoryIcon, LinkIcon, MoreIcon } from "../components/Icons";
import { Preview } from "../components/Preview";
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

// The version pill in the header. Picking an older version is the rollback.
function VersionPill() {
  const versions = useBuild((s) => s.versions);
  const viewing = useBuild((s) => s.viewing);
  const view = useBuild((s) => s.view);

  return (
    <label className="relative flex items-center">
      <span className="sr-only">Version shown</span>
      <select value={viewing ?? ""} onChange={(e) => view(Number(e.target.value))}
        className="h-11 appearance-none rounded-sm border border-field bg-surface pr-9 pl-4 font-bold">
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
  const url = useShownUrl();

  function close() {
    menu.current?.removeAttribute("open");
  }

  function handleNewApp() {
    close();
    newApp();
  }

  return (
    <details ref={menu} className="relative">
      <summary aria-label="More options"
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
      </div>
    </details>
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
      <ul className="mt-2 flex flex-col gap-1">
        {versions.map((v) => {
          const shown = v.version === viewing;
          let name = `Version ${v.version}`;
          if (v.version === newest) {
            name = `Version ${v.version}, the latest`;
          }
          return (
            <li key={v.version}>
              <button type="button" onClick={() => view(v.version)} aria-current={shown ? "true" : undefined}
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

export function CompleteScreen() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Header>
        <VersionPill />
        <MoreMenu />
      </Header>
      <main className="flex flex-1 flex-col gap-4 px-4 pb-8 sm:px-8 lg:grid lg:min-h-0 lg:grid-cols-[1fr_24rem] lg:gap-8">
        <div className="animate-enter lg:min-h-0">
          <Preview />
        </div>
        <aside className="flex flex-col gap-4">
          <LinkRow />
          <EarlierVersions />
        </aside>
      </main>
    </div>
  );
}
