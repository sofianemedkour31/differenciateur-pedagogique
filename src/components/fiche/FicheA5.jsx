// Rendu d'une fiche au format A5 (148 × 210 mm), identique à l'écran et à l'impression.
import { useEffect, useRef } from 'react';
import { Cible, Picto, SymboleParcours } from './Pictogrammes';
import { infoDocument, parcoursParId } from '@/lib/pedagogie';

const MOTIF_TROU = /(…+|\.{3,}|_{3,})/;
const aUnTrou = (texte) => MOTIF_TROU.test(texte ?? '');
const aUnChoix = (texte) => /\S\s*\/\s*\S/.test(texte ?? '');

/** Affiche un énoncé en remplaçant « …… » par une ligne pointillée (ou par la réponse). */
function TexteAvecTrous({ texte, reponse }) {
  const morceaux = String(texte ?? '').split(MOTIF_TROU);
  const nbTrous = morceaux.filter((m) => MOTIF_TROU.test(m)).length;
  return morceaux.map((m, i) => {
    if (!MOTIF_TROU.test(m)) return <span key={i}>{m}</span>;
    if (reponse !== undefined && nbTrous === 1) {
      return (
        <span key={i} className="trou trou--rempli">
          {reponse}
        </span>
      );
    }
    return <span key={i} className="trou" />;
  });
}

/**
 * Lignes d'écriture pour un item sans zone à compléter (correction, justification…) :
 * deux lignes pour une justification, une seule si la fiche contient déjà une production écrite.
 */
function lignesReponse(item, fiche) {
  if (aUnTrou(item.enonce) || aUnChoix(item.enonce)) return 0;
  // Deux lignes pour justifier, si la page n'a ni production écrite ni passerelle.
  return ['justifier', 'corriger'].includes(item.tache) && !fiche.production && !fiche.plus_loin ? 2 : 1;
}

