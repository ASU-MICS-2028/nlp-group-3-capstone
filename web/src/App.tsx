// The workspace shows one of three screens: empty, building (or failed), and complete.
import { useEffect } from "react";
import { loadVersions } from "./actions";
import { listenForBuildEvents } from "./api";
import { BuildingScreen } from "./screens/BuildingScreen";
import { CompleteScreen } from "./screens/CompleteScreen";
import { EmptyScreen } from "./screens/EmptyScreen";
import { useBuild } from "./stores/build";

export function App() {
  const building = useBuild((s) => s.building);
  const error = useBuild((s) => s.error);
  const hasVersions = useBuild((s) => s.versions.length > 0);

  // On start: reopen the last project, and follow build progress for as long as the page is open.
  useEffect(function connect() {
    loadVersions();
    const stop = listenForBuildEvents((event) => useBuild.getState().receive(event));
    return stop;
  }, []);

  // Once an app exists, change rounds run (and fail) on the complete screen, over the app itself.
  if (hasVersions) {
    return <CompleteScreen />;
  }
  if (building || error) {
    return <BuildingScreen />;
  }
  return <EmptyScreen />;
}
