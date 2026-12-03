// Petites aides communes aux routes API (côté serveur).
import { createHash, timingSafeEqual } from 'crypto';

export function refuserAcces(req, res) {
  const code = process.env.ACCESS_CODE;
  if (!code) return false;
  const attendu = createHash('sha256').update(`dp:${code}`).digest('hex');
  const recu = req.cookies?.dp_acces || '';
  if (typeof recu === 'string' && /^[a-f0-9]{64}$/.test(recu) &&
      timingSafeEqual(Buffer.from(recu), Buffer.from(attendu))) return false;
  res.status(401).json({ erreur: 'Code d’accès requis.' });
  return true;
}

export function refuserMethode(req, res, methodes) {
  if (methodes.includes(req.method)) return false;
  res.setHeader('Allow', methodes.join(', '));
  res.status(405).json({ erreur: 'Méthode non autorisée.' });
  return true;
}

export function erreurValidation(res, zodError) {
  res.status(400).json({
    erreur: 'Les données envoyées sont incomplètes ou invalides.',
    details: zodError.issues.slice(0, 6).map((i) => `${i.path.join('.')} : ${i.message}`),
  });
}

export function repondreErreur(res, e) {
  let status = 500;
  if (e?.name === 'AlbertError') {
    // On ne renvoie jamais 401 au navigateur pour une clé Albert refusée :
    // ce code est réservé au code d'accès de l'application.
    status = [429, 503, 504].includes(e.status) ? e.status : 502;
    console.error('[albert]', e.status, e.message, e.details || '');
  } else if (e?.status >= 400 && e?.status < 600) {
    status = e.status;
    console.error('[api]', e.message);
  } else {
    console.error('[api]', e);
  }
  res.status(status).json({ erreur: e?.message || 'Erreur inattendue sur le serveur.', ...(e?.name === 'AlbertError' ? { code: e.code } : {}) });
}

/**
 * Clé Albert à utiliser : celle de l'enseignant (en-tête x-albert-key, saisie
 * dans « Réglages » et gardée dans son navigateur), sinon celle du serveur.
 * La clé transmise n'est ni enregistrée ni journalisée.
 */
export function cleAlbert(req) {
  const personnelle = req.headers?.['x-albert-key'];
  if (typeof personnelle === 'string' && personnelle.trim().length >= 10 && personnelle.length <= 400) {
    return personnelle.trim();
  }
  return process.env.ALBERT_API_KEY || undefined;
}
