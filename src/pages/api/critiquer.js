// POST /api/critiquer : étape 3, critique croisée de toutes les fiches par un autre modèle
// que le rédacteur, selon une grille (justesse, objectif, Bloom, étayage, FALC, progression…).
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation, repondreErreur } from '@/lib/api';
import { AlbertError, chatJSON, MODELES } from '@/lib/albert';
import { validerCritique } from '@/lib/critique';
import { CritiquerEntree, CritiqueSchema, CRITIQUE_JSON_SCHEMA } from '@/lib/schemas';
import { systemeCritique, utilisateurCritique, utilisateurComparaison } from '@/lib/prompts';

export const config = { maxDuration: 300, api: { bodyParser: { sizeLimit: '1mb' } } };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;
  const entree = CritiquerEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const donnees = entree.data;
  const presents = donnees.reglages.filter((r) => donnees.fiches[r.type]).map((r) => r.type);
  if (!presents.length) return res.status(400).json({ erreur: 'Aucune fiche à examiner.' });
  if (donnees.portee === 'parcours' && presents.length !== 1) return res.status(400).json({ erreur: 'Un seul parcours est attendu pour cet examen.' });

  const debut = Date.now();
  try {
    if (MODELES.raisonnement === MODELES.generation) {
      throw new AlbertError('Le critique doit utiliser un modèle différent du rédacteur. Vérifiez les modèles configurés.', { code: 'CRITIQUE_MODEL_REQUIRED' });
    }
    const r = await chatJSON({
      modele: MODELES.raisonnement,
      systeme: systemeCritique(donnees.niveau),
      utilisateur: donnees.portee === 'comparaison' ? utilisateurComparaison(donnees) : utilisateurCritique(donnees),
      schema: CritiqueSchema,
      jsonSchema: CRITIQUE_JSON_SCHEMA,
      nom: donnees.portee === 'comparaison' ? 'comparaison_pedagogique' : 'critique_pedagogique',
      temperature: 0.2,
      maxTokens: 14000,
      timeoutMs: 260000,
      budgetMs: 280000,
      effort: 'high',
      reflexionObligatoire: true,
      cle: cleAlbert(req),
    });
    const { raisonnement, ...examen } = r.donnees;
    const critique = validerCritique(examen, donnees);
    res.status(200).json({
      critique,
      meta: { modele: r.modele, reflexion: r.reflexion, brouillon: raisonnement.length, duree: Date.now() - debut },
    });
  } catch (e) {
    repondreErreur(res, e);
  }
}
