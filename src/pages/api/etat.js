// GET /api/etat : configuration visible dans l'interface (aucun secret).
import { albertConfigure, MODELES } from '@/lib/albert';
import { grammalecteConfigure } from '@/lib/grammalecte';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    cleServeur: albertConfigure(),
    reflexion: process.env.ALBERT_REFLEXION !== 'off',
    modeles: MODELES,
    grammalecte: grammalecteConfigure(),
    acces: Boolean(process.env.ACCESS_CODE),
  });
}
