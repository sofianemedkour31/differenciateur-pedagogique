// Exemple de séance et documents de démonstration (consultables sans clé Albert).

export const OBJECTIF_EXEMPLE =
  'Écrire au pluriel les noms terminés par -al, en appliquant la règle générale (-aux) et en connaissant les exceptions bal, carnaval, festival.';

export const PERIMETRE_EXEMPLE =
  'Pas les noms en -ail, -ou, -eu, -au. Pas l’accord des adjectifs en -al.';

export const EXERCICE_EXEMPLE = `Consigne : Écris les noms suivants au pluriel.

1. un cheval → des ……
2. un journal → des ……
3. un animal → des ……
4. un hôpital → des ……
5. un canal → des ……`;

export const NOTION_EXEMPLE = 'Le pluriel des noms en -al';

export const LECON_EXEMPLE =
  'La plupart des noms terminés par -al font leur pluriel en -aux : un cheval → des chevaux. Quelques noms prennent un -s : un bal → des bals, un carnaval → des carnavals, un festival → des festivals.';

const OBJECTIF_ELEVE =
  "Je suis capable d'écrire au pluriel les noms terminés par -al et de reconnaître les exceptions bal, carnaval, festival.";

export const FICHES_DEMO = {
  positionnement: {
    titre: 'Avant de commencer : le pluriel des noms en -al',
    objectif: '',
    rappel: '',
    exemple: null,
    consigne: [{ action: 'ecrire', texte: 'Écris le mot au pluriel, sans aide.' }],
    items: [
      { enonce: 'un cheval → des ……', reponse: 'chevaux', tache: 'transformer', parcours: 'consolider', erreur_revelatrice: '« chevals » : l’élève ajoute un -s ; il ne connaît pas encore -aux.' },
      { enonce: 'un journal → des ……', reponse: 'journaux', tache: 'transformer', parcours: 'consolider', erreur_revelatrice: '« journals » ou « journaus » : la transformation -al → -aux n’est pas acquise.' },
      { enonce: 'Les …… de la forêt dorment. (animal)', reponse: 'animaux', tache: 'completer', parcours: 'entrainer', erreur_revelatrice: '« animals » dans la phrase alors que les mots isolés sont réussis : la règle n’est pas encore utilisée en contexte.' },
      { enonce: 'Nous allons à deux …… cet hiver. (bal)', reponse: 'bals', tache: 'completer', parcours: 'approfondir', erreur_revelatrice: '« baux » : la règle est appliquée sans penser aux exceptions.' },
      { enonce: 'Corrige s’il le faut : des festivaux', reponse: 'des festivals', tache: 'corriger', parcours: 'approfondir', erreur_revelatrice: 'Aucune correction : l’élève ne repère pas l’exception.' },
    ],
    production: null,
    plus_loin: null,
    reprise: null,
    criteres: [],
    regle_decision:
      "Item 1 ou 2 non réussi : Consolider. Items 1 et 2 réussis, item 3 non réussi : S'entraîner. Items 1 à 3 réussis, item 4 ou 5 non réussi : S'entraîner, avec « Je vais plus loin ». Tout réussi : Approfondir.",
  },
  consolider: {
    titre: 'Le pluriel des noms en -al',
    objectif: OBJECTIF_ELEVE,
    rappel: 'Au pluriel, la plupart des noms terminés par -al s’écrivent -aux : un cheval → des chevaux.',
    exemple: { enonce: 'un journal → des ……', reponse: 'journaux' },
    consigne: [
      { action: 'observer', texte: 'Regarde la fin du nom : -al.' },
      { action: 'ecrire', texte: 'Écris le nom au pluriel avec -aux.' },
    ],
    items: [
      { enonce: 'Entoure le nom bien écrit : des animals / des animaux', reponse: 'des animaux', coup_de_pouce: 'Au pluriel, -al devient -aux.', tache: 'choisir' },
      { enonce: 'un cheval → des ……', reponse: 'chevaux', coup_de_pouce: 'Regarde l’exemple.', tache: 'transformer' },
      { enonce: 'un canal → des ……', reponse: 'canaux', coup_de_pouce: 'Remplace -al par -aux.', tache: 'transformer' },
      { enonce: 'un hôpital → des ……', reponse: 'hôpitaux', coup_de_pouce: 'Garde l’accent circonflexe.', tache: 'transformer' },
      { enonce: 'un signal → des ……', reponse: 'signaux', coup_de_pouce: 'Remplace -al par -aux.', tache: 'transformer' },
    ],
    production: null,
    plus_loin: { enonce: 'Les …… de la ferme dorment. (animal)', reponse: 'animaux' },
    reprise: null,
    criteres: ["J'ai remplacé -al par -aux.", "J'ai écrit le x à la fin."],
  },
  entrainer: {
    titre: 'Le pluriel des noms en -al',
    objectif: OBJECTIF_ELEVE,
    rappel: 'La plupart des noms en -al font -aux : un cheval → des chevaux. Mais : des bals, des carnavals, des festivals.',
    exemple: { enonce: 'un grand journal → des grands ……', reponse: 'journaux' },
    consigne: [
      { action: 'ecrire', texte: 'Écris le nom en -al au pluriel.' },
      { action: 'verifier', texte: 'Vérifie si ce nom est une exception.' },
    ],
    items: [
      { enonce: 'un animal sauvage → des …… sauvages', reponse: 'animaux', coup_de_pouce: '', tache: 'transformer' },
      { enonce: 'un hôpital moderne → des …… modernes', reponse: 'hôpitaux', coup_de_pouce: 'Garde l’accent circonflexe.', tache: 'transformer' },
      { enonce: 'un bal masqué → des …… masqués', reponse: 'bals', coup_de_pouce: 'Bal est une exception.', tache: 'transformer' },
      { enonce: 'Les deux …… de la ville sont pleins de bateaux. (canal)', reponse: 'canaux', coup_de_pouce: '', tache: 'completer' },
      { enonce: 'Cet été, nous irons à trois …… de musique. (festival)', reponse: 'festivals', coup_de_pouce: '', tache: 'completer' },
      {
        enonce: 'Léo écrit « des journals ». A-t-il raison ? Explique.',
        reponse: 'Non : on écrit des journaux, car la plupart des noms en -al font -aux.',
        coup_de_pouce: '',
        tache: 'justifier',
      },
    ],
    production: null,
    plus_loin: { enonce: 'Corrige et explique : « Les carnavaux de février sont joyeux. »', reponse: 'Les carnavals : carnaval est une exception, il prend un -s.' },
    reprise: {
      conseil: 'Tu bloques ? Relis le rappel : -al devient -aux, sauf pour bal, carnaval, festival.',
      exemple_enonce: 'un cheval → des ……',
      exemple_reponse: 'chevaux',
    },
    criteres: ["J'ai écrit -aux pour la plupart des noms.", "J'ai pensé aux exceptions.", "J'ai expliqué mon choix."],
  },
  entrainer_adapte: {
    titre: 'Le pluriel des noms en -al',
    objectif: 'Je sais écrire au pluriel les noms en -al.',
    rappel: '-al devient -aux : un cheval → des chevaux. Attention : un bal → des bals.',
    exemple: { enonce: 'un journal → des ……', reponse: 'journaux' },
    consigne: [
      { action: 'lire', texte: 'Lis les mots.' },
      { action: 'ecrire', texte: 'Écris le nom au pluriel.' },
    ],
    items: [
      { enonce: 'un animal sauvage → des …… sauvages', reponse: 'animaux', coup_de_pouce: 'Écris -aux.', tache: 'transformer' },
      { enonce: 'un hôpital moderne → des …… modernes', reponse: 'hôpitaux', coup_de_pouce: 'Garde le ô.', tache: 'transformer' },
      { enonce: 'un bal masqué → des …… masqués', reponse: 'bals', coup_de_pouce: 'Bal : ajoute -s.', tache: 'transformer' },
      { enonce: 'Les …… sont pleins de bateaux. (canal)', reponse: 'canaux', coup_de_pouce: 'Écris -aux.', tache: 'completer' },
    ],
    production: null,
    plus_loin: null,
    reprise: null,
    criteres: ["J'ai écrit -aux ou -s à la fin."],
  },
  approfondir: {
    titre: 'Le pluriel des noms en -al',
    objectif: OBJECTIF_ELEVE,
    rappel: '',
    exemple: null,
    consigne: [
      { action: 'corriger', texte: 'Corrige le nom en -al s’il est mal écrit.' },
      { action: 'expliquer', texte: 'Justifie ta réponse.' },
    ],
    items: [
      { enonce: 'Les chevals galopent dans le pré.', reponse: 'Les chevaux : la plupart des noms en -al font -aux.', coup_de_pouce: '', tache: 'corriger' },
      { enonce: 'La ville organise deux carnavaux cette année.', reponse: 'deux carnavals : carnaval est une exception, il prend un -s.', coup_de_pouce: '', tache: 'corriger' },
      { enonce: 'Les récitals de piano ont lieu le soir.', reponse: 'Phrase correcte : récital est une exception, il prend un -s.', coup_de_pouce: '', tache: 'justifier' },
      { enonce: 'Classe selon leur pluriel : signal, festival, local, bal.', reponse: 'En -aux : signaux, locaux. En -s : festivals, bals.', coup_de_pouce: '', tache: 'classer' },
    ],
    production: {
      consigne: 'Écris deux phrases sur une fête au village, avec deux noms en -al au pluriel, dont une exception.',
      lignes: 3,
    },
    plus_loin: { enonce: 'Cas difficile : un chacal → des ……', reponse: 'chacals (exception)' },
    reprise: {
      conseil: 'Tu bloques ? Cherche d’abord si le nom est une exception.',
      exemple_enonce: 'des bals',
      exemple_reponse: 'correct : bal est une exception',
    },
    criteres: ["J'ai corrigé et justifié chaque phrase.", "J'ai écrit deux noms en -al au pluriel."],
  },
};

