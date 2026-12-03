// POST /api/generer : étape 2, rédaction de la fiche d'un parcours à partir de l'analyse.
import { routeAlbert } from '@/lib/routeAlbert';
import { MODELES } from '@/lib/albert';
import { FicheSchema, FICHE_JSON_SCHEMA, GenererEntree } from '@/lib/schemas';
import { systemeGeneration, utilisateurGeneration, VERSION_PROMPTS } from '@/lib/prompts';

export const config = { maxDuration: 300, api: { bodyParser: { sizeLimit: '1mb' } } };

export default routeAlbert({
  entree: GenererEntree,
  preparer: (d) => ({
    modele: MODELES.generation,
    systeme: systemeGeneration(d.niveau),
    utilisateur: utilisateurGeneration(d),
    schema: FicheSchema,
    jsonSchema: FICHE_JSON_SCHEMA,
    nom: 'fiche_parcours',
    temperature: Number(process.env.ALBERT_TEMPERATURE ?? 0.7),
    maxTokens: 10000,
    effort: 'medium',
  }),
  apres: (fiche, { donnees, meta }) => ({
    fiche: donnees.passerelles ? fiche : { ...fiche, plus_loin: null, reprise: null },
    meta: { ...meta, prompts: VERSION_PROMPTS },
  }),
});
