// Talking to the gateway: plain fetch calls and the SSE event stream.
import type { AppSpec, BuildEvent, BuildResult, ChangeRequest, Transcript } from "@contracts";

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

// What the gateway heard in one recording, and where the recording can be played back.
export interface Heard {
  transcript: Transcript;
  audio_url: string;
}

// Send one recording to be written down.
export async function postVoice(recording: Blob): Promise<Heard> {
  const form = new FormData();
  form.append("audio", recording, "recording");
  const response = await fetch("/api/v2/voice", { method: "POST", body: form });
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

// ---------- developer view: the code of one version ----------

// One module of a generated Python API, as the gateway's code map describes it.
export interface MapNode {
  id: string;        // "app.routers.bookings"
  file: string;      // "app/routers/bookings.py"
  layer: string;
  doc: string;       // first line of the module's docstring
  routes: { method: string; path: string; line: number }[];
}

export interface CodeMap {
  nodes: MapNode[];
  edges: { from: string; to: string }[];
}

// The address of one version's developer endpoints, e.g. /api/v2/projects/fade-lab/v3
export function versionApi(projectId: string, version: number): string {
  return `/api/v2/projects/${encodeURIComponent(projectId)}/v${version}`;
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw await errorFrom(response);
  }
  return response.json();
}

export async function getFiles(projectId: string, version: number): Promise<string[]> {
  const body = await getJson<{ files: string[] }>(`${versionApi(projectId, version)}/files`);
  return body.files;
}

export async function getFile(projectId: string, version: number, path: string): Promise<string> {
  const query = new URLSearchParams({ path: path });
  const body = await getJson<{ content: string }>(`${versionApi(projectId, version)}/file?${query}`);
  return body.content;
}

export async function getMap(projectId: string, version: number): Promise<CodeMap> {
  return getJson<CodeMap>(`${versionApi(projectId, version)}/map`);
}
