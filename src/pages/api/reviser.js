// Révision reprise par cadre puis groupes de deux items ; aucune baisse du mode réflexion.
import { routeAlbert } from '@/lib/routeAlbert';
import { AlbertError, MODELES } from '@/lib/albert';
import { FicheSchema, FICHE_JSON_SCHEMA, FicheCadreSchema, FICHE_CADRE_JSON_SCHEMA, RemplacementSchema, REMPLACEMENT_JSON_SCHEMA, ReviserEntree } from '@/lib/schemas';
import { systemeGeneration, utilisateurRevision, utilisateurRevisionPartielle } from '@/lib/prompts';

export const config = { maxDuration: 300, api: { bodyParser: { sizeLimit: '1mb' } } };

export default routeAlbert({
  entree: ReviserEntree,
  preparer: (d) => ({
    modele: MODELES.generation,
    systeme: systemeGeneration(d.niveau),
    utilisateur: d.portee === 'complete' ? utilisateurRevision(d) : utilisateurRevisionPartielle(d),
    schema: d.portee === 'cadre' ? FicheCadreSchema : d.portee === 'items' ? RemplacementSchema : FicheSchema,
    jsonSchema: d.portee === 'cadre' ? FICHE_CADRE_JSON_SCHEMA : d.portee === 'items' ? REMPLACEMENT_JSON_SCHEMA : FICHE_JSON_SCHEMA,
    nom: d.portee === 'complete' ? 'fiche_revisee' : `revision_${d.portee}`,
    temperature: 0.4, maxTokens: 10000, effort: 'medium',
  }),
  apres: (r, { donnees: d, meta, raisonnement }) => {
    let fiche;
    if (d.portee === 'items') {
      const demandes = new Set(d.numeros);
      const items = r.items.filter((it) => demandes.has(it.numero));
      if (items.length !== demandes.size || new Set(items.map((it) => it.numero)).size !== demandes.size) {
        throw new AlbertError('Tous les items demandés n’ont pas été révisés. Les sous-étapes précédentes sont conservées.', { code: 'REVISION_INCOMPLETE' });
      }
      fiche = { ...d.fiche, items: d.fiche.items.map((it, i) => {
        const nouveau = items.find((x) => x.numero === i + 1);
        if (!nouveau) return it;
        const { numero: _n, ...corrige } = nouveau;
        return corrige;
      }) };
    } else fiche = d.portee === 'cadre' ? { ...r, items: d.fiche.items } : r;
    if (!d.passerelles) fiche = { ...fiche, plus_loin: null, reprise: null };
    return { fiche, compteRendu: raisonnement.slice(0, 2000), meta };
  },
});
