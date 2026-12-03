// Cache local des générations : une même demande (exercice + réglages) n'est
// pas renvoyée à Albert, pour ménager le quota journalier.
import { VERSION_PROMPTS } from './prompts';

const PREFIXE = 'dp:cache:';
const INDEX = 'dp:cache:index';
const MAX = 40;

export async function cleCache(demande) {
  const texte = JSON.stringify({ v: VERSION_PROMPTS, ...demande });
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return Array.from(new Uint8Array(octets), (o) => o.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export function lireCache(cle) {
  try {
    const brut = localStorage.getItem(PREFIXE + cle);
    return brut ? JSON.parse(brut) : null;
  } catch {
    return null;
  }
}

export function ecrireCache(cle, valeur) {
  try {
    const index = JSON.parse(localStorage.getItem(INDEX) || '[]').filter((k) => k !== cle);
    index.push(cle);
    while (index.length > MAX) localStorage.removeItem(PREFIXE + index.shift());
    localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur));
    localStorage.setItem(INDEX, JSON.stringify(index));
  } catch {
    // stockage plein ou indisponible : on se passe du cache
  }
}
