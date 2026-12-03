// Options d'impression et zone imprimée (invisible à l'écran).
import { useState } from 'react';
import { Printer } from 'lucide-react';
import { Alerte, Bouton, Dialogue, Segment } from '../ui';
import FicheA5 from '../fiche/FicheA5';
import GuideEnseignant from './GuideEnseignant';
import { infoDocument } from '@/lib/pedagogie';
import { documentsActifs } from '@/lib/projet';

export const IMPRESSION_DEFAUT = { format: 'a5', repere: 'neutre', corriges: true, coupsDePouce: true, passerelles: true, guide: true };

export function DialogueImpression({ projet, debordements, reglages, onImprimer, onFermer }) {
  const disponibles = documentsActifs(projet).map(infoDocument);
  const [choix, setChoix] = useState({
    ...IMPRESSION_DEFAUT,
    ...reglages,
    parcours: disponibles.map((p) => p.id),
  });
  const maj = (k, v) => setChoix((c) => ({ ...c, [k]: v }));
  const basculer = (id) =>
    maj('parcours', choix.parcours.includes(id) ? choix.parcours.filter((x) => x !== id) : [...choix.parcours, id]);
  const trop = choix.parcours.filter((id) => debordements[id]);

  return (
    <Dialogue
      titre="Imprimer les documents"
      onFermer={onFermer}
      pied={
        <>
          <Bouton onClick={onFermer}>Annuler</Bouton>
          <Bouton variante="principal" icone={Printer} disabled={!choix.parcours.length} onClick={() => onImprimer(choix)}>
            Imprimer
          </Bouton>
        </>
      }
    >
      <div className="grid gap-5">
        <fieldset>
          <legend className="champ__label">Documents élèves</legend>
          <div className="grid gap-1.5">
            {disponibles.map((p) => (
              <label key={p.id} className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-[var(--color-bleu)]" checked={choix.parcours.includes(p.id)} onChange={() => basculer(p.id)} />
                {p.id === 'positionnement' ? p.nom : `Parcours ${p.nom}`}
              </label>
            ))}
            <label className="mt-1 flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-[var(--color-bleu)]" checked={choix.corriges} onChange={(e) => maj('corriges', e.target.checked)} />
              Ajouter les corrigés (une page par document)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-[var(--color-bleu)]" checked={choix.guide} disabled={!projet.analyse} onChange={(e) => maj('guide', e.target.checked)} />
              Ajouter le guide de l’enseignant (répartition, lecture des erreurs)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-[var(--color-bleu)]" checked={choix.passerelles} onChange={(e) => maj('passerelles', e.target.checked)} />
              Imprimer les passerelles (« Je reprends », « Je vais plus loin »)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-[var(--color-bleu)]" checked={choix.coupsDePouce} onChange={(e) => maj('coupsDePouce', e.target.checked)} />
              Imprimer les coups de pouce
            </label>
          </div>
        </fieldset>

        <div>
          <span className="champ__label">Format du papier</span>
          <Segment
            nom="format"
            libelle="Format du papier"
            valeur={choix.format}
            onChange={(v) => maj('format', v)}
            options={[
              { valeur: 'a5', libelle: 'A5' },
              { valeur: 'a4x2', libelle: '2 × A5 sur une feuille A4' },
            ]}
          />
          <p className="champ__aide">
            {choix.format === 'a5'
              ? 'Une fiche par feuille A5. Votre imprimante doit accepter le papier A5.'
              : 'Deux exemplaires de la même fiche sur une feuille A4 paysage, à couper au trait pointillé.'}
          </p>
        </div>

        <div>
          <span className="champ__label">Nom du parcours sur la fiche élève</span>
          <Segment
            nom="repere"
            libelle="Nom du parcours sur la fiche élève"
            valeur={choix.repere}
            onChange={(v) => maj('repere', v)}
            options={[
              { valeur: 'neutre', libelle: 'Forme seulement' },
              { valeur: 'explicite', libelle: 'Consolider, S’entraîner…' },
            ]}
          />
          <p className="champ__aide">
            « Parcours rond », « Parcours triangle » : l’élève ne lit pas son niveau sur sa feuille. La version adaptée porte le même repère que son parcours.
          </p>
        </div>

        {trop.length > 0 && (
          <Alerte type="attention">
            {trop.map((id) => infoDocument(id).nom).join(' et ')} :{' '}
            {choix.format === 'a5'
              ? 'la fiche dépasse une page A5 et continuera sur une deuxième page.'
              : 'la fiche dépasse une page A5 et sera coupée sur la planche A4. Raccourcissez-la ou imprimez en A5.'}
          </Alerte>
        )}
        <p className="text-[0.84rem] text-gris">
          Dans la fenêtre d’impression, choisissez l’échelle 100 % (taille réelle) et les marges « Aucune ».
        </p>
      </div>
    </Dialogue>
  );
}

export function ZoneImpression({ projet, config }) {
  if (!config) return null;
  const options = { repere: config.repere, coupsDePouce: config.coupsDePouce, passerelles: config.passerelles };
  const guide = config.guide && projet.analyse;
  const eleves = config.parcours.filter((id) => projet.fiches[id]);
  const fiche = (id, corrige = false, cle = '') => (
    <FicheA5 key={`${id}-${corrige}-${cle}`} fiche={projet.fiches[id]} parcours={id} options={options} corrige={corrige} />
  );

  let pages;
  if (config.format === 'a4x2') {
    const planches = eleves.map((id) => [fiche(id, false, 'a'), fiche(id, false, 'b')]);
    if (config.corriges) {
      for (let i = 0; i < eleves.length; i += 2) {
        planches.push([fiche(eleves[i], true), eleves[i + 1] ? fiche(eleves[i + 1], true) : null]);
      }
    }
    pages = planches.map((paire, n) => (
      <div key={n} className="planche-a4">
        {paire}
      </div>
    ));
    if (guide) {
      pages.push(
        <div key="guide" className="guide-a4">
          <GuideEnseignant projet={projet} />
        </div>
      );
    }
  } else {
    pages = [
      ...eleves.map((id) => fiche(id)),
      ...(config.corriges ? eleves.map((id) => fiche(id, true)) : []),
      ...(guide ? [<GuideEnseignant key="guide" projet={projet} />] : []),
    ];
  }

  const page = config.format === 'a4x2' ? 'A4 landscape' : 'A5 portrait';
  return (
    <div className={`zone-impression zone-impression--${config.format}`}>
      <style>{`@page { size: ${page}; margin: 0; }`}</style>
      {pages}
    </div>
  );
}
