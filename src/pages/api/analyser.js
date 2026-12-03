// POST /api/analyser : étape 1, analyse didactique commune à tous les parcours.
// Confiée au modèle qui raisonne, avec un effort de raisonnement élevé.
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation, repondreErreur } from '@/lib/api';
import { chatJSON, MODELES } from '@/lib/albert';
import { AnalyserEntree, AnalyseSchema, ANALYSE_JSON_SCHEMA } from '@/lib/schemas';
import { systemeAnalyse, utilisateurAnalyse, VERSION_PROMPTS } from '@/lib/prompts';

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;
  const entree = AnalyserEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const donnees = entree.data;
  const debut = Date.now();
  try {
    const r = await chatJSON({
      modele: MODELES.raisonnement,
      systeme: systemeAnalyse(donnees.niveau),
      utilisateur: utilisateurAnalyse(donnees),
      schema: AnalyseSchema,
      jsonSchema: ANALYSE_JSON_SCHEMA,
      nom: 'analyse_didactique',
      temperature: 0.4,
      maxTokens: 12000,
      timeoutMs: 120000,
      budgetMs: 270000,
      effort: 'high',
      cle: cleAlbert(req),
    });
    const { raisonnement, ...analyse } = r.donnees;
    res.status(200).json({
      analyse,
      meta: { modele: r.modele, reflexion: r.reflexion, brouillon: raisonnement.length, duree: Date.now() - debut, prompts: VERSION_PROMPTS },
    });
  } catch (e) {
    repondreErreur(res, e);
  }
}
