// POST /api/relire : relecture des fiches par un petit modèle Albert
// et, si configuré, par un serveur Grammalecte. Ne modifie rien : renvoie des signalements.
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation } from '@/lib/api';
import { chatJSON, MODELES } from '@/lib/albert';
import { grammalecteConfigure, verifierChamps } from '@/lib/grammalecte';
import { RelireEntree, SignalementsSchema, SIGNALEMENTS_JSON_SCHEMA } from '@/lib/schemas';
import { systemeRelecture, utilisateurRelecture } from '@/lib/prompts';

export const config = { maxDuration: 90 };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;

  const entree = RelireEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const { champs, niveau, notion } = entree.data;
  const texteParId = new Map(champs.map((c) => [c.id, c.texte]));
  const cle = cleAlbert(req);

  const [ia, grammalecte] = await Promise.allSettled([
    cle
      ? chatJSON({
          modele: MODELES.relecture,
          systeme: systemeRelecture(niveau),
          utilisateur: utilisateurRelecture({ champs, niveau, notion }),
          schema: SignalementsSchema,
          jsonSchema: SIGNALEMENTS_JSON_SCHEMA,
          nom: 'relecture',
          temperature: 0.1,
          maxTokens: 2500,
          timeoutMs: 45000,
          cle,
        })
      : Promise.reject(new Error('aucune clé Albert disponible')),
    verifierChamps(champs),
  ]);

  const signalements = [];
  const dejaVus = new Set();
  const ajouter = (s) => {
    const texte = texteParId.get(s.id);
    if (texte === undefined) return; // identifiant inventé par le modèle
    // Un extrait introuvable ne peut pas être appliqué automatiquement : on le garde comme remarque.
    const extrait = s.extrait && texte.includes(s.extrait) ? s.extrait : '';
    const cle = `${s.id}|${s.type}|${extrait || s.explication}`;
    if (dejaVus.has(cle)) return;
    dejaVus.add(cle);
    signalements.push({ ...s, extrait, suggestion: extrait ? s.suggestion : '' });
  };

  if (ia.status === 'fulfilled') {
    ia.value.donnees.signalements.forEach((s) => ajouter({ ...s, source: 'albert' }));
  }
  if (grammalecte.status === 'fulfilled') grammalecte.value.forEach(ajouter);

  const avertissements = [];
  if (ia.status === 'rejected') {
    avertissements.push(`La relecture par Albert n’a pas abouti : ${ia.reason?.message ?? 'erreur inconnue'}.`);
  }

  res.status(200).json({
    signalements,
    sources: { albert: ia.status === 'fulfilled', grammalecte: grammalecteConfigure() },
    avertissements,
  });
}
