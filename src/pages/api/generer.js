// POST /api/generer : génère la fiche d'un parcours avec Albert.
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation, repondreErreur } from '@/lib/api';
import { chatJSON, MODELES } from '@/lib/albert';
import { FicheSchema, FICHE_JSON_SCHEMA, GenererEntree } from '@/lib/schemas';
import { systemeGeneration, utilisateurGeneration, VERSION_PROMPTS } from '@/lib/prompts';

// Une génération peut prendre 20 à 40 s, et une réparation double ce temps.
export const config = { maxDuration: 120 };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;

  const entree = GenererEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const donnees = entree.data;

  const debut = Date.now();
  try {
    const resultat = await chatJSON({
      modele: MODELES.generation,
      systeme: systemeGeneration(donnees.niveau),
      utilisateur: utilisateurGeneration(donnees),
      schema: FicheSchema,
      jsonSchema: FICHE_JSON_SCHEMA,
      nom: 'fiche_differenciee',
      temperature: Number(process.env.ALBERT_TEMPERATURE ?? 0.7),
      maxTokens: 3000,
      timeoutMs: 50000,
      cle: cleAlbert(req),
    });
    res.status(200).json({
      fiche: resultat.donnees,
      meta: {
        modele: resultat.modele,
        format: resultat.format,
        reparation: resultat.reparation,
        duree: Date.now() - debut,
        prompts: VERSION_PROMPTS,
      },
    });
  } catch (e) {
    repondreErreur(res, e);
  }
}
