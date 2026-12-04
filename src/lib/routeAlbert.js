// Fabrique commune des routes « une étape = un appel à Albert ».
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation, repondreErreur } from '@/lib/api';
import { chatJSON } from '@/lib/albert';

export function routeAlbert({ entree, preparer, apres }) {
  return async function handler(req, res) {
    if (refuserMethode(req, res, ['POST'])) return;
    if (refuserAcces(req, res)) return;
    const verifiee = entree.safeParse(req.body);
    if (!verifiee.success) return erreurValidation(res, verifiee.error);
    const donnees = verifiee.data;
    const debut = Date.now();
    console.info('[étape] début', req.url ?? 'route', donnees.portee ?? 'complete');
    try {
      const appel = preparer(donnees);
      if (appel.refus) return res.status(400).json({ erreur: appel.refus });
      const r = await chatJSON({ timeoutMs: 180000, budgetMs: 270000, ...appel, cle: cleAlbert(req) });
      const { raisonnement = '', ...resultat } = r.donnees;
      const meta = { modele: r.modele, format: r.format, reflexion: r.reflexion, reparation: r.reparation, brouillon: raisonnement.length, duree: Date.now() - debut };
      const sortie = apres(resultat, { donnees, meta, raisonnement });
      console.info('[étape] fin', req.url ?? 'route', donnees.portee ?? 'complete', 'durée', meta.duree, 'modèle', meta.modele);
      res.status(200).json(sortie);
    } catch (e) {
      repondreErreur(res, e);
    }
  };
}
