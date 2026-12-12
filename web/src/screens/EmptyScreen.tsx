// Screen 1: nothing built yet. One question, the mic, and a typed fallback.
import { Header } from "../components/Header";
import { ShieldIcon } from "../components/Icons";
import { IdeaInput } from "../components/IdeaInput";
import { MicButton } from "../components/MicButton";

export function EmptyScreen() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col items-center px-4 pt-4 pb-8 sm:px-6 lg:justify-center lg:pt-0">
        <MicButton />
        <h1 className="mt-2 text-center text-2xl font-bold lg:text-3xl">What app do you want to build?</h1>
        <p className="mt-3 text-center text-lg text-muted">Just say it out loud. We’ll handle the rest.</p>
        <div className="mt-8 w-full">
          <IdeaInput />
        </div>
      </main>
      <footer className="flex items-center justify-center gap-2 px-4 pb-6 text-sm text-muted">
        <ShieldIcon />
        <span>No coding. Just speak, build and use.</span>
      </footer>
    </div>
  );
}
