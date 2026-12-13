// Screen 1: nothing built yet. One question, the mic, and a typed fallback.
// While the mic listens, the words change to guide what to say, and Cancel replaces the typing box.
import { cancelListening } from "../actions";
import { Header } from "../components/Header";
import { ShieldIcon } from "../components/Icons";
import { IdeaInput } from "../components/IdeaInput";
import { MicButton } from "../components/MicButton";
import { useRecording, type Phase } from "../stores/recording";

const WORDS: Record<Phase, { title: string; hint: string }> = {
  idle: {
    title: "What app do you want to build?",
    hint: "Just say it out loud. We’ll handle the rest.",
  },
  listening: {
    title: "Listening…",
    hint: "Say who it’s for and what people should be able to do. Tap the button when you’re done.",
  },
  heard: {
    title: "Got it",
    hint: "Writing down what you said…",
  },
};

function BelowTheWords({ phase }: { phase: Phase }) {
  const micError = useRecording((s) => s.micError);

  if (phase === "listening") {
    return (
      <button type="button" onClick={cancelListening}
        className="min-h-11 rounded-sm px-4 font-bold text-muted transition-colors duration-150 hover:bg-fill hover:text-ink">
        Cancel
      </button>
    );
  }
  if (phase === "heard") {
    return null;
  }
  return (
    <div className="flex w-full flex-col gap-3">
      {micError ? (
        <p role="alert" className="animate-enter rounded-md bg-danger-soft px-4 py-3 text-danger">{micError}</p>
      ) : null}
      <IdeaInput />
    </div>
  );
}

export function EmptyScreen() {
  const phase = useRecording((s) => s.phase);
  const words = WORDS[phase];

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col items-center px-4 pt-4 pb-8 sm:px-6 lg:justify-center lg:pt-0">
        <MicButton />
        {/* Keyed by phase, so the new words slide in each time the phase changes. */}
        <div key={phase} className="flex animate-enter flex-col items-center" aria-live="polite">
          <h1 className="text-center text-2xl font-bold lg:text-3xl">{words.title}</h1>
          <p className="mt-3 max-w-[30rem] text-center text-lg text-muted">{words.hint}</p>
        </div>
        <div className="mt-8 flex w-full justify-center">
          <BelowTheWords phase={phase} />
        </div>
      </main>
      <footer className="flex items-center justify-center gap-2 px-4 pb-6 text-sm text-muted">
        <ShieldIcon />
        <span>No coding. Just speak, build and use.</span>
      </footer>
    </div>
  );
}
