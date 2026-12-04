// Schémas de validation (zod) et leurs équivalents JSON Schema
// envoyés à Albert pour contraindre la sortie.
import { z } from 'zod';
import { ACTION_IDS, NIVEAUX, TACHE_IDS } from './pedagogie';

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
const PARCOURS_IDS = ['consolider', 'entrainer', 'approfondir'];
const parcoursId = z.enum(PARCOURS_IDS);
const tache = z.enum(TACHE_IDS).catch('transformer');

// Aides pour écrire les JSON Schema « stricts » (tous les champs requis, rien en plus).
const str = { type: 'string' };
const bool = { type: 'boolean' };
const int = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const enumeration = (valeurs) => ({ type: 'string', enum: valeurs });
const tableau = (items, maxItems, minItems = 0) => ({ type: 'array', items, maxItems, ...(minItems ? { minItems } : {}) });
const objet = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const nullable = (schema) => ({ anyOf: [{ type: 'null' }, schema] });

// ---------------------------------------------------------------------------
// 1. Analyse didactique (commune à tous les parcours)
// ---------------------------------------------------------------------------

export const CAS_CORPUS = ['regulier', 'exception', 'piege'];
export const FREQUENCES = ['frequent', 'rare'];

const ErreurSchema = z.object({
  erreur: nonVide(3, 200),
  exemple: chaine(160),
  revele: nonVide(3, 300),
  remediation: nonVide(3, 300),
  parcours: parcoursId.catch('consolider'),
});

const PlanSchema = z.object({
  parcours: parcoursId,
  intention: nonVide(5, 400),
  contexte: chaine(240),
  exceptions: chaine(240),
  tache: chaine(240),
  etayage: chaine(300),
});

export const AnalyseSchema = z.object({
  raisonnement: chaine(8000),
  objectif_eleve: nonVide(5, 240),
  regle: nonVide(5, 800),
  exceptions: listeTextes(8, 200),
  prerequis: listeTextes(5),
  hors_perimetre: listeTextes(6),
  erreurs: z.array(ErreurSchema).min(1).max(6),
  corpus: z
    .array(
      z.object({
        entree: nonVide(1, 160),
        sortie: nonVide(1, 200),
        cas: z.enum(CAS_CORPUS).catch('regulier'),
        frequence: z.enum(FREQUENCES).catch('frequent'),
        remarque: chaine(200),
      })
    )
    .min(6)
    .max(24),
  plans: z.array(PlanSchema).max(3),
  vigilance: listeTextes(5),
});

/** Analyse telle que l'enseignant la voit et la modifie (sans le raisonnement brut). */
export const AnalyseClient = AnalyseSchema.omit({ raisonnement: true }).extend({
  corpus: z.array(AnalyseSchema.shape.corpus.element).max(24),
  erreurs: z.array(AnalyseSchema.shape.erreurs.element).max(6),
});

export const ANALYSE_JSON_SCHEMA = objet({
  raisonnement: str,
  objectif_eleve: str,
  regle: str,
  exceptions: tableau(str, 8),
  prerequis: tableau(str, 5),
  hors_perimetre: tableau(str, 6),
  erreurs: tableau(objet({ erreur: str, exemple: str, revele: str, remediation: str, parcours: enumeration(PARCOURS_IDS) }), 6, 1),
  corpus: tableau(
    objet({ entree: str, sortie: str, cas: enumeration(CAS_CORPUS), frequence: enumeration(FREQUENCES), remarque: str }),
    24,
    6
  ),
  plans: tableau(
    objet({ parcours: enumeration(PARCOURS_IDS), intention: str, contexte: str, exceptions: str, tache: str, etayage: str }),
    3
  ),
  vigilance: tableau(str, 5),
});

