// Colonne de gauche : objectif de séance, exercice de départ, parcours et documents.
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Camera, FileUp, CircleCheck, CircleDashed, CircleMinus, LoaderCircle, PenLine, RotateCcw, TriangleAlert } from 'lucide-react';
import { Alerte, Bouton, Champ, Segment } from '../ui';
import { SymboleParcours } from '../fiche/Pictogrammes';
import { ADAPTATION, NIVEAUX, NOTIONS, PARCOURS } from '@/lib/pedagogie';
import { incoherencesReglages } from '@/lib/controles';
import { appelerApi, compresserImage } from '@/lib/client';
import { notifier } from '@/lib/notifier';
import { EXERCICE_EXEMPLE, LECON_EXEMPLE, NOTION_EXEMPLE, OBJECTIF_EXEMPLE, PERIMETRE_EXEMPLE } from '@/lib/exemple';
import { listerFiches } from '@/lib/stockage';
import { ETAPES, MODES } from '@/lib/demarche';

export const COULEURS = { consolider: 'text-consolider', entrainer: 'text-entrainer', approfondir: 'text-approfondir' };

const ImportPDF = dynamic(() => import('./ImportPDF'), { ssr: false });

function Etape({ numero, titre, children }) {
  return (
    <section className="border-t border-filet px-5 py-5 first:border-t-0">
      <h2 className="mb-3 flex items-center gap-2.5 text-[1.02rem] font-bold">
        <span className="etape-num">{numero}</span>
        {titre}
      </h2>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

const VARIABLES = [
  ['contexte', 'Contexte'],
  ['exceptions', 'Exceptions'],
  ['tache', 'Tâche'],
  ['etayage', 'Étayage'],
];

function ReglageParcours({ parcours, reglage, onChange }) {
  return (
    <div className={`rounded border ${reglage.actif ? 'border-filet' : 'border-dashed border-filet'}`}>
      <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 accent-[var(--color-bleu)]"
          checked={reglage.actif}
          onChange={(e) => onChange({ ...reglage, actif: e.target.checked })}
        />
        <span className="min-w-0">
          <span className="flex items-center gap-2 font-bold">
            <SymboleParcours forme={parcours.symbole} className={`h-3 w-3 ${COULEURS[parcours.id]}`} />
            {parcours.nom}
          </span>
          <span className="block text-[0.82rem] text-gris">{parcours.pourQui}</span>
        </span>
      </label>
      {reglage.actif && (
        <div className="grid gap-3 border-t border-filet-clair px-3 py-3">
          <dl className="grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-0.5 text-[0.82rem]">
            {VARIABLES.map(([cle, libelle]) => (
              <div key={cle} className="contents">
                <dt className="text-gris">{libelle}</dt>
                <dd>{parcours.variables[cle]}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <label className="flex items-center gap-2 text-[0.9rem] font-semibold">
              Items
              <select
                className="saisie saisie--compacte w-16"
                value={reglage.nbItems}
                onChange={(e) => onChange({ ...reglage, nbItems: Number(e.target.value) })}
              >
                {[3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-[0.9rem]" title={ADAPTATION.description}>
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--color-bleu)]"
                checked={reglage.adapte}
                onChange={(e) => onChange({ ...reglage, adapte: e.target.checked })}
              />
              Version adaptée en plus
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

function Option({ coche, onChange, titre, aide }) {
  return (
    <label className="flex items-start gap-2.5">
      <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--color-bleu)]" checked={coche} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block font-semibold">{titre}</span>
        <span className="block text-[0.82rem] text-gris">{aide}</span>
      </span>
    </label>
  );
}

export default function PanneauReglages({ projet, majProjet, onGenerer, enCours, etapes }) {
  const fichier = useRef(null);
  const fichierPDF = useRef(null);
  const [pdf, setPdf] = useState(null);
  const fermerPDF = useCallback(() => setPdf(null), []);
  const [ocr, setOcr] = useState(false);
  const [nbReferences, setNbReferences] = useState(0);
  useEffect(() => setNbReferences(listerFiches().filter((f) => f.reference).length), []);
  const incoherences = incoherencesReglages(projet);
  const aucunActif = !PARCOURS.some((p) => projet.parcours[p.id].actif);
  const incomplet = projet.source.trim().length < 10 || (projet.objectif ?? '').trim().length < 10;
  const majOption = (cle, valeur) => majProjet((p) => ({ ...p, options: { ...p.options, [cle]: valeur } }));
  const modeDemarche = etapes.redaction?.statut === 'saute' ? 'approfondie' : projet.mode ?? 'approfondie';
  const etapesPrevues = ETAPES.filter((e) => MODES[modeDemarche].etapes.includes(e.id));
  const indexCourant = etapesPrevues.findIndex((e) => etapes[e.id]?.statut === 'en_cours');
  const etapeCourante = indexCourant >= 0 ? { ...etapesPrevues[indexCourant], numero: indexCourant + 1 } : null;

  const importerPhoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setOcr(true);
    try {
      const image = await compresserImage(f);
      const { texte } = await appelerApi('/api/ocr', { method: 'POST', body: { image } });
      majProjet((p) => ({ ...p, source: texte }));
      notifier('Texte de la photo importé. Relisez-le avant de générer.', 'ok');
    } catch (err) {
      notifier(err.message, 'erreur');
    } finally {
      setOcr(false);
    }
  };

  return (
    <form
      className="panneau"
      onSubmit={(e) => {
        e.preventDefault();
        onGenerer();
      }}
    >
      <Etape numero={1} titre="Objectif de séance">
        <div className="grid grid-cols-[6.5rem_1fr] gap-3">
          <Champ label="Classe">
            {(id) => (
              <select id={id} className="saisie" value={projet.niveau} onChange={(e) => majProjet((p) => ({ ...p, niveau: e.target.value }))}>
                {NIVEAUX.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            )}
          </Champ>
          <Champ label="Notion">
            {(id) => (
              <>
                <input
                  id={id}
                  list="liste-notions"
                  className="saisie"
                  value={projet.notion}
                  onChange={(e) => majProjet((p) => ({ ...p, notion: e.target.value }))}
                />
                <datalist id="liste-notions">
                  {Object.values(NOTIONS)
                    .flat()
                    .map((n) => (
                      <option key={n} value={n} />
                    ))}
                </datalist>
              </>
            )}
          </Champ>
        </div>
        <Champ
          label="Ce que l’élève doit savoir faire à la fin de la séance"
          aide="Albert ne modifie jamais cet objectif : chaque item doit le servir."
        >
          {(id) => (
            <textarea
              id={id}
              rows={3}
              required
              className="saisie"
              value={projet.objectif}
              placeholder="Exemple : écrire au pluriel les noms terminés par -al, exceptions comprises."
              onChange={(e) => majProjet((p) => ({ ...p, objectif: e.target.value }))}
            />
          )}
        </Champ>
        <Champ label="Hors périmètre aujourd’hui (facultatif)" aide="Ce qu’aucun document ne doit faire travailler.">
          {(id) => (
            <textarea
              id={id}
              rows={2}
              className="saisie"
              value={projet.perimetre}
              onChange={(e) => majProjet((p) => ({ ...p, perimetre: e.target.value }))}
            />
          )}
        </Champ>
        <Champ label="Compétence du programme (facultatif)">
          {(id) => (
            <input id={id} className="saisie" value={projet.competence} onChange={(e) => majProjet((p) => ({ ...p, competence: e.target.value }))} />
          )}
        </Champ>
      </Etape>

      <Etape numero={2} titre="Exercice de départ et leçon">
        <Champ label="Exercice tel que vous le donnez à la classe" aide={`${projet.source.length} caractères. Notez les zones à compléter avec « …… ».`}>
          {(id) => (
            <textarea
              id={id}
              rows={8}
              className="saisie font-mono text-[0.88rem]"
              value={projet.source}
              onChange={(e) => majProjet((p) => ({ ...p, source: e.target.value }))}
            />
          )}
        </Champ>
        <div className="flex flex-wrap gap-2">
          <input ref={fichier} type="file" accept="image/*" capture="environment" className="sr-only" onChange={importerPhoto} tabIndex={-1} />
          <Bouton taille="petit" icone={Camera} chargement={ocr} onClick={() => fichier.current?.click()}>
            {ocr ? 'Lecture de la photo…' : 'Importer une photo'}
          </Bouton>
          <input ref={fichierPDF} type="file" accept="application/pdf,.pdf" className="sr-only" tabIndex={-1} aria-label="Choisir un PDF"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setPdf(f); }} />
          <Bouton taille="petit" icone={FileUp} disabled={ocr || enCours} onClick={() => fichierPDF.current?.click()}>Importer un PDF</Bouton>
          <Bouton
            taille="petit"
            variante="discret"
            icone={RotateCcw}
            onClick={() =>
              majProjet((p) => ({
                ...p,
                source: EXERCICE_EXEMPLE,
                notion: NOTION_EXEMPLE,
                lecon: LECON_EXEMPLE,
                objectif: OBJECTIF_EXEMPLE,
                perimetre: PERIMETRE_EXEMPLE,
              }))
            }
          >
            Charger l’exemple
          </Bouton>
        </div>
        <Champ label="Leçon de la classe (facultatif)" aide="Le rappel des fiches reprendra vos formulations.">
          {(id) => (
            <textarea id={id} rows={3} className="saisie" value={projet.lecon} onChange={(e) => majProjet((p) => ({ ...p, lecon: e.target.value }))} />
          )}
        </Champ>
      </Etape>

      <Etape numero={3} titre="Parcours et documents">
        <p className="-mt-1 text-[0.86rem] text-gris">
          Trois degrés de maîtrise du même objectif. Ce sont les variables didactiques qui changent, pas l’activité.
        </p>
        {PARCOURS.map((p) => (
          <ReglageParcours
            key={p.id}
            parcours={p}
            reglage={projet.parcours[p.id]}
            onChange={(r) => majProjet((pr) => ({ ...pr, parcours: { ...pr.parcours, [p.id]: r } }))}
          />
        ))}
        <div className="grid gap-2.5 rounded border border-filet-clair bg-[#f8f9fb] px-3 py-3 text-[0.9rem]">
          <Option
            coche={projet.options.positionnement}
            onChange={(v) => majOption('positionnement', v)}
            titre="Test de positionnement"
            aide="4 ou 5 items pour répartir les élèves selon leurs erreurs."
          />
          <Option
            coche={projet.options.passerelles}
            onChange={(v) => majOption('passerelles', v)}
            titre="Passerelles"
            aide="« Je vais plus loin » et « Je reprends » sur chaque fiche."
          />
          <Option
            coche={projet.options.references}
            onChange={(v) => majOption('references', v)}
            titre="Mes fiches de référence"
            aide={
              nbReferences
                ? `${nbReferences} fiche${nbReferences > 1 ? 's' : ''} marquée${nbReferences > 1 ? 's' : ''} dans la bibliothèque, utilisée${nbReferences > 1 ? 's' : ''} comme modèle pour une notion proche.`
                : 'Marquez vos meilleures fiches dans la bibliothèque : elles serviront de modèle.'
            }
          />
        </div>
        {incoherences.map((m) => (
          <Alerte key={m} type="attention">
            {m}
          </Alerte>
        ))}
      </Etape>

      <div className="sticky bottom-0 border-t border-filet bg-white/95 px-5 py-4 backdrop-blur">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="champ__label mb-0">Démarche</span>
          <Segment
            nom="mode"
            libelle="Démarche de génération"
            valeur={projet.mode ?? 'approfondie'}
            onChange={(v) => majProjet((p) => ({ ...p, mode: v }))}
            options={Object.entries(MODES).map(([id, m]) => ({ valeur: id, libelle: m.nom, titre: m.aide }))}
          />
          <span className="w-full text-[0.8rem] text-gris">{MODES[projet.mode ?? 'approfondie'].aide}</span>
        </div>
        <Bouton
          type="submit"
          variante="principal"
          className="w-full"
          icone={PenLine}
          chargement={enCours}
          disabled={aucunActif || incomplet}
        >
          {enCours ? 'Génération en cours…' : 'Générer les documents'}
        </Bouton>
        {etapeCourante && (
          <p className="mt-2 flex items-center gap-1.5 text-[0.84rem] text-gris" aria-live="polite">
            <LoaderCircle className="tourne h-3.5 w-3.5 text-bleu" aria-hidden />
            Étape {etapeCourante.numero} sur {etapesPrevues.length} : {etapeCourante.nom.toLowerCase()}
          </p>
        )}
      </div>
      {Object.keys(etapes).length > 0 && (
        <div className="border-t border-filet px-5 py-4">
          <ol className="grid gap-1.5 text-[0.84rem]">
            {ETAPES.filter((e) => MODES[projet.mode]?.etapes.includes(e.id) || etapes[e.id]).map((etape) => {
              const e = etapes[etape.id];
              return (
                <li key={etape.id} className="grid grid-cols-[1rem_1fr] gap-2">
                  <span className="mt-0.5">
                    {!e && <CircleDashed className="h-3.5 w-3.5 text-gris-clair" aria-hidden />}
                    {e?.statut === 'en_cours' && <LoaderCircle className="tourne h-3.5 w-3.5 text-bleu" aria-hidden />}
                    {e?.statut === 'ok' && <CircleCheck className="h-3.5 w-3.5 text-ok" aria-hidden />}
                    {e?.statut === 'erreur' && <TriangleAlert className="h-3.5 w-3.5 text-attention" aria-hidden />}
                    {e?.statut === 'saute' && <CircleMinus className="h-3.5 w-3.5 text-gris" aria-hidden />}
                  </span>
                  <span>
                    <span className={`font-semibold ${!e ? 'text-gris' : ''}`}>{etape.nom}</span>
                    {e?.detail && <span className="block text-gris">{e.detail}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {pdf && <ImportPDF fichier={pdf} onFermer={fermerPDF} onTexte={(texte) => {
        majProjet((p) => ({ ...p, source: texte }));
        fermerPDF();
        notifier('Exercice du PDF importé. Relisez le texte avant de générer.', 'ok');
      }} />}
    </form>
  );
}
