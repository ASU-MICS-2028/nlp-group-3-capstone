// The live app. It runs in a sandbox with no allow-same-origin, so it cannot read the
// workspace's cookies, storage or session.
import { previewUrl, useBuild } from "../stores/build";

export function Preview() {
  const versions = useBuild((s) => s.versions);
  const viewing = useBuild((s) => s.viewing);
  const url = previewUrl({ versions, viewing });
  if (!url) {
    return null;
  }
  return (
    <iframe key={url} src={url} title={`Your app, version ${viewing}`}
      sandbox="allow-scripts allow-forms"
      className="h-[62dvh] w-full rounded-lg border border-line bg-surface shadow-card lg:h-full" />
  );
}
