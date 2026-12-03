// POST /api/remplacer : remplace seulement les items désignés (par la critique ou par l'enseignant).
// Le reste de la fiche n'est pas renvoyé au modèle pour réécriture : il ne peut pas changer.
import { routeAlbert } from '@/lib/routeAlbert';
import { MODELES } from '@/lib/albert';
import { RemplacementSchema, REMPLACEMENT_JSON_SCHEMA, RemplacerEntree } from '@/lib/schemas';
import { systemeGeneration, utilisateurRemplacement } from '@/lib/prompts';

export const config = { maxDuration: 300, api: { bodyParser: { sizeLimit: '1mb' } } };

export default routeAlbert({
  entree: RemplacerEntree,
  preparer: (d) => ({
    modele: MODELES.generation,
    systeme: systemeGeneration(d.niveau),
    utilisateur: utilisateurRemplacement(d),
    schema: RemplacementSchema,
    jsonSchema: REMPLACEMENT_JSON_SCHEMA,
    nom: 'remplacement_items',
    temperature: 0.5,
    maxTokens: 8000,
    effort: 'medium',
  }),
  apres: (r, { donnees, meta, raisonnement }) => {
    const demandes = new Set(donnees.items.map((x) => x.numero));
    // On ne garde que les items demandés, une seule fois chacun.
    const vus = new Set();
    const items = r.items.filter((it) => demandes.has(it.numero) && !vus.has(it.numero) && vus.add(it.numero));
    return { items, compteRendu: raisonnement.slice(0, 1500), meta };
  },
});
