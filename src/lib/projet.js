// Modèle de données côté navigateur : un « projet » regroupe l'objectif de séance,
// l'exercice de départ, les réglages et les documents générés.
import { ORDRE_DOCUMENTS, PARCOURS } from './pedagogie';
import { EXERCICE_EXEMPLE, NOTION_EXEMPLE, OBJECTIF_EXEMPLE, PERIMETRE_EXEMPLE } from './exemple';

export const uid = () => Math.random().toString(36).slice(2, 9);

export const OPTIONS_DEFAUT = { positionnement: true, passerelles: true, references: true };

export function projetVide() {
  return {
    id: null,
    version: 5,
    titre: '',
    objectif: OBJECTIF_EXEMPLE,
    competence: '',
    perimetre: PERIMETRE_EXEMPLE,
    source: EXERCICE_EXEMPLE,
    notion: NOTION_EXEMPLE,
    niveau: 'CE2',
    lecon: '',
    parcours: Object.fromEntries(PARCOURS.map((p) => [p.id, { ...p.defaut }])),
    options: { ...OPTIONS_DEFAUT },
    mode: 'approfondie',
    fiches: {},
    analyse: null,
    critique: null,
    journal: [],
    meta: {},
    signalements: [],
    majLe: null,
  };
}

const BLOOM_VERS_TACHE = { 1: 'reconnaitre', 2: 'choisir', 3: 'transformer', 4: 'classer', 5: 'justifier', 6: 'produire' };

