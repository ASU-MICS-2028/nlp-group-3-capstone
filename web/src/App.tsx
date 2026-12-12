// The workspace: asking and progress on the left (on top on a phone), the live app in the centre.
import { useEffect } from "react";
import { loadVersions } from "./actions";
import { listenForBuildEvents } from "./api";
import { Preview } from "./components/Preview";
import { RecordButton } from "./components/RecordButton";
import { TextFallback } from "./components/TextFallback";
import { Timeline } from "./components/Timeline";
import { VersionSwitcher } from "./components/VersionSwitcher";
import { useBuild } from "./stores/build";
import { useRecording } from "./stores/recording";

function LastRequest() {
  const lastRequest = useRecording((s) => s.lastRequest);
  if (lastRequest === "") {
    return null;
  }
  return <p className="text-sm text-muted">You asked: “{lastRequest}”</p>;
}

export function App() {
  // On start: reopen the last project, and follow build progress for as long as the page is open.
  useEffect(function connect() {
    loadVersions();
    const stop = listenForBuildEvents((event) => useBuild.getState().receive(event));
    return stop;
  }, []);

  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:h-dvh lg:grid-cols-[24rem_1fr]">
      <aside className="flex flex-col gap-8 bg-surface px-4 py-6 sm:px-6 lg:overflow-y-auto">
        <p className="text-lg font-bold">Mesora</p>
        <section aria-labelledby="ask-title" className="flex flex-col gap-4">
          <h1 id="ask-title" className="text-xl font-bold">What should your app do?</h1>
          <p className="text-muted">Say who it is for and what people do with it. You will see it built here.</p>
          <RecordButton />
          <TextFallback />
          <LastRequest />
        </section>
        <Timeline />
      </aside>
      <main className="flex min-h-[85dvh] flex-col gap-3 p-4 sm:p-6 lg:min-h-0">
        <VersionSwitcher />
        <Preview />
      </main>
    </div>
  );
}
