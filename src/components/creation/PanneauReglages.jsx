// Colonne de gauche : exercice de départ, notion, réglage des parcours.
import { useRef, useState } from 'react';
import { Camera, LoaderCircle, PenLine, RotateCcw } from 'lucide-react';
import { Alerte, Bouton, Champ, Segment } from '../ui';
import { SymboleParcours } from '../fiche/Pictogrammes';
import { BLOOM, ETAYAGES, NIVEAUX, NOTIONS, PARCOURS, bloomParId } from '@/lib/pedagogie';
import { incoherencesReglages } from '@/lib/controles';
import { appelerApi, compresserImage } from '@/lib/client';
import { notifier } from '@/lib/notifier';
import { EXERCICE_EXEMPLE, LECON_EXEMPLE, NOTION_EXEMPLE } from '@/lib/exemple';

const COULEURS = { soutien: 'text-soutien', defi: 'text-defi', accessible: 'text-accessible' };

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

function ReglageParcours({ parcours, reglage, onChange }) {
  const b = bloomParId(reglage.bloom);
  return (
    <div className={`rounded border ${reglage.actif ? 'border-filet' : 'border-dashed border-filet'} `}>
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
          <span className="block text-[0.82rem] text-gris">{parcours.description}</span>
        </span>
      </label>
      {reglage.actif && (
        <div className="grid gap-3 border-t border-filet-clair px-3 py-3">
          <Champ label="Niveau de Bloom visé" aide={`Verbes : ${b.verbes}.`}>
            {(id) => (
              <select
                id={id}
                className="saisie"
                value={reglage.bloom}
                onChange={(e) => onChange({ ...reglage, bloom: Number(e.target.value) })}
              >
                {BLOOM.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id}. {n.nom}
                  </option>
                ))}
              </select>
            )}
          </Champ>
          <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
            <div>
              <span className="champ__label">Étayage</span>
              <Segment
                nom={`etayage-${parcours.id}`}
                libelle={`Étayage du parcours ${parcours.nom}`}
                valeur={reglage.etayage}
                onChange={(v) => onChange({ ...reglage, etayage: v })}
                options={ETAYAGES.map((e) => ({ valeur: e.id, libelle: e.nom, titre: e.resume }))}
              />
            </div>
            <Champ label="Items">
              {(id) => (
                <select
                  id={id}
                  className="saisie w-20"
                  value={reglage.nbItems}
                  onChange={(e) => onChange({ ...reglage, nbItems: Number(e.target.value) })}
                >
                  {[3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              )}
            </Champ>
          </div>
          <p className="text-[0.8rem] text-gris">{ETAYAGES.find((e) => e.id === reglage.etayage)?.resume}.</p>
        </div>
      )}
    </div>
  );
}

export default function PanneauReglages({ projet, majProjet, onGenerer, enCours, etats }) {
  const fichier = useRef(null);
  const [ocr, setOcr] = useState(false);
  const incoherences = incoherencesReglages(projet.parcours);
  const aucunActif = !PARCOURS.some((p) => projet.parcours[p.id].actif);
  const sourceTropCourte = projet.source.trim().length < 10;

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
      <Etape numero={1} titre="Exercice de départ">
        <Champ label="Collez l’exercice tel que vous le donnez à la classe" aide={`${projet.source.length} caractères. Notez les zones à compléter avec « …… ».`}>
          {(id) => (
            <textarea
              id={id}
              rows={9}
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
          <Bouton
            taille="petit"
            variante="discret"
            icone={RotateCcw}
            onClick={() => majProjet((p) => ({ ...p, source: EXERCICE_EXEMPLE, notion: NOTION_EXEMPLE, lecon: LECON_EXEMPLE }))}
          >
            Charger l’exemple
          </Bouton>
        </div>
      </Etape>

      <Etape numero={2} titre="Notion et leçon">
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
          <Champ label="Notion travaillée">
            {(id) => (
              <>
                <input
                  id={id}
                  list="liste-notions"
                  className="saisie"
                  value={projet.notion}
                  placeholder="Déduite de l’exercice si vide"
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
          label="Leçon de référence (facultatif)"
          aide="Collez la trace écrite de la classe : le rappel de la fiche reprendra vos formulations."
        >
          {(id) => (
            <textarea
              id={id}
              rows={3}
              className="saisie"
              value={projet.lecon}
              onChange={(e) => majProjet((p) => ({ ...p, lecon: e.target.value }))}
            />
          )}
        </Champ>
      </Etape>

      <Etape numero={3} titre="Parcours">
        <p className="-mt-1 text-[0.86rem] text-gris">
          Tous les parcours visent le même objectif. Seuls le niveau de Bloom et l’étayage changent.
        </p>
        {PARCOURS.map((p) => (
          <ReglageParcours
            key={p.id}
            parcours={p}
            reglage={projet.parcours[p.id]}
            onChange={(r) => majProjet((pr) => ({ ...pr, parcours: { ...pr.parcours, [p.id]: r } }))}
          />
        ))}
        {incoherences.map((m) => (
          <Alerte key={m} type="attention">
            {m}
          </Alerte>
        ))}
      </Etape>

      <div className="sticky bottom-0 border-t border-filet bg-white/95 px-5 py-4 backdrop-blur">
        <Bouton
          type="submit"
          variante="principal"
          className="w-full"
          icone={PenLine}
          chargement={enCours}
          disabled={aucunActif || sourceTropCourte}
        >
          {enCours ? 'Génération en cours…' : 'Générer les fiches'}
        </Bouton>
        {Object.keys(etats).length > 0 && (
          <ul className="mt-3 grid gap-1 text-[0.84rem]" aria-live="polite">
            {PARCOURS.filter((p) => etats[p.id]).map((p) => {
              const e = etats[p.id];
              return (
                <li key={p.id} className="flex items-center gap-2">
                  <SymboleParcours forme={p.symbole} className={`h-2.5 w-2.5 ${COULEURS[p.id]}`} />
                  <span className="font-semibold">{p.nom}</span>
                  {e.statut === 'chargement' && (
                    <span className="flex items-center gap-1 text-gris">
                      <LoaderCircle className="tourne h-3.5 w-3.5" aria-hidden /> rédaction par Albert
                    </span>
                  )}
                  {e.statut === 'ok' && <span className="text-ok">{e.cache ? 'reprise du cache' : 'prête'}</span>}
                  {e.statut === 'erreur' && <span className="text-erreur">{e.message}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </form>
  );
}
