// Pick which version the preview shows. Going back to an older one is the rollback.
import { previewUrl, useBuild } from "../stores/build";

export function VersionSwitcher() {
  const versions = useBuild((s) => s.versions);
  const viewing = useBuild((s) => s.viewing);
  const view = useBuild((s) => s.view);
  const url = previewUrl({ versions, viewing });

  if (versions.length === 0) {
    return null;
  }

  const newest = versions[0].version;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <label className="flex items-center gap-2">
        <span className="text-sm text-muted">Showing</span>
        <select value={viewing ?? newest} onChange={(e) => view(Number(e.target.value))}
          className="h-11 rounded-sm border border-field bg-surface px-3 text-base">
          {versions.map((v) => (
            <option key={v.version} value={v.version}>
              {v.version === newest ? `Version ${v.version} (latest)` : `Version ${v.version}`}
            </option>
          ))}
        </select>
      </label>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:text-muted">
          Open in a new tab
        </a>
      ) : null}
    </div>
  );
}
