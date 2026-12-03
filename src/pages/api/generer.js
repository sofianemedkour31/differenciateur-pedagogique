// POST /api/generer : étape 2, rédaction de la fiche d'un parcours à partir de l'analyse.
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation, repondreErreur } from '@/lib/api';
import { chatJSON, MODELES } from '@/lib/albert';
import { FicheSchema, FICHE_JSON_SCHEMA, GenererEntree } from '@/lib/schemas';
import { systemeGeneration, utilisateurGeneration, VERSION_PROMPTS } from '@/lib/prompts';

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;
  const entree = GenererEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const donnees = entree.data;
  const debut = Date.now();
  try {
    const r = await chatJSON({
      modele: MODELES.generation,
      systeme: systemeGeneration(donnees.niveau),
      utilisateur: utilisateurGeneration(donnees),
      schema: FicheSchema,
      jsonSchema: FICHE_JSON_SCHEMA,
      nom: 'fiche_differenciee',
      temperature: Number(process.env.ALBERT_TEMPERATURE ?? 0.7),
      maxTokens: 10000,
      timeoutMs: 180000,
      budgetMs: 270000,
      effort: 'medium',
      cle: cleAlbert(req),
    });
    const { raisonnement, ...fiche } = r.donnees;
    res.status(200).json({
      fiche,
      meta: {
        modele: r.modele,
        format: r.format,
        reflexion: r.reflexion,
        brouillon: raisonnement.length,
        reparation: r.reparation,
        duree: Date.now() - debut,
        prompts: VERSION_PROMPTS,
      },
    });
  } catch (e) {
    repondreErreur(res, e);
  }
}