export const ANALYSE_DEMO = {
  objectif_eleve: OBJECTIF_ELEVE,
  regle: LECON_EXEMPLE,
  exceptions: ['bal → bals', 'carnaval → carnavals', 'festival → festivals', 'récital → récitals', 'chacal → chacals'],
  prerequis: ['Distinguer le singulier et le pluriel', 'Repérer le déterminant qui marque le pluriel (des, les)'],
  hors_perimetre: [
    'Noms en -ail (un travail → des travaux), en -ou, -eu, -au',
    'Accord des adjectifs en -al (des repas normaux)',
    'Mots au pluriel hésitant : idéal, final',
  ],
  erreurs: [
    {
      erreur: 'Ajouter seulement un -s',
      exemple: 'des chevals',
      revele: 'L’élève applique la règle générale du pluriel ; la règle des noms en -al n’est pas connue.',
      remediation: 'Comparer des paires au singulier et au pluriel, puis faire verbaliser la transformation -al → -aux.',
      parcours: 'consolider',
    },
    {
      erreur: 'Écrire -aus ou -eaux',
      exemple: 'des chevaus, des cheveaux',
      revele: 'La transformation est connue à l’oral mais son orthographe n’est pas fixée.',
      remediation: 'Copie différée de quelques pluriels, en épelant le x final.',
      parcours: 'consolider',
    },
    {
      erreur: 'Réussir en liste, échouer dans la phrase',
      exemple: 'Les animals dorment.',
      revele: 'La règle est apprise mais pas encore mobilisée quand l’attention porte sur le sens.',
      remediation: 'Dictées de phrases courtes avec relecture ciblée sur les noms en -al.',
      parcours: 'entrainer',
    },
    {
      erreur: 'Appliquer -aux aux exceptions',
      exemple: 'des carnavaux, des « baux » pour des bals',
      revele: 'La règle générale est surgénéralisée ; les exceptions ne sont pas encore mémorisées.',
      remediation: 'Affichage des exceptions et tri justifié règle ou exception.',
      parcours: 'approfondir',
    },
  ],
  corpus: [
    { entree: 'un cheval', sortie: 'des chevaux', cas: 'regulier', frequence: 'frequent', remarque: '' },
    { entree: 'un journal', sortie: 'des journaux', cas: 'regulier', frequence: 'frequent', remarque: '' },
    { entree: 'un animal', sortie: 'des animaux', cas: 'regulier', frequence: 'frequent', remarque: '' },
    { entree: 'un hôpital', sortie: 'des hôpitaux', cas: 'regulier', frequence: 'frequent', remarque: 'garder l’accent circonflexe' },
    { entree: 'un canal', sortie: 'des canaux', cas: 'regulier', frequence: 'frequent', remarque: '' },
    { entree: 'un signal', sortie: 'des signaux', cas: 'regulier', frequence: 'frequent', remarque: '' },
    { entree: 'un local', sortie: 'des locaux', cas: 'regulier', frequence: 'rare', remarque: 'le nom : une salle' },
    { entree: 'un métal', sortie: 'des métaux', cas: 'regulier', frequence: 'rare', remarque: '' },
    { entree: 'un bal', sortie: 'des bals', cas: 'exception', frequence: 'frequent', remarque: '' },
    { entree: 'un festival', sortie: 'des festivals', cas: 'exception', frequence: 'frequent', remarque: '' },
    { entree: 'un carnaval', sortie: 'des carnavals', cas: 'exception', frequence: 'frequent', remarque: '' },
    { entree: 'un récital', sortie: 'des récitals', cas: 'exception', frequence: 'rare', remarque: '' },
    { entree: 'un chacal', sortie: 'des chacals', cas: 'exception', frequence: 'rare', remarque: '' },
    { entree: 'des chevals / des chevaux', sortie: 'des chevaux', cas: 'piege', frequence: 'frequent', remarque: 'forme fautive fréquente' },
  ],
  plans: [
    {
      parcours: 'consolider',
      intention: 'Fixer la transformation -al → -aux sur des noms très fréquents, sans exception.',
      contexte: 'Mots isolés : cheval, animal, canal, hôpital, signal',
      exceptions: 'Aucune',
      tache: 'Choisir la bonne forme, puis transformer',
      etayage: 'Rappel, exemple résolu, coup de pouce à chaque item',
    },
    {
      parcours: 'entrainer',
      intention: 'Appliquer la règle dans des groupes nominaux et des phrases, avec les trois exceptions de la leçon.',
      contexte: 'Groupes nominaux et phrases courtes',
      exceptions: 'bal, carnaval, festival',
      tache: 'Écrire le pluriel (tâche de l’exercice de départ), une justification',
      etayage: 'Rappel bref, coups de pouce sur les items difficiles',
    },
    {
      parcours: 'approfondir',
      intention: 'Distinguer règle et exceptions dans des phrases, corriger, justifier et réinvestir à l’écrit.',
      contexte: 'Phrases et production courte, mots moins fréquents',
      exceptions: 'bal, carnaval, festival, récital, chacal',
      tache: 'Corriger, justifier, classer, écrire',
      etayage: 'Aucun, sauf l’encadré « Je reprends »',
    },
  ],
  vigilance: ['Ne pas proposer idéal ni final, dont le pluriel hésite.', 'Ne pas proposer travail : il se termine par -ail, c’est une autre règle.'],
};

