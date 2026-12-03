import { z } from 'zod';
import { ACTION_IDS, NIVEAUX, PARCOURS } from './pedagogie';
import { preparerFiche, projetVide } from './projet';

// Les champs vides sont autorisés : une fiche exportée peut être en cours d’édition.
const texte = z.string().max(10000);
const fiche = z.object({
  titre: texte, objectif: texte, rappel: texte.default(''),
  exemple: z.object({ enonce: texte, reponse: texte }).nullable().default(null),
  consigne: z.array(z.object({ action: z.enum(ACTION_IDS), texte })).max(5),
  items: z.array(z.object({
    enonce: texte, reponse: texte, coup_de_pouce: texte.default(''),
    bloom: z.number().int().min(1).max(6),
  })).max(10),
  production: z.object({ consigne: texte, lignes: z.number().int().min(1).max(10) }).nullable().default(null),
  criteres: z.array(texte).max(4),
});
const reglage = z.object({
  actif: z.boolean(), bloom: z.number().int().min(1).max(6),
  etayage: z.enum(['fort', 'modere', 'leger']), nbItems: z.number().int().min(3).max(8),
});
const schema = z.object({
  titre: texte.default(''), source: texte.default(''), notion: texte.default(''),
  lecon: texte.default(''), niveau: z.enum(NIVEAUX).default('CE2'),
  parcours: z.object(Object.fromEntries(PARCOURS.map((p) => [p.id, reglage.optional()]))).optional(),
  fiches: z.object(Object.fromEntries(PARCOURS.map((p) => [p.id, fiche.nullable().optional()]))),
});

export function validerProjetImporte(projet) {
  const resultat = schema.safeParse(projet);
  if (!resultat.success || !Object.values(resultat.data.fiches).some(Boolean)) {
    throw new Error('Ce fichier contient une fiche invalide. La bibliothèque n’a pas été modifiée.');
  }
  const donnees = resultat.data;
  const base = projetVide();
  return {
    ...base, ...donnees,
    parcours: { ...base.parcours, ...donnees.parcours },
    fiches: Object.fromEntries(PARCOURS.map((p) => [p.id, preparerFiche(donnees.fiches[p.id])])),
  };
}
