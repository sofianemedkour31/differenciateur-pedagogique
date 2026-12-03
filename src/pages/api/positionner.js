// POST /api/positionner : test de positionnement, pour répartir les élèves selon leurs erreurs.
import { routeAlbert } from '@/lib/routeAlbert';
import { MODELES } from '@/lib/albert';
import { PositionnementSchema, POSITIONNEMENT_JSON_SCHEMA, PositionnerEntree } from '@/lib/schemas';
import { systemeGeneration, utilisateurPositionnement } from '@/lib/prompts';

export const config = { maxDuration: 300 };

export default routeAlbert({
  entree: PositionnerEntree,
  preparer: (d) => ({
    modele: MODELES.generation,
    systeme: systemeGeneration(d.niveau),
    utilisateur: utilisateurPositionnement(d),
    schema: PositionnementSchema,
    jsonSchema: POSITIONNEMENT_JSON_SCHEMA,
    nom: 'test_positionnement',
    temperature: 0.5,
    maxTokens: 8000,
    effort: 'medium',
  }),
  apres: (test, { meta }) => ({ test, meta }),
});
