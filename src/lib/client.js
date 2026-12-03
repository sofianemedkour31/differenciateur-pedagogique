// Appels aux routes API depuis le navigateur.
import { lireCleAlbert } from './reglages';

export class ErreurAppel extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function appelerApi(url, { method = 'GET', body, timeoutMs = 130000, signal } = {}) {
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), timeoutMs);
  let reponse;
  try {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    const cle = lireCleAlbert();
    if (cle) headers['x-albert-key'] = cle;
    reponse = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: signal ? AbortSignal.any([signal, controleur.signal]) : controleur.signal,
    });
  } catch (e) {
    throw new ErreurAppel(
      signal?.aborted ? 'Requête annulée.' : e.name === 'AbortError' ? 'Le serveur met trop de temps à répondre.' : 'Connexion au serveur impossible.',
      0
    );
  } finally {
    clearTimeout(minuteur);
  }
  if (reponse.status === 204) return null;
  let data = null;
  try {
    data = await reponse.json();
  } catch {
    // réponse vide ou non JSON
  }
  if (reponse.status === 401 && typeof window !== 'undefined' && !url.startsWith('/api/acces')) {
    window.location.href = `/acces?suite=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  }
  if (!reponse.ok) {
    throw new ErreurAppel(data?.erreur || `Erreur ${reponse.status} du serveur.`, reponse.status, data?.code);
  }
  return data;
}

/** Réduit une photo avant envoi (côté le plus long : 1800 px, JPEG). */
export function compresserImage(fichier, max = 1800) {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    lecteur.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Ce fichier n’est pas une image lisible.'));
      img.onload = () => {
        const echelle = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * echelle);
        canvas.height = Math.round(img.height * echelle);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = lecteur.result;
    };
    lecteur.readAsDataURL(fichier);
  });
}

export function telechargerJSON(objet, nom) {
  const blob = new Blob([JSON.stringify(objet, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const slug = (t) =>
  String(t || 'fiche')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50) || 'fiche';
