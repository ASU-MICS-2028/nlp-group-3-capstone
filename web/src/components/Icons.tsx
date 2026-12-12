// One icon family: 24px grid, 2px rounded strokes, drawn in the current text colour.
import type { ReactNode } from "react";

function Icon({ size = 24, children }: { size?: number; children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export function MicIcon({ size }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="9" y="2.5" width="6" height="11.5" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" />
    </Icon>
  );
}

export function StopIcon({ size }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function KeyboardIcon() {
  return (
    <Icon>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
      <path d="M6 9.5h.01M9.5 9.5h.01M13 9.5h.01M16.5 9.5h.01M6 12.5h.01M9.5 12.5h.01M13 12.5h.01M16.5 12.5h.01M8 15.5h8" />
    </Icon>
  );
}

export function ArrowUpIcon() {
  return (
    <Icon size={20}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </Icon>
  );
}

export function PencilIcon() {
  return (
    <Icon size={16}>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
    </Icon>
  );
}

export function LinkIcon() {
  return (
    <Icon size={20}>
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
    </Icon>
  );
}

export function ChevronDownIcon({ size = 18 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M6 9l6 6 6-6" />
    </Icon>
  );
}

export function HistoryIcon() {
  return (
    <Icon size={20}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5" />
      <path d="M3.5 4v4.5H8M12 7.5V12l3 2" />
    </Icon>
  );
}

export function MoreIcon() {
  return (
    <Icon>
      <circle cx="12" cy="5" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="12" cy="19" r="1.2" fill="currentColor" />
    </Icon>
  );
}

export function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6l8-3z" fill="var(--success)" />
      <path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="var(--surface)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Filled orange circle with a white tick: a finished step, or "You said".
export function CheckCircleIcon({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} aria-hidden="true" focusable="false">
      <circle cx="14" cy="14" r="13" fill="var(--brand)" />
      <path d="M8.5 14.5l3.5 3.5 7.5-8" fill="none" stroke="var(--on-brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FailedCircleIcon() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false">
      <circle cx="14" cy="14" r="13" fill="var(--danger)" />
      <path d="M10 10l8 8M18 10l-8 8" stroke="var(--surface)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// The step being worked on: an orange ring that turns. It stays still when reduced motion is on.
export function CurrentCircleIcon() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false" className="animate-spin [animation-duration:1.2s]">
      <circle cx="14" cy="14" r="11.5" fill="none" stroke="var(--brand-softer)" strokeWidth="3" />
      <path d="M14 2.5a11.5 11.5 0 0 1 11.5 11.5" fill="none" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function TodoCircleIcon() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false">
      <circle cx="14" cy="14" r="10" fill="var(--surface)" stroke="var(--field)" strokeWidth="2" />
    </svg>
  );
}

// Three short strokes: the "sound" coming off the mic, as in the brand illustration.
export function BurstMarks({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false" className={className}>
      <g stroke="var(--brand)" strokeWidth="4.5" strokeLinecap="round">
        <path d="M14 18L10 6" />
        <path d="M22 24L33 14" />
        <path d="M26 34h13" />
      </g>
    </svg>
  );
}

// ---------- marking tools (slice 2) ----------

export function BoxToolIcon() {
  return (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="2" strokeDasharray="3 3" />
    </Icon>
  );
}

export function CircleToolIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="8.5" />
    </Icon>
  );
}

export function PinIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="currentColor" />
      <circle cx="12" cy="10" r="2.6" fill="var(--surface)" />
    </svg>
  );
}

export function CommentIcon() {
  return (
    <Icon size={22}>
      <path d="M4 5.5h16v10H10l-4.5 3.5v-3.5H4z" />
    </Icon>
  );
}

export function PointerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
      <path d="M5 3l14 7.5-6 1.5-3 6z" fill="var(--brand)" stroke="var(--brand-ink)" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <Icon size={20}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  );
}

export function CheckIcon() {
  return (
    <Icon>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
  );
}