export default function FicheA5({ fiche, parcours, options = {}, corrige = false, onDebordement }) {
  const contenu = useRef(null);
  const p = infoDocument(parcours);
  const test = parcours === 'positionnement';
  const repere = options.repere === 'explicite' ? p.nom : p.nomNeutre;
  const coupsDePouce = options.coupsDePouce !== false;
  const passerelles = options.passerelles !== false;

  useEffect(() => {
    if (!onDebordement || !contenu.current) return;
    const el = contenu.current;
    const mesurer = () => {
      const exces = el.scrollHeight - el.clientHeight;
      onDebordement(exces > 2 ? exces : 0);
    };
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(el);
    Array.from(el.children).forEach((enfant) => observateur.observe(enfant));
    return () => observateur.disconnect();
  }, [fiche, options, corrige, onDebordement]);

  if (!fiche) return null;

  return (
    <article
      className={`feuille feuille--${parcours} ${p.adapte ? 'feuille--adapte' : ''} ${corrige ? 'feuille--corrige' : ''}`}
      aria-label={`Fiche ${p.nom}${corrige ? ', corrigé' : ''}`}
    >
      <div className="feuille__contenu" ref={contenu}>
        <header className="feuille__entete">
          {corrige ? (
            <span className="font-bold">Corrigé pour l’enseignant</span>
          ) : (
            <div className="feuille__identite">
              <span>Prénom&nbsp;:</span>
              <span className="pointilles" />
              <span>Date&nbsp;:</span>
              <span className="pointilles pointilles--court" />
            </div>
          )}
          <span className="feuille__repere">
            {p.symbole && <SymboleParcours forme={p.symbole} />}
            {corrige || test ? p.nom : repere}
          </span>
        </header>

        <h1 className="feuille__titre">{fiche.titre}</h1>
        {fiche.objectif && (
          <p className="feuille__objectif">
            <Cible />
            <span>{fiche.objectif}</span>
          </p>
        )}

        {fiche.rappel && (
          <section className="feuille__rappel">
            <h2>Je me rappelle</h2>
            <p>{fiche.rappel}</p>
          </section>
        )}

        {fiche.exemple && (
          <div className="feuille__exemple">
            <span className="feuille__etiquette">Exemple</span>
            <span>
              {aUnTrou(fiche.exemple.enonce) ? (
                <TexteAvecTrous texte={fiche.exemple.enonce} reponse={fiche.exemple.reponse} />
              ) : (
                <>
                  {fiche.exemple.enonce} <b>→ {fiche.exemple.reponse}</b>
                </>
              )}
            </span>
          </div>
        )}

        {fiche.consigne?.length > 0 && (
          <ol className="feuille__consigne">
            {fiche.consigne.map((etape, n) => (
              <li key={etape.uid ?? n}>
                <Picto action={etape.action} />
                {fiche.consigne.length > 1 && <span className="picto-num">{n + 1}.</span>}
                <span>{etape.texte}</span>
              </li>
            ))}
          </ol>
        )}

        <ol className="feuille__items">
          {fiche.items.map((item, n) => {
            const lignes = corrige ? 0 : lignesReponse(item, fiche);
            const remplir = corrige && aUnTrou(item.enonce) && (item.enonce.match(/…+|\.{3,}|_{3,}/g) || []).length === 1;
            return (
              <li key={item.uid ?? n}>
                <span className="num">{n + 1}.</span>
                <div>
                  <TexteAvecTrous texte={item.enonce} reponse={remplir ? item.reponse : undefined} />
                  {corrige && !remplir && <span className="feuille__reponse">→ {item.reponse}</span>}
                  {corrige && test && (
                    <span className="feuille__coup">
                      Repère le parcours {parcoursParId(item.parcours)?.nom ?? item.parcours}. {item.erreur_revelatrice}
                    </span>
                  )}
                  {!corrige && coupsDePouce && item.coup_de_pouce && (
                    <span className="feuille__coup">Coup de pouce : {item.coup_de_pouce}</span>
                  )}
                  {lignes > 0 && <div className="seyes" style={{ '--lignes': lignes }} />}
                </div>
              </li>
            );
          })}
        </ol>

        {fiche.production && (
          <section className="feuille__production">
            <p>
              <Picto action="ecrire" />
              <span>{fiche.production.consigne}</span>
            </p>
            {corrige ? (
              <p className="feuille__note">Production libre : vérifier les critères de réussite.</p>
            ) : (
              <div className="seyes" style={{ '--lignes': fiche.production.lignes || 3 }} />
            )}
          </section>
        )}

        {passerelles && (fiche.plus_loin || fiche.reprise) && (
          <div className="feuille__passerelles">
            {fiche.reprise && (
              <section className="feuille__reprise">
                <h2>Je reprends</h2>
                <p>{fiche.reprise.conseil}</p>
                {fiche.reprise.exemple_enonce && (
                  <p>
                    Exemple : <TexteAvecTrous texte={fiche.reprise.exemple_enonce} reponse={fiche.reprise.exemple_reponse} />
                    {!aUnTrou(fiche.reprise.exemple_enonce) && <b> → {fiche.reprise.exemple_reponse}</b>}
                  </p>
                )}
              </section>
            )}
            {fiche.plus_loin && (
              <section className="feuille__plus-loin">
                <h2>Je vais plus loin</h2>
                <p>
                  <TexteAvecTrous
                    texte={fiche.plus_loin.enonce}
                    reponse={corrige && aUnTrou(fiche.plus_loin.enonce) ? fiche.plus_loin.reponse : undefined}
                  />
                  {corrige && !aUnTrou(fiche.plus_loin.enonce) && <b> → {fiche.plus_loin.reponse}</b>}
                </p>
                {!corrige && !aUnTrou(fiche.plus_loin.enonce) && <div className="seyes" style={{ '--lignes': 1 }} />}
              </section>
            )}
          </div>
        )}

        {test && corrige && fiche.regle_decision && (
          <footer className="feuille__criteres">
            <h2>Répartir les élèves</h2>
            <p className="m-0">{fiche.regle_decision}</p>
          </footer>
        )}

        {fiche.criteres?.length > 0 && (
          <footer className="feuille__criteres">
            <h2>J’ai réussi si…</h2>
            <ul>
              {fiche.criteres.map((c, n) => (
                <li key={n}>
                  <span className="case" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </footer>
        )}
      </div>
    </article>
  );
}
