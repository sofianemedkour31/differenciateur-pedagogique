// Guide de l'enseignant imprimable : objectif, règle, répartition des élèves,
// lecture des erreurs et intention de chaque parcours.
import { PARCOURS, parcoursParId } from '@/lib/pedagogie';
import { SymboleParcours } from '../fiche/Pictogrammes';

export default function GuideEnseignant({ projet }) {
  const a = projet.analyse;
  const test = projet.fiches?.positionnement;
  const actifs = PARCOURS.filter((p) => projet.parcours[p.id]?.actif);
  return (
    <article className="feuille feuille--guide" aria-label="Guide de l’enseignant">
      <div className="feuille__contenu">
        <header className="feuille__entete">
          <span className="font-bold">Guide de l’enseignant</span>
          <span>
            {projet.niveau}
            {projet.notion ? `, ${projet.notion}` : ''}
          </span>
        </header>

        <section>
          <h2 className="guide__titre">Objectif de séance</h2>
          <p className="m-0">{projet.objectif}</p>
          {projet.perimetre && <p className="guide__note">Hors périmètre : {projet.perimetre}</p>}
        </section>

        {a && (
          <section className="feuille__rappel">
            <h2>Règle</h2>
            <p>{a.regle}</p>
            {a.exceptions.length > 0 && <p className="guide__note">Exceptions retenues : {a.exceptions.join(', ')}.</p>}
          </section>
        )}

        {test?.regle_decision && (
          <section>
            <h2 className="guide__titre">Répartir les élèves après le test</h2>
            <p className="m-0">{test.regle_decision}</p>
          </section>
        )}

        {a?.erreurs?.length > 0 && (
          <section>
            <h2 className="guide__titre">Lecture des erreurs</h2>
            <table className="guide__table">
              <thead>
                <tr>
                  <th>Erreur observée</th>
                  <th>Ce qu’elle révèle</th>
                  <th>Remédiation</th>
                </tr>
              </thead>
              <tbody>
                {a.erreurs.map((e, n) => (
                  <tr key={n}>
                    <td>
                      <b>{e.erreur}</b>
                      {e.exemple && <span className="block italic">{e.exemple}</span>}
                      <span className="guide__parcours">
                        <SymboleParcours forme={parcoursParId(e.parcours)?.symbole} />
                        {parcoursParId(e.parcours)?.nom}
                      </span>
                    </td>
                    <td>{e.revele}</td>
                    <td>{e.remediation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section>
          <h2 className="guide__titre">Les parcours</h2>
          <ul className="guide__liste">
            {actifs.map((p) => {
              const plan = a?.plans?.find((x) => x.parcours === p.id);
              return (
                <li key={p.id}>
                  <span className="guide__parcours">
                    <SymboleParcours forme={p.symbole} />
                    {p.nom} ({p.nomNeutre.toLowerCase()})
                  </span>{' '}
                  {plan?.intention ?? p.pourQui}
                  {projet.parcours[p.id].adapte && <span className="guide__note"> Version adaptée disponible.</span>}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </article>
  );
}