/** Ouvre un projet enregistré par une version précédente de l'application. */
export function migrerProjet(p) {
  if (!p || p.version >= 5 || p.parcours?.consolider || p.parcours?.entrainer || p.parcours?.approfondir) return { ...projetVide(), ...p, options: { ...OPTIONS_DEFAUT, ...p?.options } };
  const anciens = { soutien: 'consolider', defi: 'approfondir', accessible: 'consolider_adapte' };
  const fiches = {};
  for (const [ancien, nouveau] of Object.entries(anciens)) {
    const f = p.fiches?.[ancien];
    if (f) fiches[nouveau] = { ...f, items: f.items.map(({ bloom, bloom_verifie: _b, ...it }) => ({ ...it, tache: BLOOM_VERS_TACHE[bloom] ?? 'transformer' })) };
  }
  const base = projetVide();
  return {
    ...base,
    id: p.id ?? null,
    titre: p.titre ?? '',
    objectif: p.analyse?.objectif ?? '',
    source: p.source ?? base.source,
    notion: p.notion ?? '',
    niveau: p.niveau ?? 'CE2',
    lecon: p.lecon ?? '',
    parcours: {
      consolider: { ...base.parcours.consolider, actif: Boolean(fiches.consolider || fiches.consolider_adapte), adapte: Boolean(fiches.consolider_adapte) },
      entrainer: { ...base.parcours.entrainer, actif: false },
      approfondir: { ...base.parcours.approfondir, actif: Boolean(fiches.approfondir) },
    },
    options: { ...OPTIONS_DEFAUT, positionnement: false },
    mode: p.mode ?? base.mode,
    historiqueV4: { analyse: p.analyse ?? null, critique: p.critique ?? null, journal: p.journal ?? [] },
    fiches,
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

/** Documents à afficher et à imprimer, dans l'ordre, selon les réglages. */
export function documentsActifs(projet) {
  return ORDRE_DOCUMENTS.filter((id) => {
    if (!projet.fiches?.[id]) return false;
    if (id === 'positionnement') return projet.options?.positionnement !== false;
    const base = id.replace(/_adapte$/, '');
    const r = projet.parcours?.[base];
    return r?.actif && (id === base || r.adapte);
  });
}

export function titreProjet(projet) {
  return (
    projet.titre?.trim() ||
    projet.fiches?.entrainer?.titre ||
    projet.fiches?.consolider?.titre ||
    projet.notion ||
    'Fiches sans titre'
  );
}

// ---------------------------------------------------------------------------
// Adresse d'un champ : « entrainer:items:k3f9x:reponse », « approfondir:criteres:1 »…
// ---------------------------------------------------------------------------

const OBJETS = ['exemple', 'production', 'plus_loin', 'reprise'];

export const cleChamp = ({ p, c, uid: u, i, k }) =>
  [p, c, u ?? (i !== undefined ? String(i) : null), k].filter((x) => x !== null && x !== undefined).join(':');

export function analyserCle(cle) {
  const [p, c, a, b] = cle.split(':');
  if (c === 'consigne' || c === 'items') return { p, c, uid: a, k: b };
  if (c === 'criteres') return { p, c, i: Number(a) };
  if (OBJETS.includes(c)) return { p, c, k: a };
  return { p, c };
}

export function lireChamp(fiche, ref) {
  if (!fiche) return undefined;
  if (ref.c === 'consigne' || ref.c === 'items') return fiche[ref.c]?.find((x) => x.uid === ref.uid)?.[ref.k];
  if (ref.c === 'criteres') return fiche.criteres?.[ref.i];
  if (OBJETS.includes(ref.c)) return fiche[ref.c]?.[ref.k];
  return fiche[ref.c];
}

export function ecrireChamp(fiche, ref, valeur) {
  if (ref.c === 'consigne' || ref.c === 'items') {
    return { ...fiche, [ref.c]: fiche[ref.c].map((x) => (x.uid === ref.uid ? { ...x, [ref.k]: valeur } : x)) };
  }
  if (ref.c === 'criteres') return { ...fiche, criteres: fiche.criteres.map((x, i) => (i === ref.i ? valeur : x)) };
  if (OBJETS.includes(ref.c)) return fiche[ref.c] ? { ...fiche, [ref.c]: { ...fiche[ref.c], [ref.k]: valeur } } : fiche;
  return { ...fiche, [ref.c]: valeur };
}

/** Liste à plat des champs rédigés d'un document, pour la relecture et les libellés. */
export function champsDeFiche(p, fiche) {
  if (!fiche) return [];
  const champs = [];
  const ajouter = (ref, nature, libelle) => {
    const texte = lireChamp(fiche, ref);
    if (typeof texte === 'string' && texte.trim()) champs.push({ cle: cleChamp(ref), ref, nature, libelle, texte });
  };
  ajouter({ p, c: 'titre' }, 'titre', 'Titre');
  ajouter({ p, c: 'objectif' }, 'objectif', 'Objectif');
  ajouter({ p, c: 'rappel' }, 'rappel', 'Rappel');
  if (fiche.exemple) {
    ajouter({ p, c: 'exemple', k: 'enonce' }, 'enonce', 'Exemple, énoncé');
    ajouter({ p, c: 'exemple', k: 'reponse' }, 'reponse', 'Exemple, réponse');
  }
  (fiche.consigne ?? []).forEach((e, n) => ajouter({ p, c: 'consigne', uid: e.uid, k: 'texte' }, 'consigne', `Consigne, étape ${n + 1}`));
  (fiche.items ?? []).forEach((it, n) => {
    ajouter({ p, c: 'items', uid: it.uid, k: 'enonce' }, 'enonce', `Item ${n + 1}, énoncé`);
    ajouter({ p, c: 'items', uid: it.uid, k: 'reponse' }, 'reponse', `Item ${n + 1}, réponse`);
    ajouter({ p, c: 'items', uid: it.uid, k: 'coup_de_pouce' }, 'aide', `Item ${n + 1}, coup de pouce`);
    ajouter({ p, c: 'items', uid: it.uid, k: 'erreur_revelatrice' }, 'aide', `Item ${n + 1}, erreur révélatrice`);
  });
  if (fiche.production) ajouter({ p, c: 'production', k: 'consigne' }, 'production', 'Production écrite');
  if (fiche.plus_loin) {
    ajouter({ p, c: 'plus_loin', k: 'enonce' }, 'passerelle', 'Je vais plus loin, énoncé');
    ajouter({ p, c: 'plus_loin', k: 'reponse' }, 'reponse', 'Je vais plus loin, réponse');
  }
  if (fiche.reprise) {
    ajouter({ p, c: 'reprise', k: 'conseil' }, 'passerelle', 'Je reprends, conseil');
    ajouter({ p, c: 'reprise', k: 'exemple_enonce' }, 'enonce', 'Je reprends, exemple');
    ajouter({ p, c: 'reprise', k: 'exemple_reponse' }, 'reponse', 'Je reprends, réponse de l’exemple');
  }
  ajouter({ p, c: 'regle_decision' }, 'consigne', 'Règle de répartition');
  (fiche.criteres ?? []).forEach((_, n) => ajouter({ p, c: 'criteres', i: n }, 'critere', `Critère ${n + 1}`));
  return champs;
}

export function libelleChamp(projet, cle) {
  const ref = analyserCle(cle);
  return champsDeFiche(ref.p, projet.fiches[ref.p]).find((c) => c.cle === cle)?.libelle ?? 'Champ supprimé';
}
