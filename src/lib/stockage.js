// Bibliothèque de fiches, enregistrée uniquement dans le navigateur de l'enseignant.
// Chaque collègue a donc sa propre bibliothèque ; l'échange passe par des fichiers JSON.
import { titreProjet } from './projet';
import { validerProjetImporte } from './importation';

const CLE = 'dp:bibliotheque';
export const FORMAT_FICHE = 'differenciateur-fiche';
export const FORMAT_BIBLIOTHEQUE = 'differenciateur-bibliotheque';

function lire() {
  try {
    const liste = JSON.parse(localStorage.getItem(CLE) || '[]');
    return Array.isArray(liste) ? liste : [];
  } catch {
    return [];
  }
}

function ecrire(liste) {
  try {
    localStorage.setItem(CLE, JSON.stringify(liste));
  } catch {
    throw new Error(
      'Le stockage du navigateur est plein. Exportez votre bibliothèque, puis supprimez les fiches dont vous n’avez plus besoin.'
    );
  }
}

const nouvelId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const maintenant = () => new Date().toISOString();

function versEnregistrement(projet) {
  const { id, ...donnees } = projet;
  return {
    titre: titreProjet(projet).slice(0, 200),
    notion: projet.notion || '',
    niveau: projet.niveau || '',
    donnees: {
      ...donnees,
      signalements: (projet.signalements ?? []).filter((s) => s.statut === 'ouvert'),
    },
  };
}

export function listerFiches() {
  return lire().map(({ donnees, ...meta }) => ({
    ...meta,
    parcours: Object.keys(donnees?.fiches ?? {}).filter((p) => donnees.fiches[p]),
  }));
}

export function chargerFiche(id) {
  const ligne = lire().find((f) => f.id === id);
  if (!ligne) throw new Error('Cette fiche n’existe plus dans la bibliothèque de ce navigateur.');
  return { ...ligne.donnees, id: ligne.id };
}

export function enregistrerFiche(projet) {
  const liste = lire();
  const corps = versEnregistrement(projet);
  const date = maintenant();
  const existante = projet.id && liste.find((f) => f.id === projet.id);
  let id;
  if (existante) {
    id = existante.id;
    Object.assign(existante, corps, { updated_at: date });
  } else {
    id = nouvelId();
    liste.push({ id, ...corps, created_at: date, updated_at: date });
  }
  ecrire(liste.sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
  return id;
}

export function dupliquerFiche(id) {
  const liste = lire();
  const source = liste.find((f) => f.id === id);
  if (!source) return null;
  const date = maintenant();
  const copie = {
    ...structuredClone(source),
    id: nouvelId(),
    titre: `${source.titre} (copie)`,
    created_at: date,
    updated_at: date,
  };
  copie.donnees.titre = copie.titre;
  ecrire([copie, ...liste]);
  return copie.id;
}

export function supprimerFiche(id) {
  ecrire(lire().filter((f) => f.id !== id));
}

/** Fichier d'échange pour une seule fiche (à envoyer à un collègue). */
export function exporterFiche(projet) {
  const { id, ...donnees } = projet;
  return { format: FORMAT_FICHE, version: 4, exporteLe: maintenant(), projet: donnees };
}

/** Sauvegarde complète de la bibliothèque de ce navigateur. */
export function exporterBibliotheque() {
  return { format: FORMAT_BIBLIOTHEQUE, version: 4, exporteLe: maintenant(), fiches: lire() };
}

/**
 * Importe un fichier exporté (une fiche ou une bibliothèque entière).
 * Les fiches importées reçoivent un nouvel identifiant : rien n'est écrasé.
 */
export function importerDonnees(json) {
  let projets = [];
  if (json?.format === FORMAT_FICHE && json.projet) projets = [json.projet];
  else if (json?.format === FORMAT_BIBLIOTHEQUE && Array.isArray(json.fiches)) projets = json.fiches.map((f) => f?.donnees);
  else if (json?.fiches && json?.parcours) projets = [json];
  if (!projets.length) throw new Error('Ce fichier ne contient aucune fiche du différenciateur.');
  // Tout valider avant la première écriture pour éviter les imports partiels.
  projets = projets.map(validerProjetImporte);

  const liste = lire();
  const date = maintenant();
  for (const projet of projets) {
    liste.push({ id: nouvelId(), ...versEnregistrement({ ...projet, id: null }), created_at: date, updated_at: date });
  }
  ecrire(liste.sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
  return projets.length;
}

// Brouillon en cours, restauré à la réouverture de la page.
const CLE_BROUILLON = 'dp:brouillon';
export function lireBrouillon() {
  try {
    return JSON.parse(localStorage.getItem(CLE_BROUILLON) || 'null');
  } catch {
    return null;
  }
}
export function ecrireBrouillon(projet) {
  try {
    localStorage.setItem(CLE_BROUILLON, JSON.stringify(projet));
  } catch {
    // brouillon non sauvegardé : sans conséquence
  }
}
export function effacerBrouillon() {
  try {
    localStorage.removeItem(CLE_BROUILLON);
  } catch {
    // rien à faire
  }
}
