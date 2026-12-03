// POST /api/ocr : transcrit la photo d'un exercice papier.
import { cleAlbert, refuserAcces, refuserMethode, repondreErreur } from '@/lib/api';
import { transcrireImage } from '@/lib/albert';

export const config = { maxDuration: 60, api: { bodyParser: { sizeLimit: '8mb' } } };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;
  const image = req.body?.image;
  if (typeof image !== 'string' || !/^data:image\/(png|jpe?g|webp);base64,/.test(image)) {
    return res.status(400).json({ erreur: 'Envoyez une image PNG, JPEG ou WebP.' });
  }
  try {
    const texte = await transcrireImage(image, cleAlbert(req));
    if (!texte) return res.status(422).json({ erreur: 'Aucun texte reconnu sur cette image.' });
    res.status(200).json({ texte });
  } catch (e) {
    repondreErreur(res, e);
  }
}
