// The top bar on every screen: the Mesora Blocks logo on the left, the screen's own actions on the right.
import type { ReactNode } from "react";

// The Mesora mark from the production workspace, kept exactly as the brand draws it.
function Logo() {
  return (
    <svg viewBox="100 100 824 824" width="44" height="44" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mesora-logo-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff7a3a" />
          <stop offset="1" stopColor="#e2550f" />
        </linearGradient>
      </defs>
      <rect x="100" y="100" width="824" height="824" rx="185" fill="url(#mesora-logo-fill)" />
      <g transform="translate(100 100) scale(17.17)" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 35V14l11 13 11-13v21" />
      </g>
    </svg>
  );
}

export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="flex h-20 items-center justify-between gap-4 px-4 sm:px-8">
      <div className="flex items-center gap-3">
        <Logo />
        <p className="flex flex-col text-lg leading-none font-bold">
          <span>Mesora</span>
          <span>Blocks</span>
        </p>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </header>
  );
}
