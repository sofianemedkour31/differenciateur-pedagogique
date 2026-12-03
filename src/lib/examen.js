import { appelerApi } from './client';
import { PARCOURS } from './pedagogie';

const BLOQUANTES = new Set(['ALBERT_KEY_MISSING', 'ALBERT_KEY_REJECTED', 'ALBERT_QUOTA', 'ALBERT_REASONING_REQUIRED', 'CRITIQUE_MODEL_REQUIRED']);
const nom = (id) => PARCOURS.find((p) => p.id === id)?.nom ?? id;

/** Un examen complet par requête, puis une comparaison globale ; aucune baisse de réflexion. */
export async function examinerFiches({ contexte, analyse, reglages, fiches, onProgression }) {
  const examens = [];
  const avertissements = [];
  let arret = '';
  for (const [i, r] of reglages.entries()) {
    onProgression?.(`Examen approfondi de ${nom(r.type)} (${i + 1}/${reglages.length}).`);
    try {
      if (arret) throw new Error('Examen non lancé après une erreur de clé, de quota ou de configuration.');
      const { critique } = await appelerApi('/api/critiquer', { method: 'POST',
        body: { ...contexte, analyse, reglages: [r], fiches: { [r.type]: fiches[r.type] }, portee: 'parcours' }, timeoutMs: 300000 });
      const p = critique.parcours.find((p) => p.parcours === r.type);
      if (!p) throw new Error('Ce parcours n’a pas été examiné.');
      examens.push({ ...p, statut: 'ok', synthese: critique.synthese });
    } catch (e) {
      if (BLOQUANTES.has(e.code)) arret = e.message;
      const erreur = String(e.message).slice(0, 800);
      avertissements.push(`${nom(r.type)} : ${erreur}`);
      examens.push({ parcours: r.type, statut: 'erreur', erreur, verdict: 'a_corriger', items: [], aRemplacer: [], problemes: [] });
    }
  }

  let comparaison = null;
  if (reglages.length > 1 && examens.some((p) => p.statut === 'ok') && !arret) {
    onProgression?.('Comparaison globale de la progression entre les parcours.');
    try {
      comparaison = (await appelerApi('/api/critiquer', { method: 'POST',
        body: { ...contexte, analyse, reglages, fiches, portee: 'comparaison' }, timeoutMs: 300000 })).critique;
    } catch (e) {
      if (BLOQUANTES.has(e.code)) arret = e.message;
      avertissements.push(`Comparaison globale : ${e.message}`);
    }
  } else if (reglages.length > 1) {
    avertissements.push('La comparaison globale n’a pas pu être effectuée.');
  }

  for (const p of examens) {
    const communs = comparaison?.parcours.find((c) => c.parcours === p.parcours)?.problemes ?? [];
    for (const probleme of communs) {
      const existant = p.problemes.find((x) => x.categorie === probleme.categorie && x.localisation === probleme.localisation && x.constat === probleme.constat);
      if (!existant) p.problemes.push(probleme);
      else if (probleme.gravite === 'bloquant' || (probleme.gravite === 'important' && existant.gravite === 'mineur')) existant.gravite = probleme.gravite;
    }
    if (p.statut === 'ok') p.verdict = p.aRemplacer?.length || p.problemes.some((x) => x.gravite !== 'mineur') ? 'a_corriger' : 'conforme';
  }
  const critique = {
    synthese: comparaison?.synthese ?? (reglages.length === 1 ? 'Examen approfondi du parcours demandé.' : 'Examens individuels des parcours. La comparaison globale reste à vérifier.'),
    parcours: examens,
    progression: comparaison?.progression ?? { coherente: false, commentaire: reglages.length === 1
      ? 'Un seul parcours : comparaison entre parcours non applicable.' : 'La progression entre les parcours n’a pas été vérifiée.' },
    verification_progression: Boolean(comparaison),
  };
  return { critique, avertissements, arret };
}
