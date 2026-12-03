// POST /api/reviser : révision complète d'une fiche quand la critique relève des problèmes
// qui ne se règlent pas en remplaçant des items (variables, consigne, passerelles, longueur).
import { routeAlbert } from '@/lib/routeAlbert';
import { MODELES } from '@/lib/albert';
import { FicheSchema, FICHE_JSON_SCHEMA, ReviserEntree } from '@/lib/schemas';
import { systemeGeneration, utilisateurRevision } from '@/lib/prompts';

export const config = { maxDuration: 300, api: { bodyParser: { sizeLimit: '1mb' } } };

export default routeAlbert({
  entree: ReviserEntree,
  preparer: (d) => ({
    modele: MODELES.generation,
    systeme: systemeGeneration(d.niveau),
    utilisateur: utilisateurRevision(d),
    schema: FicheSchema,
    jsonSchema: FICHE_JSON_SCHEMA,
    nom: 'fiche_revisee',
    temperature: 0.4,
    maxTokens: 10000,
    effort: 'medium',
  }),
  apres: (fiche, { donnees, meta, raisonnement }) => ({
    fiche: donnees.passerelles ? fiche : { ...fiche, plus_loin: null, reprise: null },
    compteRendu: raisonnement.slice(0, 2000),
    meta,
  }),
});
