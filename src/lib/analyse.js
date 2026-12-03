// L’analyse et son éventuelle reprise partagent un budget inférieur aux 300 s de Vercel.
import { chatJSON, MODELES } from './albert';
import { AnalyseSchema, ANALYSE_JSON_SCHEMA } from './schemas';
import { systemeAnalyse, utilisateurAnalyse } from './prompts';

const BUDGET_TOTAL = 270000;
const ERREURS_CLE = new Set(['ALBERT_KEY_MISSING', 'ALBERT_KEY_REJECTED']);

export async function analyserExercice(donnees, cle) {
  const debut = Date.now();
  const demande = {
    systeme: systemeAnalyse(donnees.niveau), utilisateur: utilisateurAnalyse(donnees),
    schema: AnalyseSchema, jsonSchema: ANALYSE_JSON_SCHEMA, nom: 'analyse_didactique',
    temperature: 0.3, maxTokens: 6500, cle,
  };
  try {
    const r = await chatJSON({ ...demande, modele: MODELES.raisonnement, effort: 'medium',
      timeoutMs: 180000, budgetMs: 190000 });
    return { ...r, reprise: false };
  } catch (e) {
    const modeleSecours = process.env.ALBERT_MODEL_ANALYSE_SECOURS || MODELES.generation;
    const reste = BUDGET_TOTAL - (Date.now() - debut) - 5000;
    if (e.name !== 'AlbertError' || ERREURS_CLE.has(e.code) || ![502, 503, 504].includes(e.status)
      || modeleSecours === MODELES.raisonnement || reste < 20000) throw e;
    // Jamais de nouvelle tentative pour une clé absente/refusée ou un quota dépassé.
    console.warn('[analyse] reprise', e.code, 'modele', modeleSecours);
    const budget = Math.min(110000, reste);
    const r = await chatJSON({ ...demande, modele: modeleSecours, effort: null,
      timeoutMs: budget, budgetMs: budget });
    return { ...r, reprise: true };
  }
}
