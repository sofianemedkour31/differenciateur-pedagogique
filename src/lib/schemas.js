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
const listeTextes = (max, longueur = 240) =>
  z
    .array(z.string().trim().max(longueur))
    .max(max)
    .nullish()
    .transform((v) => (v ?? []).filter(Boolean));
const booleen = z.union([z.boolean(), z.string()]).transform((v) => v === true || v === 'true' || v === 'oui');
const PARCOURS_IDS = ['soutien', 'defi', 'accessible'];

// Aides pour écrire les JSON Schema « stricts » (tous les champs requis, rien en plus).
const str = { type: 'string' };
const int = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const enumeration = (valeurs) => ({ type: 'string', enum: valeurs });
const tableau = (items, maxItems, minItems = 0) => ({ type: 'array', items, maxItems, ...(minItems ? { minItems } : {}) });
const objet = (properties) => ({
  type: 'object',
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});
const nullable = (schema) => ({ anyOf: [{ type: 'null' }, schema] });

// ---------------------------------------------------------------------------
// 1. Analyse didactique (commune à tous les parcours)
// ---------------------------------------------------------------------------

export const CAS_CORPUS = ['regulier', 'exception', 'piege'];

export const AnalyseSchema = z.object({
  raisonnement: chaine(6000),
  notion: nonVide(2, 120),
  objectif: nonVide(5, 240),
  regle: nonVide(5, 800),
  exceptions: listeTextes(8, 200),
  prerequis: listeTextes(5),
  erreurs_previsibles: listeTextes(6),
  corpus: z
    .array(
      z.object({
        entree: nonVide(1, 120),
        sortie: nonVide(1, 200),
        cas: z.enum(CAS_CORPUS).catch('regulier'),
        remarque: chaine(200),
      })
    )
    .min(4)
    .max(24),
  plans: z
    .array(
      z.object({
        parcours: z.enum(PARCOURS_IDS),
        intention: nonVide(5, 400),
        types_items: listeTextes(5, 160),
        etayage: nonVide(3, 400),
      })
    )
    .max(3),
  vigilance: listeTextes(5),
});

/** Analyse telle que l'enseignant la voit et la modifie (sans le raisonnement brut). */
export const AnalyseClient = AnalyseSchema.omit({ raisonnement: true }).extend({
  corpus: z.array(AnalyseSchema.shape.corpus.element).max(24),
});

export const ANALYSE_JSON_SCHEMA = objet({
  raisonnement: str,
  notion: str,
  objectif: str,
  regle: str,
  exceptions: tableau(str, 8),
  prerequis: tableau(str, 5),
  erreurs_previsibles: tableau(str, 6),
  corpus: tableau(objet({ entree: str, sortie: str, cas: enumeration(CAS_CORPUS), remarque: str }), 24, 4),
  plans: tableau(objet({ parcours: enumeration(PARCOURS_IDS), intention: str, types_items: tableau(str, 5), etayage: str }), 3),
  vigilance: tableau(str, 5),
});

// ---------------------------------------------------------------------------
// 2. Fiche (rédaction et révision)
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
  // Brouillon de réflexion écrit avant la fiche ; retiré avant l'envoi au navigateur.
  raisonnement: chaine(6000),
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

export const FICHE_JSON_SCHEMA = objet({
  raisonnement: str,
  titre: str,
  objectif: str,
  rappel: str,
  exemple: nullable(objet({ enonce: str, reponse: str })),
  consigne: tableau(objet({ action: enumeration(ACTION_IDS), texte: str }), 5, 1),
  items: tableau(objet({ enonce: str, reponse: str, coup_de_pouce: str, bloom: int(1, 6) }), 10, 1),
  production: nullable(objet({ consigne: str, lignes: int(1, 10) })),
  criteres: tableau(str, 4, 1),
});

/** Fiche reçue du navigateur (éventuellement modifiée par l'enseignant) : contrôles souples. */
export const FicheClient = z.object({
  titre: z.string().max(200),
  objectif: z.string().max(400),
  rappel: z.string().max(1000).nullish(),
  exemple: z.object({ enonce: z.string().max(400), reponse: z.string().max(400) }).nullish(),
  consigne: z.array(z.object({ action: z.string().max(20), texte: z.string().max(400) })).max(8),
  items: z
    .array(
      z.object({
        enonce: z.string().max(600),
        reponse: z.string().max(600),
        coup_de_pouce: z.string().max(400).nullish(),
        bloom: z.coerce.number().int().min(1).max(6).catch(3),
      })
    )
    .max(12),
  production: z.object({ consigne: z.string().max(600), lignes: z.coerce.number() }).nullish(),
  criteres: z.array(z.string().max(300)).max(6),
});

// ---------------------------------------------------------------------------
// 3. Critique croisée
// ---------------------------------------------------------------------------

