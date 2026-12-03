// Modèle de données côté navigateur : un « projet » regroupe l'exercice de départ,
// les réglages et les fiches générées pour chaque parcours.
import { PARCOURS } from './pedagogie';
import { EXERCICE_EXEMPLE, NOTION_EXEMPLE } from './exemple';

export const uid = () => Math.random().toString(36).slice(2, 9);

export function projetVide() {
  return {
    id: null,
    titre: '',
    source: EXERCICE_EXEMPLE,
    notion: NOTION_EXEMPLE,
    niveau: 'CE2',
    lecon: '',
    parcours: Object.fromEntries(PARCOURS.map((p) => [p.id, { ...p.defaut }])),
    mode: 'approfondie',
    fiches: { soutien: null, defi: null, accessible: null },
    analyse: null,
    critique: null,
    journal: [],
    meta: {},
    signalements: [],
    majLe: null,
  };
}

/** Ajoute des identifiants stables aux étapes et aux items (clé React, signalements). */
export function preparerFiche(fiche) {
  if (!fiche) return null;
  return {
    ...fiche,
    consigne: (fiche.consigne ?? []).map((e) => ({ uid: e.uid ?? uid(), ...e })),
    items: (fiche.items ?? []).map((it) => ({ uid: it.uid ?? uid(), coup_de_pouce: '', ...it })),
    criteres: fiche.criteres ?? [],
  };
}

export function titreProjet(projet) {
  return (
    projet.titre?.trim() ||
    projet.fiches?.soutien?.titre ||
    projet.fiches?.defi?.titre ||
    projet.notion ||
    'Fiche sans titre'
  );
}

export const parcoursAvecFiche = (projet) => PARCOURS.filter((p) => projet.fiches?.[p.id]);

// ---------------------------------------------------------------------------
// Adresse d'un champ : « soutien:items:k3f9x:reponse », « defi:criteres:1 »…
// ---------------------------------------------------------------------------

export const cleChamp = ({ p, c, uid: u, i, k }) =>
  [p, c, u ?? (i !== undefined ? String(i) : null), k].filter((x) => x !== null && x !== undefined).join(':');

export function analyserCle(cle) {
  const [p, c, a, b] = cle.split(':');
  if (c === 'consigne' || c === 'items') return { p, c, uid: a, k: b };
  if (c === 'criteres') return { p, c, i: Number(a) };
  if (c === 'exemple' || c === 'production') return { p, c, k: a };
  return { p, c };
}

export function lireChamp(fiche, ref) {
  if (!fiche) return undefined;
  switch (ref.c) {
    case 'consigne':
    case 'items':
      return fiche[ref.c].find((x) => x.uid === ref.uid)?.[ref.k];
    case 'criteres':
      return fiche.criteres[ref.i];
    case 'exemple':
    case 'production':
      return fiche[ref.c]?.[ref.k];
    default:
      return fiche[ref.c];
  }
}

export function ecrireChamp(fiche, ref, valeur) {
  switch (ref.c) {
    case 'consigne':
    case 'items':
      return {
        ...fiche,
        [ref.c]: fiche[ref.c].map((x) => (x.uid === ref.uid ? { ...x, [ref.k]: valeur } : x)),
      };
    case 'criteres':
      return { ...fiche, criteres: fiche.criteres.map((x, i) => (i === ref.i ? valeur : x)) };
    case 'exemple':
    case 'production':
      return fiche[ref.c] ? { ...fiche, [ref.c]: { ...fiche[ref.c], [ref.k]: valeur } } : fiche;
    default:
      return { ...fiche, [ref.c]: valeur };
  }
}

/** Liste à plat des champs rédigés d'une fiche, pour la relecture et les libellés. */
export function champsDeFiche(p, fiche) {
  if (!fiche) return [];
  const champs = [];
  const ajouter = (ref, nature, libelle) => {
    const texte = lireChamp(fiche, ref);
    if (typeof texte === 'string' && texte.trim()) {
      champs.push({ cle: cleChamp(ref), ref, nature, libelle, texte });
    }
  };
  ajouter({ p, c: 'titre' }, 'titre', 'Titre');
  ajouter({ p, c: 'objectif' }, 'objectif', 'Objectif');
  ajouter({ p, c: 'rappel' }, 'rappel', 'Rappel');
  if (fiche.exemple) {
    ajouter({ p, c: 'exemple', k: 'enonce' }, 'enonce', 'Exemple, énoncé');
    ajouter({ p, c: 'exemple', k: 'reponse' }, 'reponse', 'Exemple, réponse');
  }
  fiche.consigne.forEach((e, n) => ajouter({ p, c: 'consigne', uid: e.uid, k: 'texte' }, 'consigne', `Consigne, étape ${n + 1}`));
  fiche.items.forEach((it, n) => {
    ajouter({ p, c: 'items', uid: it.uid, k: 'enonce' }, 'enonce', `Item ${n + 1}, énoncé`);
    ajouter({ p, c: 'items', uid: it.uid, k: 'reponse' }, 'reponse', `Item ${n + 1}, réponse`);
    ajouter({ p, c: 'items', uid: it.uid, k: 'coup_de_pouce' }, 'aide', `Item ${n + 1}, coup de pouce`);
  });
  if (fiche.production) ajouter({ p, c: 'production', k: 'consigne' }, 'production', 'Production écrite');
  fiche.criteres.forEach((_, n) => ajouter({ p, c: 'criteres', i: n }, 'critere', `Critère ${n + 1}`));
  return champs;
}

export function libelleChamp(projet, cle) {
  const ref = analyserCle(cle);
  return champsDeFiche(ref.p, projet.fiches[ref.p]).find((c) => c.cle === cle)?.libelle ?? 'Champ supprimé';
}
