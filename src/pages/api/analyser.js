// POST /api/analyser : étape 1, analyse didactique commune à tous les parcours.
// Analyse concise, avec une reprise bornée sur un autre modèle en cas d’indisponibilité.
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation, repondreErreur } from '@/lib/api';
import { AlbertError } from '@/lib/albert';
import { analyserExercice } from '@/lib/analyse';
import { AnalyserEntree } from '@/lib/schemas';
import { VERSION_PROMPTS } from '@/lib/prompts';

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;
  const entree = AnalyserEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const donnees = entree.data;
  const debut = Date.now();
  console.info('[analyse] début', donnees.portee ?? 'complete');
  try {
    const r = await analyserExercice(donnees, cleAlbert(req));
    if (donnees.portee === 'plan' && (r.donnees.plans.length !== 1 || r.donnees.plans[0].parcours !== donnees.parcours[0].type)) {
      throw new AlbertError('Le plan demandé est absent ou incorrect. Cette sous-étape peut être relancée.', { code: 'ANALYSE_INCOMPLETE' });
    }
    const { raisonnement, ...analyse } = r.donnees;
    console.info('[analyse] fin', donnees.portee ?? 'complete', 'durée', Date.now() - debut, 'modèle', r.modele);
    res.status(200).json({
      analyse,
      meta: { modele: r.modele, reflexion: r.reflexion, reprise: r.reprise, brouillon: raisonnement.length, duree: Date.now() - debut, prompts: VERSION_PROMPTS },
    });
  } catch (e) {
    repondreErreur(res, e);
  }
}
