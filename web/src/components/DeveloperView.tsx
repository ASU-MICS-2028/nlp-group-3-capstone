// "For developers" in the ⋮ menu: the code of the version being shown, read-only.
// Its checks, its files, its code map and a zip to download. Kept out of the main screens on purpose.
import { useEffect, useRef, useState } from "react";
import type { CheckResult, Checks } from "@contracts";
import { getFile, getFiles, getMap, versionApi, type CodeMap } from "../api";
import { useBuild } from "../stores/build";
import { useSession } from "../stores/session";
import { CheckCircleIcon, CloseIcon, FailedCircleIcon, TodoCircleIcon } from "./Icons";

const CHECK_NAMES: { key: keyof Checks; name: string }[] = [
  { key: "build", name: "Build" },
  { key: "tests", name: "Tests" },
  { key: "visual", name: "Pages render" },
  { key: "design", name: "Design rules" },
  { key: "match", name: "Matches your pictures" },
  { key: "safety", name: "Safety scan" },
];

function CheckIcon({ status }: { status: CheckResult["status"] }) {
  if (status === "passed") {
    return <CheckCircleIcon size={24} />;
  }
  if (status === "failed") {
    return <FailedCircleIcon />;
  }
  return <TodoCircleIcon />;
}

function CheckList({ checks }: { checks: Checks }) {
  return (
    <ul className="flex flex-col gap-3">
      {CHECK_NAMES.map((entry) => {
        const check = checks[entry.key];
        return (
          <li key={entry.key} className="flex items-start gap-3">
            <span className="shrink-0"><CheckIcon status={check.status} /></span>
            <div className="flex min-w-0 flex-col">
              <span className="font-bold">{entry.name} <span className="font-medium text-muted">({check.status})</span></span>
              <span className="text-sm text-muted">{check.summary}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function MapList({ map }: { map: CodeMap | null }) {
  if (map === null) {
    return <p className="text-sm text-muted">Loading…</p>;
  }
  if (map.nodes.length === 0) {
    return <p className="text-sm text-muted">This version has no Python API, so there is nothing to map.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {map.nodes.map((node) => {
        const uses: string[] = [];
        for (const edge of map.edges) {
          if (edge.from === node.id) {
            uses.push(edge.to);
          }
        }
        return (
          <li key={node.id} className="flex flex-col text-sm">
            <span className="font-mono font-bold">{node.file}</span>
            {node.doc ? <span className="text-muted">{node.doc}</span> : null}
            {node.routes.map((route) => (
              <span key={`${route.method} ${route.path}`} className="font-mono">{route.method} {route.path}</span>
            ))}
            {uses.length > 0 ? <span className="text-muted">Uses {uses.join(", ")}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function DeveloperView({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const projectId = useSession((s) => s.projectId);
  const viewing = useBuild((s) => s.viewing);
  const versions = useBuild((s) => s.versions);
  const [files, setFiles] = useState<string[]>([]);
  const [map, setMap] = useState<CodeMap | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  let result = null;
  for (const version of versions) {
    if (version.version === viewing) {
      result = version;
    }
  }

  // The browser's own modal: it traps focus, and Escape closes it.
  useEffect(function showOrHide() {
    const element = dialog.current;
    if (element === null) {
      return;
    }
    if (open && !element.open) {
      element.showModal();
    }
    if (!open && element.open) {
      element.close();
    }
  }, [open]);

  // Load the file list and the map each time the view opens, for the version on screen.
  useEffect(function loadVersion() {
    if (!open || projectId === null || viewing === null) {
      return;
    }
    let current = true;
    setProblem(null);
    setMap(null);

    async function load(project: string, version: number) {
      try {
        const names = await getFiles(project, version);
        const codeMap = await getMap(project, version);
        if (!current) {
          return;
        }
        setFiles(names);
        setMap(codeMap);
        let first: string | null = null;
        if (names.includes("index.html")) {
          first = "index.html";
        } else if (names.length > 0) {
          first = names[0];
        }
        setSelected(first);
      } catch (error) {
        if (current) {
          setProblem(error instanceof Error ? error.message : String(error));
        }
      }
    }

    load(projectId, viewing);
    return () => {
      current = false; // a newer version was opened: ignore this answer
    };
  }, [open, projectId, viewing]);

  // Show the picked file.
  useEffect(function loadFile() {
    if (!open || projectId === null || viewing === null || selected === null) {
      return;
    }
    let current = true;
    setContent("");

    async function load(project: string, version: number, path: string) {
      try {
        const text = await getFile(project, version, path);
        if (current) {
          setContent(text);
        }
      } catch (error) {
        if (current) {
          setProblem(error instanceof Error ? error.message : String(error));
        }
      }
    }

    load(projectId, viewing, selected);
    return () => {
      current = false;
    };
  }, [open, projectId, viewing, selected]);

  if (projectId === null || viewing === null) {
    return null;
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="developer-title"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-page p-0 text-ink backdrop:bg-ink/40">
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 sm:px-8">
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 id="developer-title" className="text-lg font-bold">For developers</h2>
            <p className="truncate text-sm text-muted">{projectId}, version {viewing}. Read-only.</p>
          </div>
          <a href={`${versionApi(projectId, viewing)}/export`} download aria-label="Download code"
            className="flex h-11 shrink-0 items-center rounded-sm bg-brand px-4 text-lg font-bold text-on-brand hover:bg-brand-hover">
            Download<span className="hidden sm:inline">&nbsp;code</span>
          </a>
          <button type="button" onClick={onClose} aria-label="Close" autoFocus
            className="flex size-11 shrink-0 items-center justify-center rounded-sm hover:bg-fill">
            <CloseIcon />
          </button>
        </header>

        {problem ? <p role="alert" className="mx-4 mt-4 rounded-md bg-danger-soft px-4 py-3 text-danger sm:mx-8">{problem}</p> : null}

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4 sm:px-8 lg:grid lg:grid-cols-[20rem_1fr] lg:overflow-hidden">
          <div className="flex flex-col gap-6 lg:overflow-y-auto">
            {result ? (
              <section className="flex flex-col gap-3">
                <h3 className="font-bold">Checks</h3>
                <CheckList checks={result.checks} />
              </section>
            ) : null}
            <section className="flex flex-col gap-2">
              <h3 className="font-bold">Files</h3>
              <ul className="flex flex-col">
                {files.map((name) => (
                  <li key={name}>
                    <button type="button" onClick={() => setSelected(name)} aria-current={name === selected}
                      className={`flex min-h-11 w-full items-center rounded-sm px-3 text-left font-mono text-sm hover:bg-fill ${name === selected ? "bg-brand-soft font-bold" : ""}`}>
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="font-bold">Code map</h3>
              <MapList map={map} />
            </section>
          </div>

          <section className="flex min-h-[60dvh] min-w-0 flex-col rounded-md border border-line bg-surface lg:min-h-0" aria-label="File contents">
            <p className="border-b border-line px-4 py-2 font-mono text-sm font-bold">{selected ?? "No file picked"}</p>
            <pre className="min-h-0 flex-1 overflow-auto p-4 font-mono text-sm leading-relaxed"><code>{content}</code></pre>
          </section>
        </div>
      </div>
    </dialog>
  );
}
