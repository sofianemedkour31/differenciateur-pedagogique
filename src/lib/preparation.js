// Analyse et révision réparties en sous-étapes reprenables dans le navigateur.
// Aucun secret ni raisonnement brut n'est enregistré : seules les sorties validées.
import { appelerApi } from './client';
import { cleCache, lireCache, ecrireCache } from './cache';
import { AnalyseSchema, AnalyseFondSchema, AnalyseCorpusSchema, AnalysePlanSchema, FicheClient } from './schemas';
import { parcoursParId } from './pedagogie';

async function appelReprenable(url, body, verifier) {
  const cle = await cleCache({ sousEtape: url, body });
  const cache = lireCache(cle);
  if (cache) {
    try { verifier(cache); return { ...cache, depuisReprise: true }; } catch { /* Ancien résultat incomplet : nouvel appel. */ }
  }
  const data = await appelerApi(url, { method: 'POST', body, timeoutMs: 300000 });
  verifier(data);
  ecrireCache(cle, data);
  return data;
}

export async function analyserParEtapes(contexte, reglages, onProgression) {
  const metadonnees = [];
  const appel = async (portee, parcours, analyse, schema, detail) => {
    onProgression?.(detail);
    const r = await appelReprenable('/api/analyser', { ...contexte, parcours, portee, ...(analyse ? { analyse } : {}) }, (r) => {
      schema.parse(r.analyse);
      if (portee === 'plan' && (r.analyse.plans.length !== 1 || r.analyse.plans[0].parcours !== parcours[0].type)) throw new Error('Plan de parcours incomplet.');
    });
    metadonnees.push(r.meta ?? {});
    return r.analyse;
  };
  const fond = await appel('fond', reglages, null, AnalyseFondSchema, '1. Règle, périmètre et erreurs typiques. Les sous-étapes validées sont conservées.');
  const base = { ...fond, corpus: [], plans: [] };
  const corpus = (await appel('corpus', reglages, base, AnalyseCorpusSchema, '2. Vérification du corpus d’exemples. La règle est conservée.')).corpus;
  const plans = [];
  for (const [i, r] of reglages.entries()) {
    const p = await appel('plan', [r], { ...base, corpus }, AnalysePlanSchema,
      `3. Plan de ${parcoursParId(r.type).nom} (${i + 1}/${reglages.length}). Règle et corpus conservés.`);
    plans.push(p.plans[0]);
  }
  const { raisonnement: _r, ...analyse } = AnalyseSchema.parse({ ...base, corpus, plans });
  return { analyse, meta: { reprise: metadonnees.some((m) => m.reprise), sousEtapes: metadonnees.length } };
}

export async function reviserParEtapes(donnees, onFiche, onProgression, interruption) {
  const { fiche: initiale, ...intention } = donnees;
  const cle = await cleCache({ repriseRevision: intention });
  const precedent = lireCache(cle);
  const compatible = precedent && JSON.stringify(FicheClient.parse(precedent.fiche)) === JSON.stringify(FicheClient.parse(initiale))
    && Number.isInteger(precedent.prochaine) && precedent.prochaine >= 0;
  let fiche = initiale;
  let prochaine = compatible ? precedent.prochaine : 0;
  const comptes = compatible ? [...precedent.comptes] : [];
  const taches = [{ portee: 'cadre' }];
  for (let n = 1; n <= initiale.items.length; n += 2) {
    taches.push({ portee: 'items', numeros: Array.from({ length: Math.min(2, initiale.items.length - n + 1) }, (_, i) => n + i) });
  }
  for (let i = prochaine; i < taches.length; i++) {
    const arret = interruption?.();
    if (arret) throw new Error(`Correction suspendue après une erreur Albert : ${arret}`);
    const t = taches[i];
    onProgression?.(t.portee === 'cadre' ? 'Correction du cadre : consignes, rappel et passerelles.'
      : `Vérification et correction des items ${t.numeros.join(' et ')} sur ${initiale.items.length}.`);
    const r = await appelReprenable('/api/reviser', { ...donnees, fiche, ...t }, (r) => { FicheClient.parse(r.fiche); });
    fiche = r.fiche;
    if (r.compteRendu) comptes.push(r.compteRendu);
    prochaine = i + 1;
    ecrireCache(cle, { fiche, prochaine, comptes });
    await onFiche?.(fiche);
  }
  return { fiche, compteRendu: comptes.join('\n').slice(0, 10000) };
}
