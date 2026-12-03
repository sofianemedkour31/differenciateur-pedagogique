// Référentiel pédagogique et didactique partagé par l'interface et le serveur.
//
// Principe : tous les parcours visent l'objectif de séance fixé par l'enseignant.
// Ils se distinguent par le degré de maîtrise de l'élève, traduit en variables
// didactiques explicites. L'adaptation (ULIS, PAP, PPS) est une couche qui
// s'applique à n'importe quel parcours sans changer le niveau de maîtrise visé.

export const PARCOURS = [
  {
    id: 'consolider',
    nom: 'Consolider',
    symbole: 'rond',
    nomNeutre: 'Parcours rond',
    pourQui: 'L’élève ne maîtrise pas encore la procédure.',
    variables: {
      contexte: 'Mots isolés, très fréquents',
      exceptions: 'Aucune',
      tache: 'Reconnaître ou choisir, puis transformer',
      etayage: 'Exemple résolu, rappel complet, coup de pouce à chaque item',
      justification: 'Aucune',
    },
    defaut: { actif: true, nbItems: 5, adapte: false },
  },
  {
    id: 'entrainer',
    nom: 'S’entraîner',
    symbole: 'triangle',
    nomNeutre: 'Parcours triangle',
    pourQui: 'L’élève applique la règle, avec encore des erreurs.',
    variables: {
      contexte: 'Groupes nominaux ou phrases courtes',
      exceptions: 'Celles de la leçon seulement',
      tache: 'La tâche de l’exercice de départ',
      etayage: 'Rappel bref, coups de pouce sur les items difficiles',
      justification: 'Sur un ou deux items',
    },
    defaut: { actif: true, nbItems: 6, adapte: false },
  },
  {
    id: 'approfondir',
    nom: 'Approfondir',
    symbole: 'carre',
    nomNeutre: 'Parcours carré',
    pourQui: 'L’élève maîtrise la règle.',
    variables: {
      contexte: 'Phrases et court texte, mots moins fréquents',
      exceptions: 'Toutes celles du niveau, cas limites',
      tache: 'Corriger, justifier, réinvestir à l’écrit',
      etayage: 'Aucun',
      justification: 'Systématique',
    },
    defaut: { actif: true, nbItems: 4, adapte: false },
  },
];

export const ADAPTATION = {
  nom: 'Version adaptée',
  description:
    'Mêmes items et même niveau visé, mais consigne fractionnée, FALC, pictogrammes, gros caractères et quantité réduite (ULIS, PAP, PPS).',
};

export const POSITIONNEMENT = {
  id: 'positionnement',
  nom: 'Test de positionnement',
  symbole: null,
  nomNeutre: 'Avant de commencer',
};

// Ordre d'affichage et d'impression des documents d'un projet.
export const ORDRE_DOCUMENTS = [
  'positionnement',
  'consolider',
  'consolider_adapte',
  'entrainer',
  'entrainer_adapte',
  'approfondir',
  'approfondir_adapte',
];

export const parcoursParId = (id) => PARCOURS.find((p) => p.id === id);

/** Description d'un document : parcours, version adaptée d'un parcours, ou test de positionnement. */
export function infoDocument(id) {
  if (id === 'positionnement') return { ...POSITIONNEMENT, base: null, adapte: false };
  const adapte = id.endsWith('_adapte');
  const p = parcoursParId(adapte ? id.replace(/_adapte$/, '') : id);
  if (!p) return null;
  return {
    id,
    base: p.id,
    adapte,
    nom: adapte ? `${p.nom} adapté` : p.nom,
    symbole: p.symbole,
    // Sur la fiche élève, la version adaptée porte le même repère que son parcours.
    nomNeutre: p.nomNeutre,
  };
}

// Ce que l'élève fait dans un item (remplace l'étiquette de Bloom).
export const TACHES = {
  reconnaitre: 'Reconnaître',
  choisir: 'Choisir',
  completer: 'Compléter',
  transformer: 'Transformer',
  classer: 'Classer',
  corriger: 'Corriger',
  justifier: 'Justifier',
  produire: 'Produire',
};
export const TACHE_IDS = Object.keys(TACHES);
export const TACHES_APPLICATION = ['completer', 'transformer', 'corriger', 'justifier', 'produire'];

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