export const GRAVITES = ['bloquant', 'important', 'mineur'];
export const CATEGORIES_CRITIQUE = ['reponse', 'objectif', 'bloom', 'etayage', 'falc', 'progression', 'consigne', 'langue', 'longueur'];

export const CritiqueSchema = z.object({
  raisonnement: chaine(8000),
  synthese: nonVide(5, 900),
  parcours: z
    .array(
      z.object({
        parcours: z.enum(PARCOURS_IDS),
        verdict: z.enum(['conforme', 'a_reviser']).catch('a_reviser'),
        statut: z.enum(['ok', 'erreur']).optional(),
        erreur: z.string().max(800).optional(),
        synthese: z.string().max(900).optional(),
        items: z
          .array(
            z.object({
              numero: z.coerce.number().int().min(1).max(12),
              bloom_reel: z.coerce.number().int().min(1).max(6).catch(3),
              reponse_juste: booleen,
              commentaire: chaine(300),
            })
          )
          .max(12),
        problemes: z
          .array(
            z.object({
              gravite: z.enum(GRAVITES).catch('mineur'),
              categorie: z.enum(CATEGORIES_CRITIQUE).catch('consigne'),
              localisation: chaine(120),
              constat: nonVide(3, 500),
              correction: chaine(500),
            })
          )
          // Inclut les problèmes ajoutés par le serveur et par la comparaison globale.
          .max(40),
      })
    )
    .max(3),
  progression: z.object({ coherente: booleen, commentaire: chaine(500) }),
  verification_progression: z.boolean().optional(),
});

export const CRITIQUE_JSON_SCHEMA = objet({
  raisonnement: str,
  synthese: str,
  parcours: tableau(
    objet({
      parcours: enumeration(PARCOURS_IDS),
      verdict: enumeration(['conforme', 'a_reviser']),
      items: tableau(objet({ numero: int(1, 12), bloom_reel: int(1, 6), reponse_juste: { type: 'boolean' }, commentaire: str }), 12),
      problemes: tableau(
        objet({ gravite: enumeration(GRAVITES), categorie: enumeration(CATEGORIES_CRITIQUE), localisation: str, constat: str, correction: str }),
        12
      ),
    }),
    3
  ),
  progression: objet({ coherente: { type: 'boolean' }, commentaire: str }),
});

// ---------------------------------------------------------------------------
// 4. Relecture (signalements localisés)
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

export const SIGNALEMENTS_JSON_SCHEMA = objet({
  signalements: tableau(
    objet({ id: str, type: enumeration(TYPES_SIGNALEMENT), extrait: str, suggestion: str, explication: str }),
    40
  ),
});

// ---------------------------------------------------------------------------
// Entrées des routes API
// ---------------------------------------------------------------------------

const ReglageParcours = z.object({
  type: z.enum(PARCOURS_IDS),
  bloom: z.coerce.number().int().min(1).max(6),
  etayage: z.enum(['fort', 'modere', 'leger']),
  nbItems: z.coerce.number().int().min(3).max(8),
});

const Contexte = {
  source: nonVide(10, 6000),
  notion: chaine(200),
  lecon: chaine(4000),
  niveau: z.enum(NIVEAUX).catch('CE2'),
};

export const AnalyserEntree = z.object({
  ...Contexte,
  parcours: z.array(ReglageParcours).min(1).max(3),
});

export const GenererEntree = z.object({
  ...Contexte,
  parcours: ReglageParcours,
  analyse: AnalyseClient.nullish(),
});

export const CritiquerEntree = z.object({
  ...Contexte,
  portee: z.enum(['complete', 'parcours', 'comparaison']).default('complete'),
  analyse: AnalyseClient.nullish(),
  reglages: z.array(ReglageParcours).min(1).max(3),
  fiches: z.object({
    soutien: FicheClient.nullish(),
    defi: FicheClient.nullish(),
    accessible: FicheClient.nullish(),
  }),
});

export const ReviserEntree = z.object({
  ...Contexte,
  analyse: AnalyseClient.nullish(),
  parcours: ReglageParcours,
  fiche: FicheClient,
  problemes: z
    .array(
      z.object({
        gravite: z.enum(GRAVITES),
        categorie: z.string().max(40),
        localisation: z.string().max(200),
        constat: z.string().max(600),
        correction: z.string().max(600),
      })
    )
    .min(1)
    .max(40),
});

export const NATURES_CHAMP = ['titre', 'objectif', 'rappel', 'exemple', 'consigne', 'enonce', 'reponse', 'aide', 'production', 'critere'];

export const RelireEntree = z.object({
  niveau: z.enum(NIVEAUX).catch('CE2'),
  notion: chaine(200),
  champs: z
    .array(
      z.object({
        id: nonVide(1, 40),
        parcours: z.enum(PARCOURS_IDS),
        nature: z.enum(NATURES_CHAMP),
        texte: z.string().max(1000),
      })
    )
    .min(1)
    .max(250),
});
