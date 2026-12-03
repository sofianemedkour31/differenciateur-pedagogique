// POST /api/relire : étape 5, relecture finale. Ne modifie rien : renvoie des signalements localisés.
// - le petit modèle vérifie l'orthographe et la grammaire ;
// - le modèle qui raisonne vérifie les réponses attendues, les ambiguïtés et les consignes ;
// - Grammalecte, s'il est configuré, complète l'orthographe.
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation } from '@/lib/api';
import { chatJSON, MODELES } from '@/lib/albert';
import { grammalecteConfigure, verifierChamps } from '@/lib/grammalecte';
import { RelireEntree, SignalementsSchema, SIGNALEMENTS_JSON_SCHEMA } from '@/lib/schemas';
import { systemeRelecture, utilisateurOrthographe, utilisateurVerification } from '@/lib/prompts';

export const config = { maxDuration: 300 };

const TYPES_ORTHOGRAPHE = ['orthographe', 'grammaire', 'niveau'];
const TYPES_FOND = ['reponse', 'ambiguite', 'consigne'];

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;
  const entree = RelireEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const { champs, niveau, notion, objectif } = entree.data;
  const texteParId = new Map(champs.map((c) => [c.id, c.texte]));
  const cle = cleAlbert(req);
  const sansCle = Promise.reject(new Error('aucune clé Albert disponible'));
  sansCle.catch(() => {});

  const appel = (modele, utilisateur, effort, maxTokens) =>
    cle
      ? chatJSON({
          modele,
          systeme: systemeRelecture(niveau),
          utilisateur,
          schema: SignalementsSchema,
          jsonSchema: SIGNALEMENTS_JSON_SCHEMA,
          nom: 'relecture',
          temperature: 0.1,
          maxTokens,
          timeoutMs: 180000,
          budgetMs: 250000,
          effort,
          cle,
        })
      : sansCle;

  const [orthographe, fond, grammalecte] = await Promise.allSettled([
    appel(MODELES.relecture, utilisateurOrthographe({ champs, niveau, notion, objectif }), null, 2500),
    appel(MODELES.raisonnement, utilisateurVerification({ champs, niveau, notion, objectif }), 'medium', 9000),
    verifierChamps(champs),
  ]);

  const signalements = [];
  const dejaVus = new Set();
  const ajouter = (s) => {
    const texte = texteParId.get(s.id);
    if (texte === undefined) return; // identifiant inventé par le modèle
    const extrait = s.extrait && texte.includes(s.extrait) ? s.extrait : '';
    const cleUnique = `${s.id}|${s.type}|${extrait || s.explication}`;
    if (dejaVus.has(cleUnique)) return;
    dejaVus.add(cleUnique);
    signalements.push({ ...s, extrait, suggestion: extrait ? s.suggestion : '' });
  };

  if (fond.status === 'fulfilled') {
    fond.value.donnees.signalements.filter((s) => TYPES_FOND.includes(s.type)).forEach((s) => ajouter({ ...s, source: 'verification' }));
  }
  if (orthographe.status === 'fulfilled') {
    orthographe.value.donnees.signalements
      .filter((s) => TYPES_ORTHOGRAPHE.includes(s.type))
      .forEach((s) => ajouter({ ...s, source: 'orthographe' }));
  }
  if (grammalecte.status === 'fulfilled') grammalecte.value.forEach(ajouter);

  const avertissements = [];
  if (fond.status === 'rejected') avertissements.push(`La vérification des réponses n’a pas abouti : ${fond.reason?.message ?? 'erreur inconnue'}.`);
  if (orthographe.status === 'rejected') avertissements.push(`La relecture orthographique n’a pas abouti : ${orthographe.reason?.message ?? 'erreur inconnue'}.`);

  res.status(200).json({
    signalements,
    sources: { verification: fond.status === 'fulfilled', orthographe: orthographe.status === 'fulfilled', grammalecte: grammalecteConfigure() },
    avertissements,
  });
}
