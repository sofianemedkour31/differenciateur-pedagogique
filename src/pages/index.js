// Page « Créer des fiches ».
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Download, FilePlus, Printer, RefreshCw, Save } from 'lucide-react';
import Coque from '@/components/Coque';
import { Bouton } from '@/components/ui';
import PanneauReglages from '@/components/creation/PanneauReglages';
import PanneauVerification from '@/components/creation/PanneauVerification';
import PanneauAnalyse from '@/components/creation/PanneauAnalyse';
import EditeurFiche from '@/components/fiche/EditeurFiche';
import FicheA5 from '@/components/fiche/FicheA5';
import ApercuA5 from '@/components/fiche/ApercuA5';
import { SymboleParcours } from '@/components/fiche/Pictogrammes';
import { DialogueImpression, IMPRESSION_DEFAUT, ZoneImpression } from '@/components/impression/Impression';
import { ORDRE_DOCUMENTS, infoDocument, parcoursParId } from '@/lib/pedagogie';
import { analyserCle, documentsActifs, ecrireChamp, lireChamp, migrerProjet, preparerFiche, projetVide, titreProjet, uid } from '@/lib/projet';
import { controlerProjet } from '@/lib/controles';
import { slug, telechargerJSON } from '@/lib/client';
import { lancerDemarche, regenererAnnexe, relireFiches, remplacerUnItem } from '@/lib/demarche';
import { notifier } from '@/lib/notifier';
import { chargerFiche, effacerBrouillon, ecrireBrouillon, enregistrerFiche, exporterFiche, lireBrouillon } from '@/lib/stockage';
import {
  ANALYSE_DEMO,
  CRITIQUE_DEMO,
  EXERCICE_EXEMPLE,
  FICHES_DEMO,
  JOURNAL_DEMO,
  LECON_EXEMPLE,
  NOTION_EXEMPLE,
  OBJECTIF_EXEMPLE,
  PERIMETRE_EXEMPLE,
} from '@/lib/exemple';

const ACCENTS = { consolider: 'var(--color-consolider)', entrainer: 'var(--color-entrainer)', approfondir: 'var(--color-approfondir)' };

function EtatVide({ onDemo }) {
  return (
    <div className="bureau flex min-h-[640px] flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      <div className="relative h-[250px] w-[176px]" aria-hidden>
        <div className="absolute left-0 top-3 h-[236px] w-[166px] -rotate-3 border border-filet bg-white" />
        <div className="absolute left-3 top-0 grid h-[236px] w-[166px] content-start gap-2.5 border border-filet bg-white p-4 text-left shadow-sm">
          <div className="h-2 w-24 rounded bg-encre/70" />
          <div className="h-1.5 w-32 rounded bg-filet" />
          <div className="mt-2 h-10 rounded border border-encre/40" />
          <div className="mt-1 h-1.5 w-28 rounded bg-filet" />
          <div className="h-1.5 w-24 rounded bg-filet" />
          <div className="h-1.5 w-32 rounded bg-filet" />
          <div className="mt-auto h-1.5 w-20 rounded bg-filet" />
        </div>
      </div>
      <div className="max-w-md">
        <h2 className="text-xl font-bold">Vos documents A5 apparaîtront ici</h2>
        <p className="mt-2 text-gris">
          Écrivez l’objectif de séance, collez l’exercice de départ, choisissez les parcours puis lancez la génération.
          Chaque document reste modifiable avant l’impression.
        </p>
      </div>
      <Bouton onClick={onDemo}>Voir un exemple complet</Bouton>
    </div>
  );
}

