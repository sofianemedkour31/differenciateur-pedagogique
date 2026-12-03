// Aperçu à l'échelle d'une fiche A5 posée sur le « bureau ».
import { useEffect, useRef, useState } from 'react';

const MM = 96 / 25.4;
const LARGEUR = 148 * MM;
const HAUTEUR = 210 * MM;

export default function ApercuA5({ children, debordement = 0, echelleMax = 1 }) {
  const cadre = useRef(null);
  const [echelle, setEchelle] = useState(0.4);

  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const ajuster = () => setEchelle(Math.min(echelleMax, el.clientWidth / LARGEUR));
    ajuster();
    const observateur = new ResizeObserver(ajuster);
    observateur.observe(el);
    return () => observateur.disconnect();
  }, [echelleMax]);

  return (
    <div ref={cadre} className="w-full min-w-0">
      <div className="relative mx-auto" style={{ width: LARGEUR * echelle, height: (HAUTEUR + debordement + (debordement ? 24 : 0)) * echelle }}>
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: LARGEUR, transform: `scale(${echelle})` }}
        >
          <div className="shadow-[0_1px_2px_rgba(28,35,64,0.12),0_10px_28px_rgba(28,35,64,0.14)]">{children}</div>
          {debordement > 0 && (
            <div className="feuille__limite" aria-hidden>
              <span>Fin de la page A5</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
