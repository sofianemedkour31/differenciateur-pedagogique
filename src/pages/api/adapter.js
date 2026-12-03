// POST /api/adapter : version adaptée d'un parcours (ULIS, PAP, PPS).
// Même niveau de maîtrise visé, accès facilité : FALC, consigne fractionnée, quantité réduite.
import { routeAlbert } from '@/lib/routeAlbert';
import { MODELES } from '@/lib/albert';
import { AdapterEntree, FicheSchema, FICHE_JSON_SCHEMA } from '@/lib/schemas';
import { systemeGeneration, utilisateurAdaptation } from '@/lib/prompts';

export const config = { maxDuration: 300, api: { bodyParser: { sizeLimit: '1mb' } } };

export default routeAlbert({
  entree: AdapterEntree,
  preparer: (d) => ({
    modele: MODELES.generation,
    systeme: systemeGeneration(d.niveau),
    utilisateur: utilisateurAdaptation(d),
    schema: FicheSchema,
    jsonSchema: FICHE_JSON_SCHEMA,
    nom: 'fiche_adaptee',
    temperature: 0.4,
    maxTokens: 10000,
    effort: 'medium',
  }),
  apres: (fiche, { meta }) => ({ fiche: { ...fiche, reprise: null }, meta }),
});