// Sorties des sous-étapes : mêmes contrôles, répartis sur des requêtes indépendantes.
export const AnalyseFondSchema = AnalyseSchema.omit({ corpus: true, plans: true });
export const AnalyseCorpusSchema = AnalyseSchema.pick({ raisonnement: true, corpus: true });
export const AnalysePlanSchema = AnalyseSchema.pick({ raisonnement: true, plans: true });
const choisirProprietes = (schema, champs) => objet(Object.fromEntries(champs.map((c) => [c, schema.properties[c]])));
export const ANALYSE_FOND_JSON_SCHEMA = choisirProprietes(ANALYSE_JSON_SCHEMA, Object.keys(ANALYSE_JSON_SCHEMA.properties).filter((c) => !['corpus', 'plans'].includes(c)));
export const ANALYSE_CORPUS_JSON_SCHEMA = choisirProprietes(ANALYSE_JSON_SCHEMA, ['raisonnement', 'corpus']);
export const ANALYSE_PLAN_JSON_SCHEMA = choisirProprietes(ANALYSE_JSON_SCHEMA, ['raisonnement', 'plans']);

// ---------------------------------------------------------------------------
// 2. Fiche d'un parcours (rédaction, révision, adaptation)
// ---------------------------------------------------------------------------

export const EtapeSchema = z.object({
  action: z.enum(ACTION_IDS).catch('lire'),
  texte: nonVide(2, 240),
});

export const ItemSchema = z.object({
  enonce: nonVide(2, 400),
  reponse: nonVide(1, 400),
  coup_de_pouce: chaine(300),
  tache,
});

const PlusLoinSchema = z
  .object({ enonce: nonVide(2, 300), reponse: nonVide(1, 300) })
  .nullish()
  .transform((v) => v ?? null);

const RepriseSchema = z
  .object({ conseil: nonVide(3, 240), exemple_enonce: chaine(200), exemple_reponse: chaine(200) })
  .nullish()
  .transform((v) => v ?? null);

export const FicheSchema = z.object({
  // Brouillon de réflexion écrit avant la fiche ; retiré avant l'envoi au navigateur.
  raisonnement: chaine(8000),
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
    .object({ consigne: nonVide(5, 400), lignes: z.coerce.number().int().min(1).max(10).catch(3) })
    .nullish()
    .transform((v) => v ?? null),
  plus_loin: PlusLoinSchema,
  reprise: RepriseSchema,
  criteres: z.array(nonVide(3, 160)).min(1).max(4),
});

const ITEM_JSON = objet({ enonce: str, reponse: str, coup_de_pouce: str, tache: enumeration(TACHE_IDS) });

export const FICHE_JSON_SCHEMA = objet({
  raisonnement: str,
  titre: str,
  objectif: str,
  rappel: str,
  exemple: nullable(objet({ enonce: str, reponse: str })),
  consigne: tableau(objet({ action: enumeration(ACTION_IDS), texte: str }), 5, 1),
  items: tableau(ITEM_JSON, 10, 1),
  production: nullable(objet({ consigne: str, lignes: int(1, 10) })),
  plus_loin: nullable(objet({ enonce: str, reponse: str })),
  reprise: nullable(objet({ conseil: str, exemple_enonce: str, exemple_reponse: str })),
  criteres: tableau(str, 4, 1),
});

export const FicheCadreSchema = FicheSchema.omit({ items: true });
export const FICHE_CADRE_JSON_SCHEMA = choisirProprietes(FICHE_JSON_SCHEMA, Object.keys(FICHE_JSON_SCHEMA.properties).filter((c) => c !== 'items'));

// ---------------------------------------------------------------------------
// 3. Test de positionnement
// ---------------------------------------------------------------------------

export const PositionnementSchema = z.object({
  raisonnement: chaine(6000),
  titre: nonVide(2, 120),
  consigne: z.array(EtapeSchema).min(1).max(3),
  items: z
    .array(
      z.object({
        enonce: nonVide(2, 300),
        reponse: nonVide(1, 300),
        parcours: parcoursId.catch('entrainer'),
        erreur_revelatrice: nonVide(3, 300),
      })
    )
    .min(3)
    .max(6),
  regle_decision: nonVide(10, 600),
});

export const POSITIONNEMENT_JSON_SCHEMA = objet({
  raisonnement: str,
  titre: str,
  consigne: tableau(objet({ action: enumeration(ACTION_IDS), texte: str }), 3, 1),
  items: tableau(objet({ enonce: str, reponse: str, parcours: enumeration(PARCOURS_IDS), erreur_revelatrice: str }), 6, 3),
  regle_decision: str,
});

