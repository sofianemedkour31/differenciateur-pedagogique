// Schémas de validation (zod) et leurs équivalents JSON Schema
// envoyés à Albert pour contraindre la sortie.
import { z } from 'zod';
import { ACTION_IDS, NIVEAUX } from './pedagogie';

const chaine = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v ?? '');

const nonVide = (min, max) => z.string().trim().min(min).max(max);

// ---------------------------------------------------------------------------
// Fiche générée
// ---------------------------------------------------------------------------

export const EtapeSchema = z.object({
  action: z.enum(ACTION_IDS).catch('lire'),
  texte: nonVide(2, 240),
});

export const ItemSchema = z.object({
  enonce: nonVide(2, 400),
  reponse: nonVide(1, 400),
  coup_de_pouce: chaine(300),
  bloom: z.coerce.number().int().min(1).max(6).catch(3),
});

export const FicheSchema = z.object({
  titre: nonVide(2, 120),
  objectif: nonVide(5, 240),
  rappel: chaine(600),
  exemple: z
    .object({ enonce: nonVide(1, 300), reponse: nonVide(1, 300) })
    .nullish()
    .transform((v) => v ?? null),
  consigne: z.array(EtapeSchema).min(1).max(5),
  items: z.array(ItemSchema).min(1).max(10),
  production: z
    .object({
      consigne: nonVide(5, 400),
      lignes: z.coerce.number().int().min(1).max(10).catch(3),
    })
    .nullish()
    .transform((v) => v ?? null),
  criteres: z.array(nonVide(3, 160)).min(1).max(4),
});

const nul = { type: 'null' };
const str = { type: 'string' };

export const FICHE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['titre', 'objectif', 'rappel', 'exemple', 'consigne', 'items', 'production', 'criteres'],
  properties: {
    titre: str,
    objectif: str,
    rappel: str,
    exemple: {
      anyOf: [
        nul,
        {
          type: 'object',
          additionalProperties: false,
          required: ['enonce', 'reponse'],
          properties: { enonce: str, reponse: str },
        },
      ],
    },
    consigne: {
      type: 'array',
      minItems: 1,
      maxItems: 5,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['action', 'texte'],
        properties: { action: { type: 'string', enum: ACTION_IDS }, texte: str },
      },
    },
    items: {
      type: 'array',
      minItems: 1,
      maxItems: 10,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['enonce', 'reponse', 'coup_de_pouce', 'bloom'],
        properties: {
          enonce: str,
          reponse: str,
          coup_de_pouce: str,
          bloom: { type: 'integer', minimum: 1, maximum: 6 },
        },
      },
    },
    production: {
      anyOf: [
        nul,
        {
          type: 'object',
          additionalProperties: false,
          required: ['consigne', 'lignes'],
          properties: { consigne: str, lignes: { type: 'integer', minimum: 1, maximum: 10 } },
        },
      ],
    },
    criteres: { type: 'array', minItems: 1, maxItems: 4, items: str },
  },
};

// ---------------------------------------------------------------------------
// Relecture
// ---------------------------------------------------------------------------

export const TYPES_SIGNALEMENT = ['orthographe', 'grammaire', 'reponse', 'ambiguite', 'consigne', 'niveau'];

export const SignalementsSchema = z.object({
  signalements: z
    .array(
      z.object({
        id: nonVide(1, 40),
        type: z.enum(TYPES_SIGNALEMENT).catch('consigne'),
        extrait: chaine(300),
        suggestion: chaine(400),
        explication: chaine(400),
      })
    )
    .max(40),
});

export const SIGNALEMENTS_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['signalements'],
  properties: {
    signalements: {
      type: 'array',
      maxItems: 40,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'type', 'extrait', 'suggestion', 'explication'],
        properties: {
          id: str,
          type: { type: 'string', enum: TYPES_SIGNALEMENT },
          extrait: str,
          suggestion: str,
          explication: str,
        },
      },
    },
  },
};

// ---------------------------------------------------------------------------
// Entrées des routes API
// ---------------------------------------------------------------------------

export const GenererEntree = z.object({
  source: nonVide(10, 6000),
  notion: chaine(200),
  lecon: chaine(4000),
  niveau: z.enum(NIVEAUX).catch('CE2'),
  parcours: z.object({
    type: z.enum(['soutien', 'defi', 'accessible']),
    bloom: z.coerce.number().int().min(1).max(6),
    etayage: z.enum(['fort', 'modere', 'leger']),
    nbItems: z.coerce.number().int().min(3).max(8),
  }),
});

export const NATURES_CHAMP = [
  'titre',
  'objectif',
  'rappel',
  'exemple',
  'consigne',
  'enonce',
  'reponse',
  'aide',
  'production',
  'critere',
];

export const RelireEntree = z.object({
  niveau: z.enum(NIVEAUX).catch('CE2'),
  notion: chaine(200),
  champs: z
    .array(
      z.object({
        id: nonVide(1, 40),
        parcours: z.enum(['soutien', 'defi', 'accessible']),
        nature: z.enum(NATURES_CHAMP),
        texte: z.string().max(1000),
      })
    )
    .min(1)
    .max(250),
});
