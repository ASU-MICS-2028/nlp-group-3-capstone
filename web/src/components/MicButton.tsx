// The big orange mic in the middle of the empty screen.
// Press: it listens, pulses, and its halo and bars follow your voice. Press again: "Got it", then the build.
import { useEffect, useRef, useState } from "react";
import { finishListening, startListening } from "../actions";
import { readLevels } from "../microphone";
import { formatDuration, useRecording, type Phase } from "../stores/recording";
import { BurstMarks, MicIcon, StopIcon } from "./Icons";

const BARS = 7;
// Which frequency band each bar shows, left to right: the lowest (loudest in speech) in the
// middle, so the bars rise from the centre like a voice.
const BAR_BANDS = [6, 4, 2, 0, 1, 3, 5];

function TickIcon() {
  return (
    <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="animate-pop">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

// Minutes and seconds since listening began, counting up. Also used for voice notes on marks.
export function Elapsed({ startedAt, className = "w-12 text-lg font-bold tabular-nums" }: { startedAt: number | null; className?: string }) {
  const [now, setNow] = useState(Date.now());

  useEffect(function tick() {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  if (startedAt === null) {
    return null;
  }
  return <span className={className}>{formatDuration(now - startedAt)}</span>;
}

function buttonLabel(phase: Phase): string {
  if (phase === "listening") {
    return "Stop and build my app";
  }
  if (phase === "heard") {
    return "Got it";
  }
  return "Start talking about your app";
}

export function MicButton() {
  const phase = useRecording((s) => s.phase);
  const startedAt = useRecording((s) => s.startedAt);
  const listening = phase === "listening";
  const halo = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);

  // While listening, read the microphone every frame and move the halo and bars with it.
  // This writes styles directly instead of going through React, so it stays smooth at 60 frames a second.
  useEffect(function followVoice() {
    if (!listening) {
      return;
    }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    function draw() {
      const levels = readLevels(BARS);
      let total = 0;
      for (let i = 0; i < BARS; i++) {
        const level = levels[BAR_BANDS[i]] ?? 0;
        total += level;
        const bar = bars.current[i];
        if (bar) {
          bar.style.transform = `scaleY(${0.15 + level * 0.85})`;
        }
      }
      // The halo swells with the overall loudness, unless the person prefers less motion.
      if (!calm && halo.current) {
        halo.current.style.transform = `scale(${1 + (total / BARS) * 0.2})`;
      }
      frame = window.requestAnimationFrame(draw);
    }

    frame = window.requestAnimationFrame(draw);
    const haloElement = halo.current;
    return () => {
      window.cancelAnimationFrame(frame);
      if (haloElement) {
        haloElement.style.transform = "";
      }
    };
  }, [listening]);

  function handlePress() {
    if (phase === "idle") {
      startListening();
      return;
    }
    if (phase === "listening") {
      finishListening();
    }
  }

  let icon = <MicIcon size={60} />;
  if (phase === "listening") {
    icon = <StopIcon size={48} />;
  }
  if (phase === "heard") {
    icon = <TickIcon />;
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex size-60 items-center justify-center rounded-full bg-brand-soft lg:size-72">
        <div ref={halo} className="relative flex size-48 items-center justify-center rounded-full bg-brand-softer/60 transition-transform duration-150 ease-out lg:size-56">
          {listening ? (
            <>
              {/* Two rings pulse out of the button, half a beat apart. */}
              <span className="absolute inset-0 m-auto size-36 animate-ripple rounded-full bg-brand lg:size-40" aria-hidden="true" />
              <span className="absolute inset-0 m-auto size-36 animate-ripple rounded-full bg-brand [animation-delay:0.9s] lg:size-40" aria-hidden="true" />
            </>
          ) : null}
          <button type="button" onClick={handlePress} disabled={phase === "heard"} aria-pressed={listening}
            aria-label={buttonLabel(phase)}
            className="relative flex size-36 items-center justify-center rounded-full bg-brand text-on-brand transition-[transform,background-color] duration-150 ease-(--ease) hover:bg-brand-hover active:scale-95 disabled:cursor-default disabled:hover:bg-brand lg:size-40">
            {icon}
          </button>
        </div>
        <BurstMarks className="absolute -top-1 right-0 size-14 lg:size-16" />
      </div>

      {/* Under the mic: live level bars and the time while listening. */}
      <div className="flex h-10 items-center gap-4" aria-hidden={!listening}>
        {listening ? (
          <>
            <div className="flex h-10 items-center gap-1">
              {BAR_BANDS.map((band, i) => (
                <span key={band} ref={(el) => { bars.current[i] = el; }}
                  className="h-10 w-1.5 origin-center scale-y-[0.15] rounded-full bg-brand" />
              ))}
            </div>
            <Elapsed startedAt={startedAt} />
          </>
        ) : null}
      </div>
    </div>
  );
}
