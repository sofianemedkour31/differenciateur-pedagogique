// Composants d'interface réutilisables.
import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert } from 'lucide-react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function Bouton({ variante = 'secondaire', taille, icone: Icone, chargement, disabled, children, className = '', ...props }) {
  const classes = ['bouton', `bouton--${variante}`, taille === 'petit' && 'bouton--petit', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type="button" className={classes} {...props} disabled={Boolean(chargement || disabled)} aria-busy={chargement || undefined}>
      {chargement ? <LoaderCircle className="tourne" aria-hidden /> : Icone ? <Icone aria-hidden /> : null}
      {children}
    </button>
  );
}

export function BoutonIcone({ icone: Icone, libelle, className = '', ...props }) {
  return (
    <button type="button" className={`bouton bouton--icone ${className}`} aria-label={libelle} title={libelle} {...props}>
      <Icone aria-hidden className="h-4 w-4" />
    </button>
  );
}

export function Champ({ label, aide, children, id: idFourni, className = '' }) {
  const idAuto = useId();
  const id = idFourni ?? idAuto;
  return (
    <div className={className}>
      {label && (
        <label className="champ__label" htmlFor={id}>
          {label}
        </label>
      )}
      {typeof children === 'function' ? children(id) : children}
      {aide && <p className="champ__aide">{aide}</p>}
    </div>
  );
}

/** Zone de texte qui s'agrandit avec son contenu. */
export function ZoneAuto({ value, onChange, className = 'saisie-fiche', minLignes = 1, ...props }) {
  const ref = useRef(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={minLignes}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className={className}
      {...props}
    />
  );
}

export function Segment({ nom, valeur, options, onChange, libelle }) {
  return (
    <div className="segment" role="radiogroup" aria-label={libelle}>
      {options.map((o) => (
        <label key={o.valeur} title={o.titre}>
          <input
            type="radio"
            name={nom}
            value={o.valeur}
            checked={valeur === o.valeur}
            onChange={() => onChange(o.valeur)}
          />
          <span>{o.libelle}</span>
        </label>
      ))}
    </div>
  );
}

const ICONES_ALERTE = { info: Info, attention: TriangleAlert, erreur: CircleX, ok: CircleCheck };

export function Alerte({ type = 'info', children, className = '' }) {
  const Icone = ICONES_ALERTE[type];
  return (
    <div className={`alerte alerte--${type} ${className}`} role={type === 'erreur' ? 'alert' : undefined}>
      <Icone aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Fenêtre modale simple : Échap ferme, le focus va au premier champ. */
export function Dialogue({ titre, onFermer, children, pied, largeur = 'max-w-lg' }) {
  const ref = useRef(null);
  useEffect(() => {
    const precedent = document.activeElement;
    ref.current?.querySelector('input, select, textarea, button')?.focus();
    const touche = (e) => e.key === 'Escape' && onFermer();
    document.addEventListener('keydown', touche);
    return () => {
      document.removeEventListener('keydown', touche);
      precedent?.focus?.();
    };
  }, [onFermer]);
  return (
    <div className="voile pas-imprime" onMouseDown={(e) => e.target === e.currentTarget && onFermer()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        className={`panneau w-full ${largeur} max-h-[90vh] overflow-auto shadow-xl`}
      >
        <div className="border-b border-filet px-5 py-4">
          <h2 className="text-lg font-bold">{titre}</h2>
        </div>
        <div className="px-5 py-4">{children}</div>
        {pied && <div className="flex flex-wrap justify-end gap-2 border-t border-filet px-5 py-3">{pied}</div>}
      </div>
    </div>
  );
}