// ---------------------------------------------------------------------------
// 4. Critique croisée, avec contrôle d'alignement item par item
// ---------------------------------------------------------------------------

export const GRAVITES = ['bloquant', 'important', 'mineur'];
export const CATEGORIES_CRITIQUE = [
  'alignement',
  'reponse',
  'perimetre',
  'variables',
  'progression',
  'consigne',
  'passerelle',
  'langue',
  'longueur',
];

export const CritiqueSchema = z.object({
  raisonnement: chaine(10000),
  synthese: nonVide(5, 900),
  parcours: z
    .array(
      z.object({
        parcours: parcoursId,
        statut: z.enum(['ok', 'erreur']).optional(),
        erreur: z.string().max(800).optional(),
        synthese: z.string().max(900).optional(),
        verdict: z.enum(['conforme', 'a_corriger']).optional(),
        aRemplacer: z.array(z.object({ numero: z.number().int().min(1).max(12), raison: z.string().max(900) })).max(12).optional(),
        items: z
          .array(
            z.object({
              numero: z.coerce.number().int().min(1).max(12),
              mobilise_regle: booleen,
              reussite_sans_regle: booleen,
              hors_perimetre: booleen,
              reponse_juste: booleen,
              tache_reelle: tache,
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
          .max(40),
      })
    )
    .max(3),
  verification_progression: z.boolean().optional(),
  progression: z.object({ coherente: booleen, commentaire: chaine(500) }),
});

export const CRITIQUE_JSON_SCHEMA = objet({
  raisonnement: str,
  synthese: str,
  parcours: tableau(
    objet({
      parcours: enumeration(PARCOURS_IDS),
      items: tableau(
        objet({
          numero: int(1, 12),
          mobilise_regle: bool,
          reussite_sans_regle: bool,
          hors_perimetre: bool,
          reponse_juste: bool,
          tache_reelle: enumeration(TACHE_IDS),
          commentaire: str,
        }),
        12
      ),
      problemes: tableau(
        objet({ gravite: enumeration(GRAVITES), categorie: enumeration(CATEGORIES_CRITIQUE), localisation: str, constat: str, correction: str }),
        12
      ),
    }),
    3
  ),
  progression: objet({ coherente: bool, commentaire: str }),
});

// ---------------------------------------------------------------------------
// 5. Remplacement ciblé d'items
// ---------------------------------------------------------------------------

export const RemplacementSchema = z.object({
  raisonnement: chaine(6000),
  items: z.array(ItemSchema.extend({ numero: z.coerce.number().int().min(1).max(12) })).min(1).max(10),
});

export const REMPLACEMENT_JSON_SCHEMA = objet({
  raisonnement: str,
  items: tableau(objet({ numero: int(1, 12), enonce: str, reponse: str, coup_de_pouce: str, tache: enumeration(TACHE_IDS) }), 10, 1),
});

// ---------------------------------------------------------------------------
// 6. Relecture (signalements localisés)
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
  signalements: tableau(objet({ id: str, type: enumeration(TYPES_SIGNALEMENT), extrait: str, suggestion: str, explication: str }), 40),
});

// ---------------------------------------------------------------------------
// Entrées des routes API
// ---------------------------------------------------------------------------

/** Fiche reçue du navigateur (éventuellement modifiée par l'enseignant) : contrôles souples. */
export const FicheClient = z.object({
  titre: z.string().max(200),
  objectif: z.string().max(400).nullish(),
  rappel: z.string().max(1000).nullish(),
  exemple: z.object({ enonce: z.string().max(400), reponse: z.string().max(400) }).nullish(),
  consigne: z.array(z.object({ action: z.string().max(20), texte: z.string().max(400) })).max(8),
  items: z
    .array(
      z.object({
        enonce: z.string().max(600),
        reponse: z.string().max(600),
        coup_de_pouce: z.string().max(400).nullish(),
        tache: z.string().max(20).nullish(),
      })
    )
    .max(12),
  production: z.object({ consigne: z.string().max(600), lignes: z.coerce.number() }).nullish(),
  plus_loin: z.object({ enonce: z.string().max(400), reponse: z.string().max(400) }).nullish(),
  reprise: z.object({ conseil: z.string().max(400), exemple_enonce: z.string().max(300).nullish(), exemple_reponse: z.string().max(300).nullish() }).nullish(),
  criteres: z.array(z.string().max(300)).max(6).nullish(),
});

const ReglageParcours = z.object({
  type: parcoursId,
  nbItems: z.coerce.number().int().min(3).max(8),
});

const Contexte = {
  objectif: nonVide(10, 400),
  competence: chaine(300),
  perimetre: chaine(600),
  source: nonVide(10, 6000),
  notion: chaine(200),
  lecon: chaine(4000),
  niveau: z.enum(NIVEAUX).catch('CE2'),
};

export const AnalyserEntree = z.object({ ...Contexte, parcours: z.array(ReglageParcours).min(1).max(3),
  portee: z.enum(['complete', 'fond', 'corpus', 'plan']).default('complete'), analyse: AnalyseClient.nullish(),
}).superRefine((d, ctx) => {
  if (['corpus', 'plan'].includes(d.portee) && !d.analyse) ctx.addIssue({ code: 'custom', path: ['analyse'], message: 'La règle validée est requise.' });
  if (d.portee === 'plan' && d.parcours.length !== 1) ctx.addIssue({ code: 'custom', path: ['parcours'], message: 'Un seul plan par appel.' });
});

export const GenererEntree = z.object({
  ...Contexte,
  parcours: ReglageParcours,
  analyse: AnalyseClient.nullish(),
  reference: chaine(5000),
  passerelles: z.boolean().catch(true),
});

export const PositionnerEntree = z.object({
  ...Contexte,
  analyse: AnalyseClient.nullish(),
  parcours: z.array(ReglageParcours).min(1).max(3),
});

export const CritiquerEntree = z.object({
  portee: z.enum(['complete', 'parcours', 'comparaison']).default('complete'),
  ...Contexte,
  analyse: AnalyseClient.nullish(),
  reglages: z.array(ReglageParcours).min(1).max(3),
  fiches: z.object({ consolider: FicheClient.nullish(), entrainer: FicheClient.nullish(), approfondir: FicheClient.nullish() }),
});

export const RemplacerEntree = z.object({
  ...Contexte,
  analyse: AnalyseClient.nullish(),
  parcours: ReglageParcours,
  fiche: FicheClient,
  items: z.array(z.object({ numero: z.coerce.number().int().min(1).max(12), raison: z.string().max(600) })).min(1).max(8),
});

const ProblemeEntree = z.object({
  gravite: z.enum(GRAVITES),
  categorie: z.string().max(40),
  localisation: z.string().max(200),
  constat: z.string().max(600),
  correction: z.string().max(600),
});

export const ReviserEntree = z.object({
  portee: z.enum(['complete', 'cadre', 'items']).default('complete'),
  numeros: z.array(z.number().int().min(1).max(12)).min(1).max(2).optional(),
  ...Contexte,
  analyse: AnalyseClient.nullish(),
  parcours: ReglageParcours,
  fiche: FicheClient,
  problemes: z.array(ProblemeEntree).min(1).max(40),
  passerelles: z.boolean().catch(true),
}).superRefine((d, ctx) => {
  if (d.portee === 'items' && (!d.numeros?.length || new Set(d.numeros).size !== d.numeros.length || d.numeros.some((n) => n > d.fiche.items.length))) {
    ctx.addIssue({ code: 'custom', path: ['numeros'], message: 'Indiquez un ou deux items distincts présents sur la fiche.' });
  }
});

export const AdapterEntree = z.object({
  ...Contexte,
  analyse: AnalyseClient.nullish(),
  parcours: ReglageParcours,
  fiche: FicheClient,
});

export const NATURES_CHAMP = ['titre', 'objectif', 'rappel', 'exemple', 'consigne', 'enonce', 'reponse', 'aide', 'production', 'critere', 'passerelle'];

export const RelireEntree = z.object({
  niveau: z.enum(NIVEAUX).catch('CE2'),
  notion: chaine(200),
  objectif: chaine(400),
  champs: z
    .array(z.object({ id: nonVide(1, 40), parcours: z.string().max(30), nature: z.enum(NATURES_CHAMP), texte: z.string().max(1000) }))
    .min(1)
    .max(300),
});