export default function Creer() {
  const router = useRouter();
  const [projet, setProjet] = useState(projetVide);
  const [pret, setPret] = useState(false);
  const [onglet, setOnglet] = useState(null);
  const [etapes, setEtapes] = useState({});
  const [enCours, setEnCours] = useState(false);
  const [relecture, setRelecture] = useState({ statut: 'inactive' });
  const [debordements, setDebordements] = useState({});
  const [dialogueImpression, setDialogueImpression] = useState(false);
  const [reglagesImpression, setReglagesImpression] = useState(IMPRESSION_DEFAUT);
  const [impression, setImpression] = useState(null);
  const projetRef = useRef(projet);
  projetRef.current = projet;

  const majProjet = useCallback((fn) => setProjet((p) => ({ ...fn(p), majLe: new Date().toISOString() })), []);

  // Ouverture d'une fiche de la bibliothèque, sinon reprise du brouillon.
  useEffect(() => {
    if (!router.isReady) return;
    const id = router.query.id;
    try {
      if (typeof id === 'string') {
        const enregistre = chargerFiche(id);
        const brouillon = lireBrouillon();
        setProjet(brouillon?.id === id && (brouillon.majLe ?? '') > (enregistre.majLe ?? '') ? migrerProjet(brouillon) : enregistre);
      }
      else {
        const brouillon = lireBrouillon();
        if (brouillon) setProjet(migrerProjet(brouillon));
      }
    } catch (e) {
      notifier(e.message, 'erreur');
      router.replace('/', undefined, { shallow: true });
    }
    setPret(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.id]);

  useEffect(() => {
    if (!pret) return;
    const t = setTimeout(() => ecrireBrouillon(projet), 600);
    return () => clearTimeout(t);
  }, [projet, pret]);

  const surDebordement = useMemo(
    () => Object.fromEntries(ORDRE_DOCUMENTS.map((id) => [id, (v) => setDebordements((d) => (d[id] === v ? d : { ...d, [id]: v }))])),
    []
  );

  const documents = documentsActifs(projet);
  const ongletActif = ['verification', 'analyse'].includes(onglet) || documents.includes(onglet) ? onglet : documents.find((d) => d !== 'positionnement') ?? documents[0];
  const controles = useMemo(() => controlerProjet(projet, debordements), [projet, debordements]);
  const nbOuverts = projet.signalements.filter((s) => s.statut === 'ouvert').length;

  const signales = useMemo(() => {
    const compte = {};
    projet.signalements.filter((s) => s.statut === 'ouvert').forEach((s) => (compte[s.cle] = (compte[s.cle] || 0) + 1));
    controles.filter((c) => c.cle).forEach((c) => (compte[c.cle] = (compte[c.cle] || 0) + 1));
    return compte;
  }, [projet.signalements, controles]);

  // ------------------------------------------------------------------
  // Relecture seule (bouton « Relire à nouveau »)
  // ------------------------------------------------------------------
  const relire = async (ids) => {
    setRelecture({ statut: 'chargement' });
    try {
      const actuel = projetRef.current;
      const r = await relireFiches(actuel.fiches, ids, actuel);
      majProjet((p) => ({ ...p, signalements: [...p.signalements.filter((s) => !ids.includes(s.parcours)), ...r.signalements] }));
      setRelecture({ statut: 'ok', sources: r.sources, avertissements: r.avertissements });
    } catch (e) {
      setRelecture({ statut: 'erreur', message: e.message });
    }
  };

  // ------------------------------------------------------------------
  // Démarche complète, ou régénération d'un seul document
  // ------------------------------------------------------------------
  const generer = async ({ seulement = null, reutiliserAnalyse = false, reprendreCritique = false, reprendreCorrection = false } = {}) => {
    const actuel = projetRef.current;
    if (enCours) return;
    setEnCours(true);

    // Document annexe (version adaptée ou test) : un seul appel.
    if (seulement && (seulement === 'positionnement' || seulement.endsWith('_adapte'))) {
      try {
        const fiche = await regenererAnnexe(actuel, seulement);
        majProjet((p) => ({
          ...p,
          fiches: { ...p.fiches, [seulement]: fiche },
          signalements: p.signalements.filter((s) => s.parcours !== seulement),
        }));
        notifier(`${infoDocument(seulement).nom} : nouvelle version rédigée.`, 'ok');
      } catch (e) {
        notifier(e.message, 'erreur');
      } finally {
        setEnCours(false);
      }
      return;
    }

    const cibles = seulement ? [seulement] : ['consolider', 'entrainer', 'approfondir'].filter((id) => actuel.parcours[id].actif && (!(reprendreCritique || reprendreCorrection) || actuel.fiches[id]));
    if (!cibles.length) {
      setEnCours(false);
      return;
    }
    setEtapes({});
    setRelecture({ statut: 'chargement' });
    try {
      const r = await lancerDemarche({
        projet: actuel,
        cibles,
        mode: reprendreCritique || reprendreCorrection ? 'approfondie' : actuel.mode,
        reutiliserAnalyse: Boolean(seulement || reutiliserAnalyse || reprendreCritique || reprendreCorrection) && Boolean(actuel.analyse),
        reutiliserFiches: reprendreCritique || reprendreCorrection,
        reutiliserCritique: reprendreCorrection,
        forcer: Boolean(seulement || reutiliserAnalyse || reprendreCritique || reprendreCorrection),
        onEtape: (id, e) => setEtapes((x) => ({ ...x, [id]: e })),
        onResultat: (patch) => setProjet((p) => {
          const suivant = { ...p, ...patch, fiches: { ...p.fiches, ...patch.fiches }, majLe: new Date().toISOString() };
          ecrireBrouillon(suivant);
          return suivant;
        }),
      });
      const produits = Object.keys(r.fiches);
      if (!produits.length) {
        setRelecture({ statut: 'inactive' });
        notifier('Aucun document n’a pu être rédigé. Le détail figure sous le bouton de génération.', 'erreur');
        return;
      }
      majProjet((p) => ({
        ...p,
        analyse: r.analyse,
        fiches: { ...p.fiches, ...r.fiches },
        critique: r.critique,
        journal: r.journal,
        meta: { ...p.meta, ...Object.fromEntries(produits.map((id) => [id, { ...(r.metas?.[id] ?? {}), cache: Boolean(r.depuisCache) }])) },
        signalements: [...p.signalements.filter((s) => !produits.includes(s.parcours)), ...r.signalements],
      }));
      setRelecture({ statut: 'ok', ...r.relecture });
      if (reprendreCritique || reprendreCorrection) setOnglet('analyse');
      else if (!seulement) setOnglet(produits.find((d) => d !== 'positionnement'));
      const incomplet = r.journal.some((e) => e.statut === 'erreur');
      notifier(
        incomplet ? 'Documents disponibles, mais certains contrôles n’ont pas abouti. Consultez « Analyse et démarche ».'
          : reprendreCritique ? 'Critique terminée. Consultez les résultats et les éventuelles corrections.'
          : r.depuisCache ? 'Documents repris d’une démarche identique déjà menée.' : 'Documents prêts : relisez les points à vérifier avant d’imprimer.',
        incomplet ? 'attention' : 'ok'
      );
    } catch (e) {
      setRelecture({ statut: 'erreur', message: e.message });
      notifier(e.message, 'erreur');
    } finally {
      setEnCours(false);
    }
  };

  // ------------------------------------------------------------------
  // Actions
  // ------------------------------------------------------------------
  const majFiche = (id) => (fiche) => majProjet((pr) => ({ ...pr, fiches: { ...pr.fiches, [id]: fiche } }));

  const remplacerItem = (docId) => async (numero, raison) => {
    try {
      const item = await remplacerUnItem(projetRef.current, docId, numero, raison);
      majProjet((p) => {
        const fiche = p.fiches[docId];
        const ancien = fiche.items[numero - 1];
        return {
          ...p,
          fiches: { ...p.fiches, [docId]: { ...fiche, items: fiche.items.map((it, n) => (n === numero - 1 ? { ...item, uid: uid() } : it)) } },
          signalements: p.signalements.filter((s) => !(s.parcours === docId && ancien && s.cle.includes(`:${ancien.uid}:`))),
        };
      });
      notifier(`Item ${numero} remplacé. Relisez-le avant d’imprimer.`, 'ok');
    } catch (e) {
      notifier(e.message, 'erreur');
    }
  };

  const appliquer = (s) =>
    majProjet((p) => {
      const ref = analyserCle(s.cle);
      const fiche = p.fiches[ref.p];
      const texte = lireChamp(fiche, ref);
      if (typeof texte !== 'string' || !texte.includes(s.extrait)) return p;
      return {
        ...p,
        fiches: { ...p.fiches, [ref.p]: ecrireChamp(fiche, ref, texte.replace(s.extrait, s.suggestion)) },
        signalements: p.signalements.map((x) => (x.id === s.id ? { ...x, statut: 'applique' } : x)),
      };
    });

  const ignorer = (s) =>
    majProjet((p) => ({ ...p, signalements: p.signalements.map((x) => (x.id === s.id ? { ...x, statut: 'ignore' } : x)) }));

  const voir = (cle) => {
    setOnglet(analyserCle(cle).p);
    setTimeout(() => {
      const el = document.getElementById(`champ-${cle}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
    }, 80);
  };

  const enregistrer = () => {
    try {
      const id = enregistrerFiche(projet);
      majProjet((p) => ({ ...p, id }));
      router.replace({ pathname: '/', query: { id } }, undefined, { shallow: true });
      notifier('Documents enregistrés dans votre bibliothèque.', 'ok');
    } catch (e) {
      notifier(e.message, 'erreur');
    }
  };

  const nouveau = () => {
    if (!window.confirm('Commencer une nouvelle séance ? Les modifications non enregistrées seront perdues.')) return;
    effacerBrouillon();
    setProjet(projetVide());
    setEtapes({});
    setRelecture({ statut: 'inactive' });
    setOnglet(null);
    router.replace('/', undefined, { shallow: true });
  };

  const demo = () => {
    majProjet((p) => ({
      ...p,
      objectif: OBJECTIF_EXEMPLE,
      perimetre: PERIMETRE_EXEMPLE,
      source: EXERCICE_EXEMPLE,
      notion: NOTION_EXEMPLE,
      lecon: LECON_EXEMPLE,
      parcours: {
        consolider: { ...p.parcours.consolider, actif: true },
        entrainer: { ...p.parcours.entrainer, actif: true, adapte: true },
        approfondir: { ...p.parcours.approfondir, actif: true },
      },
      options: { ...p.options, positionnement: true, passerelles: true },
      fiches: Object.fromEntries(Object.entries(FICHES_DEMO).map(([k, f]) => [k, preparerFiche(f)])),
      analyse: ANALYSE_DEMO,
      critique: CRITIQUE_DEMO,
      journal: JOURNAL_DEMO,
      meta: Object.fromEntries(Object.keys(FICHES_DEMO).map((k) => [k, { demo: true }])),
      signalements: [],
    }));
    setOnglet('entrainer');
  };

  const imprimer = (config) => {
    setReglagesImpression(config);
    setDialogueImpression(false);
    setImpression(config);
  };

  useEffect(() => {
    if (!impression) return;
    const fin = () => setImpression(null);
    window.addEventListener('afterprint', fin, { once: true });
    const t = setTimeout(() => window.print(), 200);
    return () => {
      clearTimeout(t);
      window.removeEventListener('afterprint', fin);
    };
  }, [impression]);

  // ------------------------------------------------------------------
  // Rendu
  // ------------------------------------------------------------------
  const docActif = documents.includes(ongletActif) ? infoDocument(ongletActif) : null;
  const variables = docActif?.base ? parcoursParId(docActif.base).variables : null;
  const optionsFiche = { repere: reglagesImpression.repere, coupsDePouce: reglagesImpression.coupsDePouce, passerelles: reglagesImpression.passerelles };

  return (
    <Coque apres={<ZoneImpression projet={projet} config={impression} />}>
      <Head>
        <title>{`${titreProjet(projet)} – Différenciateur pédagogique`}</title>
      </Head>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[390px_minmax(0,1fr)]">
        <PanneauReglages projet={projet} majProjet={majProjet} onGenerer={() => generer()} enCours={enCours} etapes={etapes} />

        <section aria-label="Documents générés" className="min-w-0">
          {documents.length === 0 ? (
            <EtatVide onDemo={demo} />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-end gap-3">
                <label className="min-w-[16rem] flex-1">
                  <span className="champ__label">Nom de la séance dans la bibliothèque</span>
                  <input
                    className="saisie text-[1.05rem] font-semibold"
                    value={projet.titre}
                    placeholder={titreProjet({ ...projet, titre: '' })}
                    onChange={(e) => majProjet((p) => ({ ...p, titre: e.target.value }))}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Bouton icone={FilePlus} variante="discret" onClick={nouveau}>
                    Nouvelle séance
                  </Bouton>
                  <Bouton icone={Download} onClick={() => telechargerJSON(exporterFiche(projet), `seance-${slug(titreProjet(projet))}.json`)}>
                    Exporter
                  </Bouton>
                  <Bouton icone={Save} onClick={enregistrer}>
                    Enregistrer
                  </Bouton>
                  <Bouton icone={Printer} variante="principal" onClick={() => setDialogueImpression(true)}>
                    Imprimer
                  </Bouton>
                </div>
              </div>

              <div className="onglets mb-5" role="tablist" aria-label="Documents">
                {documents.map((id) => {
                  const d = infoDocument(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={ongletActif === id}
                      className="onglet"
                      style={{ '--accent': ACCENTS[d.base] ?? 'var(--color-bleu)' }}
                      onClick={() => setOnglet(id)}
                    >
                      {d.symbole && <SymboleParcours forme={d.symbole} className="h-3 w-3" />}
                      {d.id === 'positionnement' ? 'Test' : d.nom}
                      {debordements[id] > 0 && <span className="pastille pastille--erreur">dépasse l’A5</span>}
                    </button>
                  );
                })}
                <button type="button" role="tab" aria-selected={ongletActif === 'analyse'} className="onglet" onClick={() => setOnglet('analyse')}>
                  Analyse et démarche
                  {projet.critique && <span className={`pastille ${projet.critique.parcours.some((p) => p.statut === 'erreur' || p.verdict === 'a_corriger') || projet.critique.verification_progression === false ? 'pastille--attention' : 'pastille--ok'}`}>
                    {projet.critique.parcours.some((p) => p.statut === 'erreur') || (projet.critique.parcours.length > 1 && projet.critique.verification_progression === false) ? 'critique incomplète' : 'critique faite'}
                  </span>}
                </button>
                <button type="button" role="tab" aria-selected={ongletActif === 'verification'} className="onglet" onClick={() => setOnglet('verification')}>
                  Points à vérifier
                  <span className={`pastille ${nbOuverts + controles.length ? 'pastille--attention' : 'pastille--ok'}`}>
                    {relecture.statut === 'chargement' ? 'relecture…' : nbOuverts + controles.length}
                  </span>
                </button>
              </div>

              {ongletActif === 'analyse' ? (
                <PanneauAnalyse projet={projet} majProjet={majProjet} enCours={enCours} onRediger={() => generer({ reutiliserAnalyse: true })} onCritiquer={() => generer({ reprendreCritique: true })} onCorriger={() => generer({ reprendreCorrection: true })} />
              ) : ongletActif === 'verification' ? (
                <PanneauVerification
                  projet={projet}
                  controles={controles}
                  relecture={relecture}
                  onRelire={() => relire(documents)}
                  onAppliquer={appliquer}
                  onIgnorer={ignorer}
                  onVoir={voir}
                />
              ) : (
                docActif && (
                  <div role="tabpanel" aria-label={docActif.nom}>
                    <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.88rem]">
                      {variables && (
                        <>
                          <span className="pastille">{variables.contexte}</span>
                          <span className="pastille">Exceptions : {variables.exceptions.toLowerCase()}</span>
                          <span className="pastille">Étayage : {variables.etayage.split(',')[0].toLowerCase()}</span>
                        </>
                      )}
                      {docActif.adapte && <span className="pastille">version adaptée</span>}
                      {docActif.id === 'positionnement' && <span className="pastille">à passer avant la séance, sans aide</span>}
                      {projet.meta?.[docActif.id]?.reference && <span className="pastille pastille--ok">modèle de référence utilisé</span>}
                      {projet.meta?.[docActif.id]?.demo && <span className="pastille">exemple</span>}
                      <Bouton className="ml-auto" taille="petit" icone={RefreshCw} chargement={enCours} onClick={() => generer({ seulement: docActif.id })}>
                        Régénérer ce document
                      </Bouton>
                    </div>
                    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 min-[1500px]:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
                      <div className="order-2 min-w-0 min-[1500px]:order-1">
                        <fieldset disabled={enCours} className="min-w-0"><EditeurFiche
                          fiche={projet.fiches[docActif.id]}
                          parcours={docActif.id}
                          onChange={majFiche(docActif.id)}
                          signales={signales}
                          onRemplacerItem={!enCours && docActif.id !== 'positionnement' ? remplacerItem(docActif.id) : null}
                        /></fieldset>
                      </div>
                      <div className="bureau order-1 min-w-0 p-3 sm:p-5 min-[1500px]:sticky min-[1500px]:top-4 min-[1500px]:order-2">
                        <div className="mx-auto max-w-[560px]">
                          <ApercuA5 debordement={debordements[docActif.id] || 0}>
                            <FicheA5 fiche={projet.fiches[docActif.id]} parcours={docActif.id} options={optionsFiche} />
                          </ApercuA5>
                        </div>
                        <p className="mt-3 text-center text-[0.8rem] text-gris">Aperçu à l’échelle d’une feuille A5 (148 × 210 mm)</p>
                      </div>
                    </div>
                  </div>
                )
              )}
            </>
          )}
        </section>
      </div>

      {/* Mesure hors écran de chaque document, pour signaler les dépassements de la page A5. */}
      <div aria-hidden className="pointer-events-none fixed left-[-10000px] top-0 opacity-0">
        {documents.map((id) => (
          <FicheA5 key={id} fiche={projet.fiches[id]} parcours={id} options={optionsFiche} onDebordement={surDebordement[id]} />
        ))}
      </div>

      {dialogueImpression && (
        <DialogueImpression
          projet={projet}
          debordements={debordements}
          reglages={reglagesImpression}
          onImprimer={imprimer}
          onFermer={() => setDialogueImpression(false)}
        />
      )}
    </Coque>
  );
}
