// Référentiel pédagogique partagé par l'interface et le serveur.

export const BLOOM = [
  {
    id: 1,
    nom: 'Mémoriser',
    verbes: 'reconnaître, nommer, retrouver, recopier',
    consigne:
      "L'élève retrouve ou reconnaît la règle et des exemples déjà vus : associer, entourer la bonne forme, compléter une règle à trous.",
  },
  {
    id: 2,
    nom: 'Comprendre',
    verbes: 'expliquer, reformuler, illustrer, trier',
    consigne:
      "L'élève montre qu'il a compris la règle : choisir entre deux formes, dire pourquoi avec ses mots, trouver un exemple qui ressemble au modèle.",
  },
  {
    id: 3,
    nom: 'Appliquer',
    verbes: 'transformer, compléter, écrire, utiliser',
    consigne:
      "L'élève utilise la règle sur des mots ou des phrases nouveaux : transformer, compléter, écrire la bonne forme.",
  },
  {
    id: 4,
    nom: 'Analyser',
    verbes: 'classer, comparer, distinguer, repérer',
    consigne:
      "L'élève compare des cas, classe des formes selon un critère, repère les exceptions et ce qui les distingue.",
  },
  {
    id: 5,
    nom: 'Évaluer',
    verbes: 'corriger, justifier, vérifier, argumenter',
    consigne:
      "L'élève juge si une forme est correcte, corrige les erreurs et justifie chaque choix par la règle ou l'exception.",
  },
  {
    id: 6,
    nom: 'Créer',
    verbes: 'inventer, rédiger, produire, composer',
    consigne:
      "L'élève produit un court texte ou des phrases qui mobilisent la règle, sous une contrainte d'écriture précise.",
  },
];

export const ETAYAGES = [
  {
    id: 'fort',
    nom: 'Fort',
    resume: 'Exemple résolu, rappel complet, coup de pouce à chaque item',
    consigne:
      "Étayage fort : rappel complet de la règle avec un exemple, un exemple résolu obligatoire, une consigne en 3 étapes maximum, un coup de pouce pour chaque item, des items qui vont du plus simple au plus difficile.",
  },
  {
    id: 'modere',
    nom: 'Modéré',
    resume: 'Rappel bref, exemple résolu, coups de pouce sur les items difficiles',
    consigne:
      "Étayage modéré : rappel bref de la règle, un exemple résolu, un coup de pouce seulement pour les items les plus difficiles (laisser les autres vides).",
  },
  {
    id: 'leger',
    nom: 'Léger',
    resume: 'Pas d’exemple, pas de coup de pouce, justification demandée',
    consigne:
      "Étayage léger : pas d'exemple résolu (exemple = null), rappel vide ou en une phrase, aucun coup de pouce (chaînes vides). L'élève travaille en autonomie.",
  },
];

export const PARCOURS = [
  {
    id: 'soutien',
    nom: 'Soutien',
    symbole: 'rond',
    nomNeutre: 'Parcours rond',
    description: 'Même objectif, avec un étayage renforcé.',
    defaut: { actif: true, bloom: 3, etayage: 'fort', nbItems: 5 },
  },
  {
    id: 'defi',
    nom: 'Défi',
    symbole: 'triangle',
    nomNeutre: 'Parcours triangle',
    description: 'Même objectif, avec des exceptions et des justifications.',
    defaut: { actif: true, bloom: 5, etayage: 'leger', nbItems: 4 },
  },
  {
    id: 'accessible',
    nom: 'Accessible',
    symbole: 'carre',
    nomNeutre: 'Parcours carré',
    description: 'Consigne en étapes, pictogrammes, FALC, gros caractères (ULIS).',
    defaut: { actif: false, bloom: 3, etayage: 'fort', nbItems: 4 },
  },
];

// Verbes de consigne disponibles : chacun a un pictogramme sur la fiche.
export const ACTIONS = {
  lire: 'Lire',
  ecrire: 'Écrire',
  completer: 'Compléter',
  entourer: 'Entourer',
  souligner: 'Souligner',
  relier: 'Relier',
  cocher: 'Cocher',
  classer: 'Classer',
  observer: 'Observer',
  corriger: 'Corriger',
  verifier: 'Vérifier',
  expliquer: 'Expliquer',
  inventer: 'Inventer',
};
export const ACTION_IDS = Object.keys(ACTIONS);

export const NIVEAUX = ['CP', 'CE1', 'CE2', 'CM1', 'CM2', 'ULIS'];

export const NOTIONS = {
  Orthographe: [
    'Le pluriel des noms en -al',
    'Le pluriel des noms en -ou, -eu, -au',
    "L'accord dans le groupe nominal",
    "L'accord du verbe avec le sujet",
    'Les homophones a / à',
    'Les homophones et / est',
    'Les homophones son / sont',
    'Les homophones on / ont',
    'Le féminin des adjectifs',
  ],
  Grammaire: [
    'Le verbe et son sujet',
    'Le groupe nominal',
    "Le nom, le déterminant, l'adjectif",
    'Les types de phrases',
    'La phrase négative',
    'Les compléments de phrase',
    'Les pronoms personnels sujets',
  ],
  Conjugaison: [
    'Le présent des verbes en -er',
    'Le présent de être, avoir, aller',
    "L'imparfait",
    'Le futur',
    'Le passé composé avec avoir',
    'Le passé composé avec être',
  ],
  Lexique: [
    'Les familles de mots',
    'Les préfixes et les suffixes',
    'Les synonymes et les contraires',
    'Le sens propre et le sens figuré',
    "L'ordre alphabétique",
  ],
};

export const parcoursParId = (id) => PARCOURS.find((p) => p.id === id);
export const bloomParId = (id) => BLOOM.find((b) => b.id === Number(id));
export const etayageParId = (id) => ETAYAGES.find((e) => e.id === id);
