// Exercice d'exemple et fiches de démonstration (consultables sans clé Albert).

export const EXERCICE_EXEMPLE = `Consigne : Écris les noms suivants au pluriel.

1. un cheval → des ……
2. un journal → des ……
3. un animal → des ……
4. un hôpital → des ……
5. un canal → des ……`;

export const NOTION_EXEMPLE = 'Le pluriel des noms en -al';

export const LECON_EXEMPLE =
  'La plupart des noms terminés par -al font leur pluriel en -aux : un cheval → des chevaux. Quelques noms prennent un -s : un bal → des bals, un festival → des festivals, un carnaval → des carnavals.';

export const FICHES_DEMO = {
  soutien: {
    titre: 'Le pluriel des noms en -al',
    objectif: "Je suis capable d'écrire au pluriel les noms terminés par -al.",
    rappel:
      'La plupart des noms terminés par -al font leur pluriel en -aux : un cheval → des chevaux. Quelques noms prennent un -s : un bal → des bals, un festival → des festivals.',
    exemple: { enonce: 'un journal → des ……', reponse: 'journaux' },
    consigne: [
      { action: 'lire', texte: 'Lis le nom au singulier.' },
      { action: 'ecrire', texte: 'Écris-le au pluriel : -al devient -aux.' },
      { action: 'verifier', texte: 'Vérifie si le nom fait partie des exceptions du rappel.' },
    ],
    items: [
      { enonce: 'un animal → des ……', reponse: 'animaux', coup_de_pouce: 'Remplace -al par -aux.', bloom: 3 },
      { enonce: 'un cheval → des ……', reponse: 'chevaux', coup_de_pouce: 'Regarde l’exemple.', bloom: 3 },
      { enonce: 'Entoure la bonne forme : des journals / des journaux', reponse: 'des journaux', coup_de_pouce: 'Relis le rappel.', bloom: 2 },
      { enonce: 'un hôpital → des ……', reponse: 'hôpitaux', coup_de_pouce: 'Garde l’accent circonflexe.', bloom: 3 },
      { enonce: 'un bal → des ……', reponse: 'bals', coup_de_pouce: 'Bal fait partie des exceptions du rappel.', bloom: 3 },
    ],
    production: null,
    criteres: ["J'ai remplacé -al par -aux.", "J'ai pensé aux exceptions : bal, festival."],
  },
  defi: {
    titre: 'Le pluriel des noms en -al',
    objectif: "Je suis capable d'écrire au pluriel les noms terminés par -al et de justifier mes choix.",
    rappel: '',
    exemple: null,
    consigne: [
      { action: 'lire', texte: 'Lis chaque phrase.' },
      { action: 'corriger', texte: 'Corrige le nom en -al s’il est mal écrit.' },
      { action: 'expliquer', texte: 'Justifie ta réponse en une phrase.' },
    ],
    items: [
      {
        enonce: 'Les chevals galopent dans le pré.',
        reponse: 'Les chevaux : la plupart des noms en -al font leur pluriel en -aux.',
        coup_de_pouce: '',
        bloom: 5,
      },
      {
        enonce: 'La ville organise deux carnavaux cette année.',
        reponse: 'deux carnavals : carnaval fait partie des exceptions en -als.',
        coup_de_pouce: '',
        bloom: 5,
      },
      {
        enonce: 'Les journaux du matin sont arrivés.',
        reponse: 'La phrase est correcte : un journal → des journaux.',
        coup_de_pouce: '',
        bloom: 5,
      },
      {
        enonce: 'Classe ces noms selon leur pluriel : festival, signal, récital, local.',
        reponse: 'En -aux : signaux, locaux. En -als : festivals, récitals.',
        coup_de_pouce: '',
        bloom: 4,
      },
    ],
    production: {
      consigne: 'Raconte une fête au village en trois phrases. Utilise deux noms en -aux et un nom en -als.',
      lignes: 3,
    },
    criteres: [
      "J'ai corrigé chaque nom mal écrit.",
      "J'ai justifié avec la règle ou l'exception.",
      "Mes phrases contiennent deux noms en -aux et un nom en -als.",
    ],
  },
  accessible: {
    titre: 'Le pluriel des noms en -al',
    objectif: 'Je sais écrire des noms en -al au pluriel.',
    rappel: 'un cheval → des chevaux. Au pluriel, -al devient -aux.',
    exemple: { enonce: 'un journal → des ……', reponse: 'journaux' },
    consigne: [
      { action: 'lire', texte: 'Lis le mot.' },
      { action: 'ecrire', texte: 'Écris le mot avec -aux.' },
    ],
    items: [
      { enonce: 'un animal → des ……', reponse: 'animaux', coup_de_pouce: 'Regarde l’exemple.', bloom: 3 },
      { enonce: 'un cheval → des ……', reponse: 'chevaux', coup_de_pouce: 'Écris -aux à la fin.', bloom: 3 },
      { enonce: 'un canal → des ……', reponse: 'canaux', coup_de_pouce: 'Écris -aux à la fin.', bloom: 3 },
      { enonce: 'Entoure le bon mot : des chevals / des chevaux', reponse: 'des chevaux', coup_de_pouce: 'Regarde le rappel.', bloom: 2 },
    ],
    production: null,
    criteres: ["J'ai écrit -aux à la fin des mots."],
  },
};

