// POST /api/acces : vérifie le code d'accès et pose un cookie de session.
// DELETE /api/acces : se déconnecter.
import { createHash, timingSafeEqual } from 'crypto';
import { refuserMethode } from '@/lib/api';

const empreinte = (code) => createHash('sha256').update(`dp:${code}`).digest('hex');

export default function handler(req, res) {
  if (refuserMethode(req, res, ['POST', 'DELETE'])) return;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', `dp_acces=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
    return res.status(204).end();
  }

  const attendu = process.env.ACCESS_CODE;
  if (!attendu) return res.status(200).json({ ok: true });

  const recu = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  const a = Buffer.from(empreinte(recu));
  const b = Buffer.from(empreinte(attendu));
  if (!recu || !timingSafeEqual(a, b)) {
    return res.status(401).json({ erreur: 'Code d’accès incorrect.' });
  }
  const quatreVingtDixJours = 60 * 60 * 24 * 90;
  res.setHeader(
    'Set-Cookie',
    `dp_acces=${empreinte(attendu)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${quatreVingtDixJours}${secure}`
  );
  res.status(200).json({ ok: true });
}
