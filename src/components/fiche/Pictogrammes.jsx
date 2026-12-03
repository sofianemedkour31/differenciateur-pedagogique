// Pictogrammes des consignes, dessinés en SVG pour une impression nette en noir.

const TRACES = {
  lire: (
    <>
      <path d="M3 5.5c2.6-1 5.6-1 9 1 3.4-2 6.4-2 9-1v13c-2.6-1-5.6-1-9 1-3.4-2-6.4-2-9-1z" />
      <path d="M12 6.5v13" />
    </>
  ),
  ecrire: (
    <>
      <path d="M4 20l1.2-4.2L16 5l3 3L8.2 18.8z" />
      <path d="M14 7l3 3" />
      <path d="M13 20h7" />
    </>
  ),
  completer: (
    <>
      <path d="M3 17h5" />
      <path d="M10 17h5" strokeDasharray="1.6 1.8" />
      <path d="M17 17h4" />
      <path d="M10.5 13l1.5-6 1.5 6" />
    </>
  ),
  entourer: (
    <>
      <ellipse cx="12" cy="12" rx="9.5" ry="6.5" />
      <circle cx="11" cy="12.5" r="2.4" />
      <path d="M13.4 10v5" />
    </>
  ),
  souligner: (
    <>
      <path d="M7.5 15l4.5-10 4.5 10" />
      <path d="M9.3 11h5.4" />
      <path d="M4 19.5h16" strokeWidth="2.4" />
    </>
  ),
  relier: (
    <>
      <circle cx="5" cy="7" r="2" />
      <circle cx="19" cy="17" r="2" />
      <path d="M6.8 8.3l10.4 7.4" />
    </>
  ),
  cocher: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8 12.5l3 3 5-6.5" />
    </>
  ),
  classer: (
    <>
      <rect x="3" y="5" width="7.5" height="14" rx="1" />
      <rect x="13.5" y="5" width="7.5" height="14" rx="1" />
      <path d="M5 9.5h3.5M5 13h3.5M15.5 9.5h3.5" />
    </>
  ),
  observer: (
    <>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  corriger: (
    <>
      <path d="M4 5l7 7M11 5l-7 7" />
      <path d="M13 15.5l3 3 5.5-7" />
    </>
  ),
  verifier: (
    <>
      <circle cx="10" cy="10" r="6.5" />
      <path d="M15 15l5.5 5.5" />
      <path d="M7.3 10.2l2 2 3.4-4" />
    </>
  ),
  expliquer: (
    <>
      <path d="M4 4.5h16v11H10l-4.5 4v-4H4z" />
      <path d="M8 8.5h8M8 11.5h5" />
    </>
  ),
  inventer: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />
    </>
  ),
};

export function Picto({ action, className, titre }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={titre ? 'img' : undefined}
      aria-label={titre}
      aria-hidden={titre ? undefined : true}
    >
      {TRACES[action] ?? TRACES.lire}
    </svg>
  );
}

export function Cible({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function SymboleParcours({ forme, className }) {
  return (
    <svg viewBox="0 0 12 12" className={className} aria-hidden>
      {forme === 'rond' && <circle cx="6" cy="6" r="5" fill="currentColor" />}
      {forme === 'triangle' && <path d="M6 1l5.2 9.5H.8z" fill="currentColor" />}
      {forme === 'carre' && <rect x="1.2" y="1.2" width="9.6" height="9.6" fill="currentColor" />}
    </svg>
  );
}
