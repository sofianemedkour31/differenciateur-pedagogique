// Réglages personnels, gardés dans le navigateur de l'enseignant.
const CLE_ALBERT = 'dp:cle-albert';

export function lireCleAlbert() {
  try {
    return localStorage.getItem(CLE_ALBERT) || '';
  } catch {
    return '';
  }
}

export function ecrireCleAlbert(cle) {
  try {
    if (cle) localStorage.setItem(CLE_ALBERT, cle.trim());
    else localStorage.removeItem(CLE_ALBERT);
  } catch {
    // stockage indisponible
  }
}
