// Page « Créer des fiches ».
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Download, FilePlus, Printer, RefreshCw, Save } from 'lucide-react';
import Coque from '@/components/Coque';
import { Bouton } from '@/components/ui';
import PanneauReglages from '@/components/creation/PanneauReglages';
import PanneauVerification from '@/components/creation/PanneauVerification';
import EditeurFiche from '@/components/fiche/EditeurFiche';
import FicheA5 from '@/components/fiche/FicheA5';
import ApercuA5 from '@/components/fiche/ApercuA5';
import { SymboleParcours } from '@/components/fiche/Pictogrammes';
import { DialogueImpression, IMPRESSION_DEFAUT, ZoneImpression } from '@/components/impression/Impression';
import { BLOOM, ETAYAGES, PARCOURS } from '@/lib/pedagogie';
import {
  analyserCle,
  champsDeFiche,
  ecrireChamp,
  lireChamp,
  parcoursAvecFiche,
  preparerFiche,
  projetVide,
  titreProjet,
  uid,
} from '@/lib/projet';
import { controlerProjet } from '@/lib/controles';
import { appelerApi, slug, telechargerJSON } from '@/lib/client';
import { cleCache, ecrireCache, lireCache } from '@/lib/cache';
import { notifier } from '@/lib/notifier';
import {
  chargerFiche,
  effacerBrouillon,
  ecrireBrouillon,
  enregistrerFiche,
  exporterFiche,
  lireBrouillon,
} from '@/lib/stockage';
import { EXERCICE_EXEMPLE, FICHES_DEMO, LECON_EXEMPLE, NOTION_EXEMPLE } from '@/lib/exemple';

const ACCENTS = { soutien: 'var(--color-soutien)', defi: 'var(--color-defi)', accessible: 'var(--color-accessible)' };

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
        <h2 className="text-xl font-bold">Vos fiches A5 apparaîtront ici</h2>
        <p className="mt-2 text-gris">
          Collez un exercice, réglez les parcours puis lancez la génération. Chaque fiche reste modifiable avant
          l’impression.
        </p>
      </div>
      <Bouton onClick={onDemo}>Voir des fiches d’exemple</Bouton>
    </div>
  );
}

