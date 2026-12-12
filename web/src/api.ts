// Talking to the gateway: plain fetch calls and the SSE event stream.
import type { AppSpec, BuildEvent, BuildResult, ChangeRequest } from "@contracts";

// FastAPI puts the reason for an error in "detail". Turn any failed response into a readable Error.
async function errorFrom(response: Response): Promise<Error> {
  // Used when the gateway sent no reason, e.g. it is down and a proxy answered instead.
  let detail = "We couldn’t reach the builder. Check your connection and try again.";
  try {
    const body = await response.json();
    if (typeof body.detail === "string") {
      detail = body.detail;
    }
  } catch {
    // not JSON: keep the status message
  }
  return new Error(detail);
}

export async function postBuild(spec: AppSpec): Promise<BuildResult> {
  const response = await fetch("/api/v2/build", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(spec),
  });
  if (!response.ok) {
    throw await errorFrom(response);
  }
  return response.json();
}

export async function postChanges(change: ChangeRequest): Promise<BuildResult> {
  const response = await fetch("/api/v2/changes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
  });
  if (!response.ok) {
    throw await errorFrom(response);
  }
  return response.json();
}

// Ask the gateway to stop this session's build. A 409 (nothing running) is fine: it already stopped.
export async function postCancel(): Promise<void> {
  await fetch("/api/v2/build/cancel", { method: "POST" });
}

export async function getVersions(projectId: string): Promise<BuildResult[]> {
  const response = await fetch(`/api/v2/projects/${encodeURIComponent(projectId)}/versions`);
  if (!response.ok) {
    throw await errorFrom(response);
  }
  return response.json();
}

// Listen to the gateway's event stream and pass on build progress only.
// Returns a function that closes the stream.
export function listenForBuildEvents(onEvent: (event: BuildEvent) => void): () => void {
  const source = new EventSource("/api/events");

  function handleMessage(message: MessageEvent) {
    const event = JSON.parse(message.data);
    if (event.type === "status" && event.agent === "build") {
      onEvent(event.data as BuildEvent);
    }
  }

  source.addEventListener("message", handleMessage);
  return () => source.close();
}
