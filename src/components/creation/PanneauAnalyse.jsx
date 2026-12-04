// Onglet « Analyse et démarche » : ce qu'Albert a compris de l'exercice, ce que la critique
// a relevé, et ce qui a été corrigé. L'analyse est modifiable avant une nouvelle rédaction.
import { CircleCheck, CircleDashed, CircleMinus, PenLine, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { Bouton, BoutonIcone, ZoneAuto } from '../ui';
import { SymboleParcours } from '../fiche/Pictogrammes';
import { ETAPES } from '@/lib/demarche';
import { PARCOURS } from '@/lib/pedagogie';

const GRAVITE = { bloquant: 'pastille--erreur', important: 'pastille--attention', mineur: '' };
const CATEGORIE = {
  alignement: 'Alignement sur l’objectif',
  reponse: 'Réponse',
  perimetre: 'Hors périmètre',
  variables: 'Variables didactiques',
  progression: 'Progression',
  consigne: 'Consigne',
  passerelle: 'Passerelle',
  langue: 'Langue',
  longueur: 'Longueur',
};
const CAS = { regulier: 'Règle', exception: 'Exception', piege: 'Piège' };
const FREQUENCE = { frequent: 'Fréquent', rare: 'Rare' };

const secondes = (ms) => (ms ? ` en ${Math.max(1, Math.round(ms / 1000))} s` : '');

function Bloc({ titre, aide, children, action }) {
  return (
    <section className="panneau min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-filet px-5 py-3">
        <div>
          <h2 className="text-[1.05rem] font-bold">{titre}</h2>
          {aide && <p className="text-[0.86rem] text-gris">{aide}</p>}
        </div>
        {action}
      </div>
      <div className="min-w-0 px-5 py-4">{children}</div>
    </section>
  );
}

function Liste({ libelle, valeurs, max, onChange }) {
  return (
    <label className="block">
      <span className="champ__label">{libelle}</span>
      <ZoneAuto
        className="saisie"
        minLignes={2}
        value={valeurs.join('\n')}
        onChange={(v) => onChange(v.split('\n').slice(0, max))}
      />
      <span className="champ__aide">Une ligne par élément, {max} au maximum.</span>
    </label>
  );
}

function Demarche({ journal }) {
  return (
    <ol className="grid min-w-0 grid-cols-1 gap-3">
      {ETAPES.map((etape, n) => {
        const e = journal?.find((x) => x.etape === etape.id);
        const Icone = !e ? CircleDashed : e.statut === 'ok' ? CircleCheck : e.statut === 'erreur' ? TriangleAlert : CircleMinus;
        const couleur = !e ? 'text-gris-clair' : e.statut === 'ok' ? 'text-ok' : e.statut === 'erreur' ? 'text-attention' : 'text-gris';
        return (
          <li key={etape.id} className="grid grid-cols-[1.5rem_1fr] gap-2">
            <Icone className={`mt-0.5 h-5 w-5 ${couleur}`} aria-hidden />
            <div>
              <p className="font-semibold">
                {n + 1}. {etape.nom}
                {e?.duree ? <span className="font-normal text-gris">{secondes(e.duree)}</span> : null}
              </p>
              <p className="text-[0.88rem] text-gris">{e?.detail || etape.aide}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function PanneauAnalyse({ projet, majProjet, enCours, onRediger, onCritiquer, onCorriger }) {
  const a = projet.analyse;
  const c = projet.critique;
  const maj = (champ, valeur) => majProjet((p) => ({ ...p, analyse: { ...p.analyse, [champ]: valeur } }));
  const majCorpus = (n, champ, valeur) => maj('corpus', a.corpus.map((x, i) => (i === n ? { ...x, [champ]: valeur } : x)));
  const majPlan = (id, champ, valeur) => maj('plans', a.plans.map((p) => (p.parcours === id ? { ...p, [champ]: valeur } : p)));
  const majErreur = (n, champ, valeur) => maj('erreurs', a.erreurs.map((x, i) => (i === n ? { ...x, [champ]: valeur } : x)));
  const actifs = PARCOURS.filter((p) => projet.parcours[p.id]?.actif);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <Bloc titre="Démarche suivie" aide="Chaque étape relit le travail de la précédente avant que les fiches ne vous soient proposées."
        action={<div className="flex flex-wrap gap-2">
          {projet.journal?.some((e) => e.etape === 'correction' && ['erreur', 'en_cours'].includes(e.statut)) && <Bouton taille="petit" chargement={enCours} onClick={onCorriger}>Reprendre les corrections interrompues</Bouton>}
          <Bouton taille="petit" chargement={enCours} onClick={onCritiquer}>Relancer la critique et la correction</Bouton>
        </div>}>
        <Demarche journal={projet.journal} />
      </Bloc>

      {c && (
        <Bloc titre="Critique croisée" aide="Un second modèle, qui n’a pas rédigé les fiches, a refait chaque item : règle de l’objectif mobilisée, réussite impossible sans elle, périmètre respecté, réponse juste.">
          <p>{c.synthese}</p>
          <p className="mt-2 text-[0.9rem]">
            <span className={`pastille ${c.parcours.length === 1 ? '' : c.verification_progression === false ? 'pastille--attention' : c.progression.coherente ? 'pastille--ok' : 'pastille--attention'}`}>
              {c.parcours.length === 1 ? 'Comparaison non applicable' : c.verification_progression === false ? 'Progression non vérifiée' : c.progression.coherente ? 'Progression cohérente' : 'Progression à revoir'}
            </span>{' '}
            <span className="text-gris">{c.progression.commentaire}</span>
          </p>
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-4">
            {c.parcours.map((examen) => {
              const p = PARCOURS.find((x) => x.id === examen.parcours);
              const revise = c.revises?.includes(examen.parcours);
              const remplaces = c.remplaces?.[examen.parcours] ?? [];
              const nonCorriges = (examen.aRemplacer ?? []).filter((x) => !revise && !remplaces.includes(x.numero));
              const statut =
                examen.statut === 'erreur' ? { texte: 'Non vérifié', classe: 'pastille--attention' }
                  : examen.verdict === 'conforme'
                  ? { texte: 'Conforme', classe: 'pastille--ok' }
                  : revise
                    ? { texte: 'Révisée automatiquement', classe: 'pastille--ok' }
                    : nonCorriges.length === 0 && remplaces.length
                      ? { texte: `${remplaces.length} item${remplaces.length > 1 ? 's' : ''} remplacé${remplaces.length > 1 ? 's' : ''}`, classe: 'pastille--ok' }
                      : { texte: 'À revoir', classe: 'pastille--attention' };
              const alignes = examen.items.filter((i) => i.reponse_juste && i.mobilise_regle && !i.reussite_sans_regle && !i.hors_perimetre).length;
              return (
                <div key={examen.parcours} className="rounded border border-filet-clair">
                  <div className="flex flex-wrap items-center gap-2 border-b border-filet-clair bg-[#f8f9fb] px-3 py-2">
                    <SymboleParcours forme={p.symbole} className="h-3 w-3" />
                    <span className="font-bold">{p.nom}</span>
                    <span className={`pastille ${statut.classe}`}>{statut.texte}</span>
                    <span className="text-[0.84rem] text-gris">
                      {examen.items.length} items contrôlés, {alignes} alignés sur l’objectif
                    </span>
                  </div>
                  {examen.erreur && <p className="px-3 py-2 text-[0.9rem] text-attention">Examen non abouti : {examen.erreur}</p>}
                  {examen.synthese && <p className="px-3 py-2 text-[0.9rem] text-gris">{examen.synthese}</p>}
                  {(examen.aRemplacer ?? []).length > 0 && (
                    <ul className="divide-y divide-filet-clair border-b border-filet-clair">
                      {examen.aRemplacer.map((x) => (
                        <li key={x.numero} className="grid min-w-0 grid-cols-1 gap-1 px-3 py-2 text-[0.92rem]">
                          <div className="flex flex-wrap items-center gap-2 text-[0.84rem]">
                            <span className="pastille pastille--erreur">item {x.numero}</span>
                            <span className="font-semibold">Alignement sur l’objectif</span>
                            <span className={remplaces.includes(x.numero) || revise ? 'text-ok' : 'text-attention'}>
                              {remplaces.includes(x.numero) || revise ? 'remplacé automatiquement' : 'non remplacé, à vérifier'}
                            </span>
                          </div>
                          <p>{x.raison}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                  {examen.statut === 'erreur' && !examen.problemes.length ? null : examen.problemes.length === 0 ? (
                    <p className="px-3 py-2 text-[0.9rem] text-gris">Aucun problème relevé.</p>
                  ) : (
                    <ul className="divide-y divide-filet-clair">
                      {examen.problemes.map((x, n) => (
                        <li key={n} className="grid min-w-0 grid-cols-1 gap-1 px-3 py-2 text-[0.92rem]">
                          <div className="flex flex-wrap items-center gap-2 text-[0.84rem]">
                            <span className={`pastille ${GRAVITE[x.gravite]}`}>{x.gravite}</span>
                            <span className="font-semibold">{CATEGORIE[x.categorie] ?? x.categorie}</span>
                            {x.localisation && <span className="text-gris">{x.localisation}</span>}
                          </div>
                          <p>{x.constat}</p>
                          {x.correction && <p className="text-gris">Correction proposée : {x.correction}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                  {c.comptesRendus?.[examen.parcours] && (
                    <details className="border-t border-filet-clair px-3 py-2 text-[0.9rem]">
                      <summary className="cursor-pointer font-semibold text-bleu">Compte rendu de la correction</summary>
                      <p className="mt-2 whitespace-pre-line text-gris">{c.comptesRendus[examen.parcours]}</p>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        </Bloc>
      )}

      {!a ? (
        <Bloc titre="Analyse didactique">
          <p className="text-gris">L’analyse apparaîtra ici après la première génération en démarche approfondie ou rapide.</p>
        </Bloc>
      ) : (
        <Bloc
          titre="Analyse didactique"
          aide="Référence commune à tous les documents. Corrigez-la si besoin, puis faites rédiger à nouveau les documents à partir de votre version."
          action={
            <Bouton variante="principal" taille="petit" icone={PenLine} chargement={enCours} onClick={onRediger}>
              Rédiger à nouveau à partir de cette analyse
            </Bouton>
          }
        >
          <div className="grid min-w-0 grid-cols-1 gap-4">
            <div className="rounded border border-filet-clair bg-[#f8f9fb] px-3 py-2 text-[0.9rem]">
              <span className="font-semibold">Objectif de séance (le vôtre, non modifié) : </span>
              {projet.objectif}
            </div>
            <label className="block">
              <span className="champ__label">Objectif reformulé pour l’élève</span>
              <ZoneAuto className="saisie" value={a.objectif_eleve} onChange={(v) => maj('objectif_eleve', v)} />
            </label>
            <label className="block">
              <span className="champ__label">Règle</span>
              <ZoneAuto className="saisie" minLignes={2} value={a.regle} onChange={(v) => maj('regle', v)} />
            </label>
            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <Liste libelle="Exceptions retenues" valeurs={a.exceptions} max={8} onChange={(v) => maj('exceptions', v)} />
              <Liste libelle="Hors périmètre" valeurs={a.hors_perimetre} max={6} onChange={(v) => maj('hors_perimetre', v)} />
              <Liste libelle="Prérequis" valeurs={a.prerequis} max={5} onChange={(v) => maj('prerequis', v)} />
              <Liste libelle="Points de vigilance" valeurs={a.vigilance} max={5} onChange={(v) => maj('vigilance', v)} />
            </div>

            <div>
              <span className="champ__label">Lecture des erreurs ({a.erreurs.length})</span>
              <p className="champ__aide -mt-1 mb-2">Imprimée dans le guide de l’enseignant. Chaque erreur oriente vers un parcours.</p>
              <div className="grid min-w-0 grid-cols-1 gap-2">
                {a.erreurs.map((e, n) => (
                  <div key={n} className="grid min-w-0 grid-cols-1 gap-1.5 rounded border border-filet-clair p-2 md:grid-cols-2">
                    <label className="text-[0.78rem] font-semibold text-gris">
                      Erreur observée
                      <ZoneAuto className="saisie-fiche font-semibold text-encre" value={e.erreur} onChange={(v) => majErreur(n, 'erreur', v)} />
                    </label>
                    <label className="text-[0.78rem] font-semibold text-gris">
                      Exemple d’élève
                      <ZoneAuto className="saisie-fiche font-normal italic text-encre" value={e.exemple} onChange={(v) => majErreur(n, 'exemple', v)} />
                    </label>
                    <label className="text-[0.78rem] font-semibold text-gris">
                      Ce qu’elle révèle
                      <ZoneAuto className="saisie-fiche font-normal text-encre" value={e.revele} onChange={(v) => majErreur(n, 'revele', v)} />
                    </label>
                    <label className="text-[0.78rem] font-semibold text-gris">
                      Remédiation
                      <ZoneAuto className="saisie-fiche font-normal text-encre" value={e.remediation} onChange={(v) => majErreur(n, 'remediation', v)} />
                    </label>
                    <div className="flex items-center justify-between gap-2 md:col-span-2">
                      <label className="flex items-center gap-2 text-[0.82rem] text-gris">
                        Parcours conseillé
                        <select className="saisie saisie--compacte w-[9.5rem]" value={e.parcours} onChange={(ev) => majErreur(n, 'parcours', ev.target.value)}>
                          {PARCOURS.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.nom}
                            </option>
                          ))}
                        </select>
                      </label>
                      <BoutonIcone icone={Trash2} libelle={`Retirer l’erreur ${n + 1}`} onClick={() => maj('erreurs', a.erreurs.filter((_, i) => i !== n))} />
                    </div>
                  </div>
                ))}
              </div>
              {a.erreurs.length < 6 && (
                <Bouton
                  className="mt-2"
                  taille="petit"
                  variante="discret"
                  icone={Plus}
                  onClick={() => maj('erreurs', [...a.erreurs, { erreur: '', exemple: '', revele: '', remediation: '', parcours: 'consolider' }])}
                >
                  Ajouter une erreur
                </Bouton>
              )}
            </div>

            <div>
              <span className="champ__label">Exemples vérifiés ({a.corpus.length})</span>
              <p className="champ__aide -mt-1 mb-2">Les rédacteurs puisent d’abord dans cette liste. Retirez un exemple douteux avant de relancer.</p>
              <div className="overflow-x-auto rounded border border-filet-clair">
                <table className="w-full min-w-[560px] text-[0.9rem]">
                  <thead className="bg-[#f8f9fb] text-left text-[0.8rem] text-gris">
                    <tr>
                      <th className="px-2 py-1.5 font-semibold">L’élève reçoit</th>
                      <th className="px-2 py-1.5 font-semibold">Réponse juste</th>
                      <th className="px-2 py-1.5 font-semibold">Cas</th>
                      <th className="px-2 py-1.5 font-semibold">Fréquence</th>
                      <th className="px-2 py-1.5 font-semibold">Remarque</th>
                      <th className="w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-filet-clair">
                    {a.corpus.map((x, n) => (
                      <tr key={n}>
                        <td className="px-1 py-0.5">
                          <input aria-label={`Exemple ${n + 1}, entrée`} className="saisie-fiche" value={x.entree} onChange={(e) => majCorpus(n, 'entree', e.target.value)} />
                        </td>
                        <td className="px-1 py-0.5">
                          <input aria-label={`Exemple ${n + 1}, réponse`} className="saisie-fiche font-semibold" value={x.sortie} onChange={(e) => majCorpus(n, 'sortie', e.target.value)} />
                        </td>
                        <td className="px-1 py-0.5">
                          <select aria-label={`Exemple ${n + 1}, cas`} className="saisie saisie--compacte" value={x.cas} onChange={(e) => majCorpus(n, 'cas', e.target.value)}>
                            {Object.entries(CAS).map(([v, l]) => (
                              <option key={v} value={v}>
                                {l}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-1 py-0.5">
                          <select aria-label={`Exemple ${n + 1}, fréquence`} className="saisie saisie--compacte" value={x.frequence ?? 'frequent'} onChange={(e) => majCorpus(n, 'frequence', e.target.value)}>
                            {Object.entries(FREQUENCE).map(([v, l]) => (
                              <option key={v} value={v}>
                                {l}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-1 py-0.5">
                          <input aria-label={`Exemple ${n + 1}, remarque`} className="saisie-fiche text-gris" value={x.remarque} onChange={(e) => majCorpus(n, 'remarque', e.target.value)} />
                        </td>
                        <td>
                          <BoutonIcone icone={Trash2} libelle={`Retirer l’exemple ${n + 1}`} onClick={() => maj('corpus', a.corpus.filter((_, i) => i !== n))} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {a.corpus.length < 24 && (
                <Bouton
                  className="mt-2"
                  taille="petit"
                  variante="discret"
                  icone={Plus}
                  onClick={() => maj('corpus', [...a.corpus, { entree: '', sortie: '', cas: 'regulier', frequence: 'frequent', remarque: '' }])}
                >
                  Ajouter un exemple
                </Bouton>
              )}
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3">
              <span className="champ__label mb-0">Plan de chaque parcours (variables didactiques)</span>
              {actifs.map((p) => {
                const plan = a.plans.find((x) => x.parcours === p.id);
                if (!plan) return null;
                return (
                  <div key={p.id} className="grid min-w-0 grid-cols-1 gap-2 rounded border border-filet-clair p-3 md:grid-cols-2">
                    <p className="flex items-center gap-2 font-bold md:col-span-2">
                      <SymboleParcours forme={p.symbole} className="h-3 w-3" /> {p.nom}
                    </p>
                    <label className="block text-[0.82rem] font-semibold text-gris md:col-span-2">
                      Intention
                      <ZoneAuto className="saisie mt-1 font-normal text-encre" value={plan.intention} onChange={(v) => majPlan(p.id, 'intention', v)} />
                    </label>
                    {[
                      ['contexte', 'Contexte'],
                      ['exceptions', 'Exceptions'],
                      ['tache', 'Tâche'],
                      ['etayage', 'Étayage'],
                    ].map(([cle, libelle]) => (
                      <label key={cle} className="block text-[0.82rem] font-semibold text-gris">
                        {libelle}
                        <ZoneAuto className="saisie mt-1 font-normal text-encre" value={plan[cle]} onChange={(v) => majPlan(p.id, cle, v)} />
                      </label>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </Bloc>
      )}
    </div>
  );
}
