// The live app with the marking layer on top. The app runs in a sandbox with no allow-same-origin,
// so it cannot read the workspace's cookies, storage or session; the bridge is the only way in.
import { useEffect, useRef, useState } from "react";
import { connectBridge, type View } from "../bridge";
import { previewUrl, useBuild } from "../stores/build";
import { MarkLayer } from "./MarkLayer";

export function Preview() {
  const versions = useBuild((s) => s.versions);
  const viewing = useBuild((s) => s.viewing);
  const url = previewUrl({ versions, viewing });
  const frame = useRef<HTMLIFrameElement>(null);
  const [view, setView] = useState<View | null>(null);
  const [loaded, setLoaded] = useState(0); // counts page loads, so the bridge reconnects to each new page

  // Talk to the bridge in each page the preview loads (a new version, or a link inside the app).
  useEffect(function talkToPreview() {
    if (loaded === 0 || frame.current === null) {
      return;
    }
    const stop = connectBridge(frame.current, setView);
    return stop;
  }, [loaded]);

  if (!url) {
    return null;
  }
  return (
    <div className="relative h-[62dvh] w-full lg:h-full">
      <iframe ref={frame} key={url} src={url} title={`Your app, version ${viewing}`}
        sandbox="allow-scripts allow-forms" onLoad={() => setLoaded((n) => n + 1)}
        className="h-full w-full rounded-lg border border-line bg-surface shadow-card" />
      <MarkLayer view={view} />
    </div>
  );
}
