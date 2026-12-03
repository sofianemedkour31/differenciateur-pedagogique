import { AlbertError } from './albert';

/** Conserve les contrôles d'alignement de la v5 sans valider un examen incomplet. */
export function raisonRemplacement(it) {
  const raisons = [];
  if (!it.reponse_juste) raisons.push('réponse attendue fausse ou incomplète');
  if (!it.mobilise_regle) raisons.push('ne demande pas d’appliquer la règle de l’objectif');
  if (it.reussite_sans_regle) raisons.push('peut être réussi sans la règle');
  if (it.hors_perimetre) raisons.push('fait travailler une notion hors périmètre');
  return raisons.length ? `${raisons.join(', ')}${it.commentaire ? ` (${it.commentaire})` : ''}` : null;
}

export function validerCritique(critique, donnees) {
  const presents = donnees.reglages.filter((r) => donnees.fiches[r.type]).map((r) => r.type);
  const parcours = presents.map((id) => {
    const examens = critique.parcours.filter((p) => p.parcours === id);
    if (examens.length !== 1) throw new AlbertError(`La critique du parcours ${id} est absente ou répétée. Relancez la critique.`, { code: 'CRITIQUE_INCOMPLETE' });
    const p = examens[0];
    const nombre = donnees.fiches[id].items.length;
    const numeros = new Set(p.items.map((it) => it.numero));
    if (donnees.portee !== 'comparaison' && (p.items.length !== nombre || numeros.size !== nombre || p.items.some((it) => it.numero < 1 || it.numero > nombre))) {
      throw new AlbertError(`Tous les items du parcours ${id} n’ont pas été examinés. Relancez la critique.`, { code: 'CRITIQUE_INCOMPLETE' });
    }
    const problemes = p.problemes.map((x) => ({ ...x }));
    const aRemplacer = donnees.portee === 'comparaison' ? [] : p.items
      .map((it) => ({ numero: it.numero, raison: raisonRemplacement(it) })).filter((x) => x.raison);
    return { ...p, statut: 'ok', problemes, aRemplacer,
      verdict: aRemplacer.length || problemes.some((x) => x.gravite !== 'mineur') ? 'a_corriger' : 'conforme' };
  });
  return { ...critique, parcours };
}
