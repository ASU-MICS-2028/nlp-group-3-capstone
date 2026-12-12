// The live preview in the centre. The generated app runs in a sandbox with no
// allow-same-origin, so it cannot read the workspace's cookies, storage or session.
import { previewUrl, useBuild } from "../stores/build";

export function Preview() {
  const versions = useBuild((s) => s.versions);
  const viewing = useBuild((s) => s.viewing);
  const building = useBuild((s) => s.building);
  const url = previewUrl({ versions, viewing });

  if (!url) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg bg-surface p-8 text-center">
        <p className="text-xl font-bold">{building ? "Building your app…" : "Your app will appear here"}</p>
        <p className="max-w-[40ch] text-muted">
          {building ? "It shows up here the moment it is ready." : "Once it is built you can try it right here, like a real visitor would."}
        </p>
      </div>
    );
  }

  return (
    <iframe key={url} src={url} title={`Your app, version ${viewing}`}
      sandbox="allow-scripts allow-forms"
      className="w-full flex-1 rounded-lg border border-line bg-surface" />
  );
}
