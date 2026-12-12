// The main action: press to start talking, press again to finish and build.
import { buildApp } from "../actions";
import { useBuild } from "../stores/build";
import { useRecording } from "../stores/recording";

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
    </svg>
  );
}

// The words next to the button, for each state.
function buttonLabel(recording: boolean, building: boolean): string {
  if (building) {
    return "Building your app…";
  }
  if (recording) {
    return "Listening. Press again when you're done";
  }
  return "Press and describe your app";
}

export function RecordButton() {
  const recording = useRecording((s) => s.recording);
  const building = useBuild((s) => s.building);

  function handlePress() {
    const recorder = useRecording.getState();
    if (!recorder.recording) {
      recorder.startRecording();
      return;
    }
    const request = recorder.stopRecording();
    buildApp(request);
  }

  let circle = "bg-accent text-on-accent group-hover:bg-accent-hover";
  if (recording) {
    circle = "bg-danger text-on-accent";
  }
  if (building) {
    circle = "bg-accent-soft text-muted";
  }

  return (
    <button type="button" onClick={handlePress} disabled={building} aria-pressed={recording}
      className="group flex w-full items-center gap-4 rounded-lg p-2 text-left focus-visible:outline-offset-4">
      <span className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-full transition-[transform,background-color] duration-150 ease-(--ease) group-active:scale-95 ${circle}`}>
        {recording ? <StopIcon /> : <MicIcon />}
      </span>
      <span className="text-lg font-bold" aria-live="polite">{buttonLabel(recording, building)}</span>
    </button>
  );
}
