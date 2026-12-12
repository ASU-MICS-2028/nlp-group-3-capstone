// What happens when the person asks for an app. Joins the stores and the gateway.
import type { AppSpec } from "@contracts";
import exampleSpec from "@examples/AppSpec.json";
import { getVersions, postBuild } from "./api";
import { useBuild } from "./stores/build";
import { useSession } from "./stores/session";

// Slice 1: whatever was said or typed, build the example booking app.
// The voice dialogue that turns a request into a real AppSpec is WP2's job.
export async function buildApp(_request: string): Promise<void> {
  const build = useBuild.getState();
  if (build.building) {
    return;
  }
  build.start();
  try {
    // JSON imports lose the contract's "at least one item" lists, so TypeScript needs the cast.
    // The gateway validates the spec against the real contract anyway.
    const result = await postBuild(exampleSpec as unknown as AppSpec);
    useSession.getState().setProject(result.project_id);
    useBuild.getState().finish(result);
    // The server may hold versions this page hasn't seen (another tab, an earlier visit).
    await loadVersions();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    useBuild.getState().fail(message);
  }
}

// Load the versions of the project this browser last worked on, e.g. after a reload.
export async function loadVersions(): Promise<void> {
  const projectId = useSession.getState().projectId;
  if (!projectId) {
    return;
  }
  try {
    const versions = await getVersions(projectId);
    useBuild.getState().setVersions(versions);
  } catch {
    // The project is gone or the server can't be reached: keep whatever this page already shows.
  }
}
