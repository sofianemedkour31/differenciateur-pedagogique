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
