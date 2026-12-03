import { z } from 'zod';
import { ACTION_IDS, NIVEAUX, PARCOURS } from './pedagogie';
import { preparerFiche, projetVide } from './projet';
import { AnalyseClient, CritiqueSchema, CAS_CORPUS } from './schemas';

// Les champs vides sont autorisés : une fiche exportée peut être en cours d’édition.
const texte = z.string().max(10000);
const fiche = z.object({
  titre: texte, objectif: texte, rappel: texte.default(''),
  exemple: z.object({ enonce: texte, reponse: texte }).nullable().default(null),
  consigne: z.array(z.object({ action: z.enum(ACTION_IDS), texte })).max(5),
  items: z.array(z.object({
    enonce: texte, reponse: texte, coup_de_pouce: texte.default(''),
    bloom: z.number().int().min(1).max(6),
    bloom_verifie: z.number().int().min(1).max(6).optional(),
  })).max(10),
  production: z.object({ consigne: texte, lignes: z.number().int().min(1).max(10) }).nullable().default(null),
  criteres: z.array(texte).max(4),
});
const reglage = z.object({
  actif: z.boolean(), bloom: z.number().int().min(1).max(6),
  etayage: z.enum(['fort', 'modere', 'leger']), nbItems: z.number().int().min(3).max(8),
});
const ids = PARCOURS.map((p) => p.id);
const analyse = AnalyseClient.extend({
  notion: texte, objectif: texte, regle: texte,
  corpus: z.array(z.object({ entree: texte, sortie: texte, cas: z.enum(CAS_CORPUS), remarque: texte })).max(24),
  plans: z.array(z.object({ parcours: z.enum(ids), intention: texte, etayage: texte, types_items: z.array(texte).max(5) })).max(3),
});
const critique = CritiqueSchema.omit({ raisonnement: true }).extend({
  revises: z.array(z.enum(ids)).max(3).default([]),
  comptesRendus: z.object(Object.fromEntries(ids.map((id) => [id, texte.optional()]))).default({}),
  date: z.string().nullable().optional(),
});
const journal = z.array(z.object({
  etape: z.enum(['analyse', 'redaction', 'critique', 'revision', 'relecture']),
  statut: z.enum(['en_cours', 'ok', 'erreur', 'saute']), detail: texte,
  duree: z.number().nonnegative().optional(),
})).max(100);
const schema = z.object({
  titre: texte.default(''), source: texte.default(''), notion: texte.default(''),
  lecon: texte.default(''), niveau: z.enum(NIVEAUX).default('CE2'),
  parcours: z.object(Object.fromEntries(PARCOURS.map((p) => [p.id, reglage.optional()]))).optional(),
  fiches: z.object(Object.fromEntries(PARCOURS.map((p) => [p.id, fiche.nullable().optional()]))),
  mode: z.enum(['approfondie', 'rapide']).default('approfondie'),
  analyse: analyse.nullable().default(null),
  critique: critique.nullable().default(null),
  journal: journal.default([]),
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