export const ANALYSE_DEMO = {
  notion: 'Le pluriel des noms en -al',
  objectif: "Je suis capable d'écrire au pluriel les noms terminés par -al.",
  regle:
    'La plupart des noms terminés par -al font leur pluriel en -aux : un cheval → des chevaux. Quelques noms prennent un -s : un bal → des bals, un festival → des festivals, un carnaval → des carnavals.',
  exceptions: ['bal → bals', 'carnaval → carnavals', 'festival → festivals', 'récital → récitals', 'chacal → chacals', 'régal → régals'],
  prerequis: ['Distinguer le singulier et le pluriel', 'Repérer le déterminant qui marque le pluriel (des, les)'],
  erreurs_previsibles: [
    'Ajouter seulement un -s : des chevals',
    'Écrire -aus ou -eaux : des chevaus, des cheveaux',
    'Appliquer -aux aux exceptions : des « baux » au lieu de des bals',
    'Oublier le -x final : des animau',
  ],
  corpus: [
    { entree: 'un cheval', sortie: 'des chevaux', cas: 'regulier', remarque: '' },
    { entree: 'un journal', sortie: 'des journaux', cas: 'regulier', remarque: '' },
    { entree: 'un animal', sortie: 'des animaux', cas: 'regulier', remarque: '' },
    { entree: 'un hôpital', sortie: 'des hôpitaux', cas: 'regulier', remarque: 'garder l’accent circonflexe' },
    { entree: 'un canal', sortie: 'des canaux', cas: 'regulier', remarque: '' },
    { entree: 'un signal', sortie: 'des signaux', cas: 'regulier', remarque: '' },
    { entree: 'un local', sortie: 'des locaux', cas: 'regulier', remarque: 'le nom : une pièce, une salle' },
    { entree: 'un métal', sortie: 'des métaux', cas: 'regulier', remarque: '' },
    { entree: 'un bal', sortie: 'des bals', cas: 'exception', remarque: '' },
    { entree: 'un festival', sortie: 'des festivals', cas: 'exception', remarque: '' },
    { entree: 'un carnaval', sortie: 'des carnavals', cas: 'exception', remarque: '' },
    { entree: 'des chevals / des chevaux', sortie: 'des chevaux', cas: 'piege', remarque: 'forme fautive fréquente' },
  ],
  plans: [
    {
      parcours: 'soutien',
      intention: 'Appliquer la règle générale sur des noms fréquents, avec un exemple résolu et une seule exception rappelée (bal).',
      types_items: ['transformation du singulier au pluriel', 'choix entre deux formes'],
      etayage: 'Rappel complet, exemple résolu, coup de pouce pour chaque item.',
    },
    {
      parcours: 'defi',
      intention: 'Distinguer la règle et les exceptions, corriger des phrases et justifier chaque correction.',
      types_items: ['correction justifiée', 'classement règle ou exception', 'production de phrases sous contrainte'],
      etayage: 'Ni exemple ni coup de pouce ; une justification est demandée.',
    },
    {
      parcours: 'accessible',
      intention: 'Appliquer la seule règle générale sur quatre noms très courants, sans exception.',
      types_items: ['transformation avec modèle visible', 'choix entre deux mots'],
      etayage: 'Rappel en une phrase, exemple résolu, pictogrammes, coup de pouce court.',
    },
  ],
  vigilance: [
    'Écarter « idéal » et « final », dont le pluriel hésite (idéals ou idéaux, finals ou finaux).',
    'Écarter « travail » : il se termine par -ail, c’est une autre règle.',
  ],
};

export const CRITIQUE_DEMO = {
  synthese:
    'Les trois fiches servent le même objectif et la progression est respectée. Les réponses attendues sont justes. Deux remarques mineures portent sur la consigne de production du Défi et sur un item de choix du parcours Accessible.',
  parcours: [
    {
      parcours: 'soutien',
      verdict: 'conforme',
      items: [1, 2, 3, 4, 5].map((n) => ({ numero: n, bloom_reel: n === 3 ? 2 : 3, reponse_juste: true, commentaire: '' })),
      problemes: [],
    },
    {
      parcours: 'defi',
      verdict: 'conforme',
      items: [1, 2, 3, 4].map((n) => ({ numero: n, bloom_reel: n === 4 ? 4 : 5, reponse_juste: true, commentaire: '' })),
      problemes: [
        {
          gravite: 'mineur',
          categorie: 'consigne',
          localisation: 'production écrite',
          constat: 'La contrainte de longueur arrive en fin de phrase et peut passer inaperçue.',
          correction: 'Raconte en trois phrases une fête au village.',
        },
      ],
    },
    {
      parcours: 'accessible',
      verdict: 'conforme',
      items: [1, 2, 3, 4].map((n) => ({ numero: n, bloom_reel: n === 4 ? 2 : 3, reponse_juste: true, commentaire: '' })),
      problemes: [
        {
          gravite: 'mineur',
          categorie: 'falc',
          localisation: 'item 4',
          constat: 'La forme fautive « des chevals » est écrite sur la fiche : certains élèves risquent de la mémoriser.',
          correction: 'Remplacer par une transformation : un hôpital → des …… (hôpitaux).',
        },
      ],
    },
  ],
  progression: {
    coherente: true,
    commentaire:
      'Le Soutien applique la règle avec appui, le Défi ajoute les exceptions et la justification, l’Accessible s’en tient à la règle générale.',
  },
  revises: [],
  comptesRendus: {},
  date: null,
};

export const JOURNAL_DEMO = [
  { etape: 'analyse', statut: 'ok', detail: '12 exemples vérifiés, 4 erreurs prévisibles.' },
  { etape: 'redaction', statut: 'ok', detail: 'Soutien, Défi, Accessible : rédigés.' },
  { etape: 'critique', statut: 'ok', detail: '2 problèmes relevés, dont 0 à corriger.' },
  { etape: 'revision', statut: 'saute', detail: 'Aucune fiche à réviser.' },
  { etape: 'relecture', statut: 'ok', detail: 'Aucun point à vérifier.' },
];