const itemsAlignes = (n) =>
  Array.from({ length: n }, (_, i) => ({
    numero: i + 1,
    mobilise_regle: true,
    reussite_sans_regle: false,
    hors_perimetre: false,
    reponse_juste: true,
    tache_reelle: 'transformer',
    commentaire: '',
  }));

export const CRITIQUE_DEMO = {
  synthese:
    'Les trois fiches servent l’objectif de séance et seulement lui. Tous les items exigent la règle et leurs réponses sont justes. L’exigence progresse de Consolider à Approfondir, et chaque passerelle mène bien au parcours suivant.',
  parcours: [
    { parcours: 'consolider', items: itemsAlignes(5), problemes: [], aRemplacer: [], verdict: 'conforme' },
    { parcours: 'entrainer', items: itemsAlignes(6), problemes: [], aRemplacer: [], verdict: 'conforme' },
    {
      parcours: 'approfondir',
      items: itemsAlignes(4),
      problemes: [
        {
          gravite: 'mineur',
          categorie: 'variables',
          localisation: 'item 3',
          constat: 'Récital est peu fréquent à ce niveau : vérifiez que le mot est connu des élèves.',
          correction: 'Remplacer au besoin par : Les festivals de l’été attirent du monde.',
        },
      ],
      aRemplacer: [],
      verdict: 'conforme',
    },
  ],
  progression: {
    coherente: true,
    commentaire: 'Mots isolés et règle générale, puis phrases et exceptions de la leçon, puis correction justifiée et réinvestissement.',
  },
  remplaces: {},
  revises: [],
  comptesRendus: {},
  date: null,
};

export const JOURNAL_DEMO = [
  { etape: 'analyse', statut: 'ok', detail: '14 exemples vérifiés, 4 erreurs typiques.' },
  { etape: 'redaction', statut: 'ok', detail: 'Consolider, S’entraîner, Approfondir et test de positionnement : rédigés.' },
  { etape: 'critique', statut: 'ok', detail: '15 items contrôlés, tous alignés. 1 remarque mineure.' },
  { etape: 'correction', statut: 'saute', detail: 'Aucune correction nécessaire.' },
  { etape: 'adaptation', statut: 'ok', detail: 'S’entraîner : version adaptée rédigée.' },
  { etape: 'relecture', statut: 'ok', detail: 'Aucun point à vérifier.' },
];
