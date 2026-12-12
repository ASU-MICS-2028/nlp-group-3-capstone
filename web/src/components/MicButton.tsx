// The big orange mic in the middle of the empty screen: press to talk, press again to build.
import { buildApp } from "../actions";
import { useRecording } from "../stores/recording";
import { BurstMarks, MicIcon, StopIcon } from "./Icons";

export function MicButton() {
  const recording = useRecording((s) => s.recording);

  function handlePress() {
    const recorder = useRecording.getState();
    if (!recorder.recording) {
      recorder.startRecording();
      return;
    }
    const request = recorder.stopRecording();
    buildApp(request);
  }

  let label = "Start talking about your app";
  let colour = "bg-brand hover:bg-brand-hover";
  if (recording) {
    label = "Stop and build my app";
    colour = "bg-ink";
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Two soft rings behind the button, then the "sound" marks at the top right. */}
      <div className="relative flex size-60 items-center justify-center rounded-full bg-brand-soft lg:size-72">
        <div className="flex size-48 items-center justify-center rounded-full bg-brand-softer/60 lg:size-56">
          <button type="button" onClick={handlePress} aria-pressed={recording} aria-label={label}
            className={`flex size-36 items-center justify-center rounded-full text-on-brand transition-[transform,background-color] duration-150 ease-(--ease) active:scale-95 lg:size-40 ${colour}`}>
            {recording ? <StopIcon size={48} /> : <MicIcon size={60} />}
          </button>
        </div>
        <BurstMarks className="absolute -top-1 right-0 size-14 lg:size-16" />
      </div>
      <p className="h-6 text-base font-bold" aria-live="polite">
        {recording ? "Listening. Tap again when you’re done." : ""}
      </p>
    </div>
  );
}