export default function Creer() {
  const router = useRouter();
  const [projet, setProjet] = useState(projetVide);
  const [pret, setPret] = useState(false);
  const [onglet, setOnglet] = useState(null);
  const [etats, setEtats] = useState({});
  const [relecture, setRelecture] = useState({ statut: 'inactive' });
  const [debordements, setDebordements] = useState({});
  const [dialogueImpression, setDialogueImpression] = useState(false);
  const [reglagesImpression, setReglagesImpression] = useState(IMPRESSION_DEFAUT);
  const [impression, setImpression] = useState(null);
  const projetRef = useRef(projet);
  projetRef.current = projet;

  const majProjet = useCallback((fn) => setProjet((p) => ({ ...fn(p), majLe: new Date().toISOString() })), []);
  const enCours = Object.values(etats).some((e) => e.statut === 'chargement');

  // Ouverture d'une fiche de la bibliothèque, sinon reprise du brouillon.
  useEffect(() => {
    if (!router.isReady) return;
    const id = router.query.id;
    try {
      if (typeof id === 'string') {
        setProjet({ ...projetVide(), ...chargerFiche(id) });
      } else {
        const brouillon = lireBrouillon();
        if (brouillon) setProjet({ ...projetVide(), ...brouillon });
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
    () =>
      Object.fromEntries(
        PARCOURS.map((p) => [p.id, (v) => setDebordements((d) => (d[p.id] === v ? d : { ...d, [p.id]: v }))])
      ),
    []
  );

  const onglets = parcoursAvecFiche(projet).filter((p) => projet.parcours[p.id]?.actif);
  const ongletActif = onglet === 'verification' || onglets.some((p) => p.id === onglet) ? onglet : onglets[0]?.id;
  const controles = useMemo(() => controlerProjet(projet, debordements), [projet, debordements]);
  const nbOuverts = projet.signalements.filter((s) => s.statut === 'ouvert').length;

  const signales = useMemo(() => {
    const compte = {};
    projet.signalements.filter((s) => s.statut === 'ouvert').forEach((s) => (compte[s.cle] = (compte[s.cle] || 0) + 1));
    controles.filter((c) => c.cle).forEach((c) => (compte[c.cle] = (compte[c.cle] || 0) + 1));
    return compte;
  }, [projet.signalements, controles]);

  // ------------------------------------------------------------------
  // Relecture
  // ------------------------------------------------------------------
  const relire = useCallback(
    async (fiches, ids) => {
      const champs = [];
      const table = {};
      ids.forEach((p) =>
        champsDeFiche(p, fiches[p]).forEach((c) => {
          const id = `c${champs.length + 1}`;
          table[id] = c.cle;
          champs.push({ id, parcours: p, nature: c.nature, texte: c.texte.slice(0, 1000) });
        })
      );
      if (!champs.length) return;
      setRelecture({ statut: 'chargement' });
      try {
        const { niveau, notion } = projetRef.current;
        const data = await appelerApi('/api/relire', { method: 'POST', body: { champs, niveau, notion } });
        const nouveaux = data.signalements.map((s) => ({
          id: uid(),
          parcours: analyserCle(table[s.id]).p,
          cle: table[s.id],
          type: s.type,
          extrait: s.extrait,
          suggestion: s.suggestion,
          explication: s.explication,
          source: s.source,
          statut: 'ouvert',
        }));
        majProjet((p) => ({
          ...p,
          signalements: [...p.signalements.filter((s) => !ids.includes(s.parcours)), ...nouveaux],
        }));
        setRelecture({ statut: 'ok', sources: data.sources, avertissements: data.avertissements });
      } catch (e) {
        setRelecture({ statut: 'erreur', message: e.message });
      }
    },
    [majProjet]
  );

  // ------------------------------------------------------------------
  // Génération : un appel par parcours, en parallèle
  // ------------------------------------------------------------------
  const generer = async (seulement = null) => {
    const actuel = projetRef.current;
    const cibles = seulement ? [seulement] : PARCOURS.map((p) => p.id).filter((id) => actuel.parcours[id].actif);
    if (!cibles.length) return;
    setEtats((e) => ({
      ...(seulement ? e : {}),
      ...Object.fromEntries(cibles.map((id) => [id, { statut: 'chargement' }])),
    }));

    const base = { source: actuel.source, notion: actuel.notion, lecon: actuel.lecon, niveau: actuel.niveau };
    const nouvelles = {};
    await Promise.all(
      cibles.map(async (id) => {
        const r = actuel.parcours[id];
        const demande = { ...base, parcours: { type: id, bloom: r.bloom, etayage: r.etayage, nbItems: r.nbItems } };
        try {
          const cle = await cleCache(demande);
          let brute = seulement ? null : lireCache(cle);
          let meta = { cache: true };
          if (!brute) {
            const data = await appelerApi('/api/generer', { method: 'POST', body: demande });
            brute = data.fiche;
            meta = data.meta;
            ecrireCache(cle, brute);
          }
          const fiche = preparerFiche(brute);
          nouvelles[id] = fiche;
          majProjet((p) => ({
            ...p,
            fiches: { ...p.fiches, [id]: fiche },
            meta: { ...p.meta, [id]: { ...meta, reglage: r } },
            signalements: p.signalements.filter((s) => s.parcours !== id),
          }));
          setEtats((e) => ({ ...e, [id]: { statut: 'ok', cache: Boolean(meta.cache) } }));
        } catch (e) {
          setEtats((x) => ({ ...x, [id]: { statut: 'erreur', message: e.message } }));
        }
      })
    );

    const reussis = Object.keys(nouvelles);
    if (!reussis.length) {
      notifier('Aucune fiche n’a pu être générée. Le détail est indiqué sous le bouton de génération.', 'erreur');
      return;
    }
    if (!seulement) setOnglet(reussis[0]);
    relire({ ...actuel.fiches, ...nouvelles }, reussis);
  };

  // ------------------------------------------------------------------
  // Actions
  // ------------------------------------------------------------------
  const majFiche = (p) => (fiche) => majProjet((pr) => ({ ...pr, fiches: { ...pr.fiches, [p]: fiche } }));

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
      notifier('Fiches enregistrées dans votre bibliothèque.', 'ok');
    } catch (e) {
      notifier(e.message, 'erreur');
    }
  };

  const nouveau = () => {
    if (!window.confirm('Commencer de nouvelles fiches ? Les modifications non enregistrées seront perdues.')) return;
    effacerBrouillon();
    setProjet(projetVide());
    setEtats({});
    setRelecture({ statut: 'inactive' });
    setOnglet(null);
    router.replace('/', undefined, { shallow: true });
  };

  const demo = () => {
    majProjet((p) => ({
      ...p,
      source: EXERCICE_EXEMPLE,
      notion: NOTION_EXEMPLE,
      lecon: LECON_EXEMPLE,
      parcours: { ...p.parcours, accessible: { ...p.parcours.accessible, actif: true } },
      fiches: Object.fromEntries(Object.entries(FICHES_DEMO).map(([k, f]) => [k, preparerFiche(f)])),
      meta: { soutien: { demo: true }, defi: { demo: true }, accessible: { demo: true } },
      signalements: [],
    }));
    setOnglet('soutien');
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
  const pActif = PARCOURS.find((p) => p.id === ongletActif);
  const reglageGenere = pActif && (projet.meta?.[pActif.id]?.reglage ?? projet.parcours[pActif.id]);

  return (
    <Coque apres={<ZoneImpression projet={projet} config={impression} />}>
      <Head>
        <title>{`${titreProjet(projet)} – Différenciateur pédagogique`}</title>
      </Head>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[390px_minmax(0,1fr)]">
        <PanneauReglages projet={projet} majProjet={majProjet} onGenerer={() => generer()} enCours={enCours} etats={etats} />

        <section aria-label="Fiches générées" className="min-w-0">
          {onglets.length === 0 ? (
            <EtatVide onDemo={demo} />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-end gap-3">
                <label className="min-w-[16rem] flex-1">
                  <span className="champ__label">Nom des fiches dans la bibliothèque</span>
                  <input
                    className="saisie text-[1.05rem] font-semibold"
                    value={projet.titre}
                    placeholder={titreProjet({ ...projet, titre: '' })}
                    onChange={(e) => majProjet((p) => ({ ...p, titre: e.target.value }))}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Bouton icone={FilePlus} variante="discret" onClick={nouveau}>
                    Nouvelles fiches
                  </Bouton>
                  <Bouton icone={Download} onClick={() => telechargerJSON(exporterFiche(projet), `fiches-${slug(titreProjet(projet))}.json`)}>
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

              <div className="onglets mb-5" role="tablist" aria-label="Parcours">
                {onglets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={ongletActif === p.id}
                    className="onglet"
                    style={{ '--accent': ACCENTS[p.id] }}
                    onClick={() => setOnglet(p.id)}
                  >
                    <SymboleParcours forme={p.symbole} className="h-3 w-3" />
                    {p.nom}
                    {debordements[p.id] > 0 && <span className="pastille pastille--erreur">dépasse l’A5</span>}
                  </button>
                ))}
                <button
                  type="button"
                  role="tab"
                  aria-selected={ongletActif === 'verification'}
                  className="onglet"
                  onClick={() => setOnglet('verification')}
                >
                  Points à vérifier
                  <span className={`pastille ${nbOuverts + controles.length ? 'pastille--attention' : 'pastille--ok'}`}>
                    {relecture.statut === 'chargement' ? 'relecture…' : nbOuverts + controles.length}
                  </span>
                </button>
              </div>

              {ongletActif === 'verification' ? (
                <PanneauVerification
                  projet={projet}
                  controles={controles}
                  relecture={relecture}
                  onRelire={() => relire(projet.fiches, onglets.map((p) => p.id))}
                  onAppliquer={appliquer}
                  onIgnorer={ignorer}
                  onVoir={voir}
                />
              ) : (
                pActif && (
                  <div role="tabpanel" aria-label={`Parcours ${pActif.nom}`}>
                    <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.88rem]">
                      <span className="pastille">Niveau visé : {BLOOM.find((b) => b.id === reglageGenere.bloom)?.nom}</span>
                      <span className="pastille">Étayage {ETAYAGES.find((e) => e.id === reglageGenere.etayage)?.nom.toLowerCase()}</span>
                      <span className="pastille">{projet.fiches[pActif.id].items.length} items</span>
                      {projet.meta?.[pActif.id]?.cache && <span className="pastille">reprise du cache</span>}
                      {projet.meta?.[pActif.id]?.demo && <span className="pastille">fiche d’exemple</span>}
                      <Bouton
                        className="ml-auto"
                        taille="petit"
                        icone={RefreshCw}
                        chargement={etats[pActif.id]?.statut === 'chargement'}
                        onClick={() => generer(pActif.id)}
                      >
                        Régénérer ce parcours
                      </Bouton>
                    </div>
                    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 min-[1500px]:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
                      <div className="order-2 min-w-0 min-[1500px]:order-1">
                        <EditeurFiche
                          fiche={projet.fiches[pActif.id]}
                          parcours={pActif.id}
                          onChange={majFiche(pActif.id)}
                          signales={signales}
                        />
                      </div>
                      <div className="bureau order-1 min-w-0 p-3 sm:p-5 min-[1500px]:sticky min-[1500px]:top-4 min-[1500px]:order-2">
                        <div className="mx-auto max-w-[560px]">
                          <ApercuA5 debordement={debordements[pActif.id] || 0}>
                            <FicheA5
                              fiche={projet.fiches[pActif.id]}
                              parcours={pActif.id}
                              options={{ repere: reglagesImpression.repere, coupsDePouce: reglagesImpression.coupsDePouce }}
                            />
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

      {/* Mesure hors écran de chaque fiche, pour signaler les dépassements de la page A5. */}
      <div aria-hidden className="pointer-events-none fixed left-[-10000px] top-0 opacity-0">
        {onglets.map((p) => (
          <FicheA5
            key={p.id}
            fiche={projet.fiches[p.id]}
            parcours={p.id}
            options={{ repere: reglagesImpression.repere, coupsDePouce: reglagesImpression.coupsDePouce }}
            onDebordement={surDebordement[p.id]}
          />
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
