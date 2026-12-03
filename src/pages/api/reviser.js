// POST /api/reviser : étape 4, révision d'une fiche d'après les problèmes relevés par la critique.
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation, repondreErreur } from '@/lib/api';
import { chatJSON, MODELES } from '@/lib/albert';
import { FicheSchema, FICHE_JSON_SCHEMA, ReviserEntree } from '@/lib/schemas';
import { systemeGeneration, utilisateurRevision } from '@/lib/prompts';

export const config = { maxDuration: 300, api: { bodyParser: { sizeLimit: '1mb' } } };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;
  const entree = ReviserEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const donnees = entree.data;
  const debut = Date.now();
  try {
    const r = await chatJSON({
      modele: MODELES.generation,
      systeme: systemeGeneration(donnees.niveau),
      utilisateur: utilisateurRevision(donnees),
      schema: FicheSchema,
      jsonSchema: FICHE_JSON_SCHEMA,
      nom: 'fiche_revisee',
      temperature: 0.4,
      maxTokens: 10000,
      timeoutMs: 120000,
      budgetMs: 270000,
      effort: 'medium',
      cle: cleAlbert(req),
    });
    const { raisonnement, ...fiche } = r.donnees;
    res.status(200).json({
      fiche,
      // Le compte rendu de révision est montré à l'enseignant dans le journal.
      compteRendu: raisonnement.slice(0, 2000),
      meta: { modele: r.modele, reflexion: r.reflexion, duree: Date.now() - debut },
    });
  } catch (e) {
    repondreErreur(res, e);
  }
}
