// POST /api/critiquer : étape 3, critique croisée de toutes les fiches par un autre modèle
// que le rédacteur, selon une grille (justesse, objectif, Bloom, étayage, FALC, progression…).
import { cleAlbert, refuserAcces, refuserMethode, erreurValidation, repondreErreur } from '@/lib/api';
import { chatJSON, MODELES } from '@/lib/albert';
import { CritiquerEntree, CritiqueSchema, CRITIQUE_JSON_SCHEMA } from '@/lib/schemas';
import { systemeCritique, utilisateurCritique } from '@/lib/prompts';

export const config = { maxDuration: 300, api: { bodyParser: { sizeLimit: '1mb' } } };

export default async function handler(req, res) {
  if (refuserMethode(req, res, ['POST'])) return;
  if (refuserAcces(req, res)) return;
  const entree = CritiquerEntree.safeParse(req.body);
  if (!entree.success) return erreurValidation(res, entree.error);
  const donnees = entree.data;
  const presents = donnees.reglages.filter((r) => donnees.fiches[r.type]).map((r) => r.type);
  if (!presents.length) return res.status(400).json({ erreur: 'Aucune fiche à examiner.' });

  const debut = Date.now();
  try {
    const r = await chatJSON({
      modele: MODELES.raisonnement,
      systeme: systemeCritique(donnees.niveau),
      utilisateur: utilisateurCritique(donnees),
      schema: CritiqueSchema,
      jsonSchema: CRITIQUE_JSON_SCHEMA,
      nom: 'critique_pedagogique',
      temperature: 0.2,
      maxTokens: 14000,
      timeoutMs: 120000,
      budgetMs: 270000,
      effort: 'high',
      cle: cleAlbert(req),
    });
    const { raisonnement, ...critique } = r.donnees;
    // On ne garde que les parcours effectivement examinés, et le verdict suit la gravité.
    critique.parcours = critique.parcours
      .filter((p) => presents.includes(p.parcours))
      .map((p) => {
        const problemes = [...p.problemes];
        // Une réponse jugée fausse dans la grille devient un problème bloquant, même si le modèle l'a oublié.
        for (const it of p.items.filter((i) => !i.reponse_juste)) {
          const dejaListe = problemes.some((x) => x.categorie === 'reponse' && new RegExp(`\\b${it.numero}\\b`).test(x.localisation));
          if (!dejaListe) {
            problemes.push({
              gravite: 'bloquant',
              categorie: 'reponse',
              localisation: `item ${it.numero}`,
              constat: it.commentaire || 'Réponse attendue jugée fausse ou incomplète.',
              correction: '',
            });
          }
        }
        return { ...p, problemes, verdict: problemes.some((x) => x.gravite !== 'mineur') ? 'a_reviser' : 'conforme' };
      });
    res.status(200).json({
      critique,
      meta: { modele: r.modele, reflexion: r.reflexion, brouillon: raisonnement.length, duree: Date.now() - debut },
    });
  } catch (e) {
    repondreErreur(res, e);
  }
}
