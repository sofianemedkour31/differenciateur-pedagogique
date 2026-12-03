import { z } from 'zod';
import { ACTION_IDS, NIVEAUX, ORDRE_DOCUMENTS, PARCOURS, TACHE_IDS } from './pedagogie';
import { migrerProjet, preparerFiche, projetVide } from './projet';
import { AnalyseClient, CritiqueSchema, CAS_CORPUS } from './schemas';

// Une séance en cours d’édition peut comporter des champs laissés vides.
const texte = z.string().max(10000);
const ids = PARCOURS.map((p) => p.id);
const fiche = z.object({
  titre: texte, objectif: texte.default(''), rappel: texte.default(''),
  exemple: z.object({ enonce: texte, reponse: texte }).nullable().default(null),
  consigne: z.array(z.object({ action: z.enum(ACTION_IDS), texte })).max(8),
  items: z.array(z.object({
    enonce: texte, reponse: texte, coup_de_pouce: texte.default(''),
    tache: z.enum(TACHE_IDS).optional(), alerte: texte.optional(),
    parcours: z.enum(ids).optional(), erreur_revelatrice: texte.optional(),
    bloom: z.number().int().min(1).max(6).optional(), bloom_verifie: z.number().int().min(1).max(6).optional(),
  })).max(12),
  production: z.object({ consigne: texte, lignes: z.number().int().min(1).max(10) }).nullable().default(null),
  plus_loin: z.object({ enonce: texte, reponse: texte }).nullable().default(null),
  reprise: z.object({ conseil: texte, exemple_enonce: texte, exemple_reponse: texte }).nullable().default(null),
  criteres: z.array(texte).max(6), regle_decision: texte.optional(),
});
const reglage = z.object({ actif: z.boolean(), adapte: z.boolean().default(false), nbItems: z.number().int().min(3).max(8) });
const analyse = AnalyseClient.extend({
  objectif_eleve: texte, regle: texte,
  corpus: z.array(z.object({ entree: texte, sortie: texte, cas: z.enum(CAS_CORPUS), frequence: z.enum(['frequent', 'rare']), remarque: texte })).max(24),
  erreurs: z.array(z.object({ erreur: texte, exemple: texte, revele: texte, remediation: texte, parcours: z.enum(ids) })).max(6),
  plans: z.array(z.object({ parcours: z.enum(ids), intention: texte, contexte: texte, exceptions: texte, tache: texte, etayage: texte })).max(3),
});
const critique = CritiqueSchema.omit({ raisonnement: true }).extend({
  revises: z.array(z.enum(ids)).max(3).optional(),
  remplaces: z.object(Object.fromEntries(ids.map((id) => [id, z.array(z.number().int().min(1).max(12)).max(12).optional()]))).optional(),
  comptesRendus: z.object(Object.fromEntries(ids.map((id) => [id, texte.optional()]))).optional(),
  date: z.string().nullable().optional(),
});
const journal = z.array(z.object({
  etape: z.enum(['analyse', 'redaction', 'critique', 'correction', 'adaptation', 'revision', 'relecture']),
  statut: z.enum(['en_cours', 'ok', 'erreur', 'saute']), detail: texte, duree: z.number().nonnegative().optional(),
})).max(100);
const commun = {
  titre: texte.default(''), source: texte.default(''), notion: texte.default(''),
  lecon: texte.default(''), niveau: z.enum(NIVEAUX).default('CE2'), mode: z.enum(['approfondie', 'rapide']).default('approfondie'),
};
const schema = z.object({
  ...commun, version: z.literal(5).default(5), objectif: texte.default(''), competence: texte.default(''), perimetre: texte.default(''),
  parcours: z.object(Object.fromEntries(ids.map((id) => [id, reglage.optional()]))).optional(),
  options: z.object({ positionnement: z.boolean(), passerelles: z.boolean(), references: z.boolean() }).optional(),
  fiches: z.object(Object.fromEntries(ORDRE_DOCUMENTS.map((id) => [id, fiche.nullable().optional()]))),
  analyse: analyse.nullable().default(null), critique: critique.nullable().default(null), journal: journal.default([]),
  historiqueV4: z.object({ analyse: z.object({}).passthrough().nullable(), critique: z.object({}).passthrough().nullable(), journal }).optional(),
});
const anciensIds = ['soutien', 'defi', 'accessible'];
const ancien = z.object({
  ...commun, version: z.number().int().min(1).max(4).optional(),
  parcours: z.object(Object.fromEntries(anciensIds.map((id) => [id, z.object({
    actif: z.boolean(), bloom: z.number().int().min(1).max(6), etayage: z.enum(['fort', 'modere', 'leger']), nbItems: z.number().int().min(3).max(8),
  }).optional()]))).optional(),
  fiches: z.object(Object.fromEntries(anciensIds.map((id) => [id, fiche.nullable().optional()]))),
  analyse: z.object({ objectif: texte.optional() }).passthrough().nullable().optional(),
  critique: z.object({ parcours: z.array(z.object({}).passthrough()).max(3) }).passthrough().nullable().optional(),
  journal: journal.optional(),
});

export function validerProjetImporte(projet) {
  const estAncien = projet?.version < 5 || anciensIds.some((id) => projet?.fiches?.[id]);
  const resultat = (estAncien ? ancien : schema).safeParse(projet);
  if (!resultat.success || !Object.values(resultat.data.fiches).some(Boolean)) {
    throw new Error('Ce fichier contient une fiche invalide. La bibliothèque n’a pas été modifiée.');
  }
  const donnees = migrerProjet(resultat.data);
  const base = projetVide();
  return {
    ...base, ...donnees, parcours: { ...base.parcours, ...donnees.parcours },
    fiches: Object.fromEntries(Object.entries(donnees.fiches).filter(([, f]) => f).map(([id, f]) => [id, preparerFiche(f)])),
  };
}
