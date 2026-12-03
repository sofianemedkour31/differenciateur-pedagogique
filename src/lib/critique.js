import { AlbertError } from './albert';

/** Refuse les examens incomplets et rend toute réponse jugée fausse bloquante. */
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
    for (const it of p.items.filter((i) => !i.reponse_juste && i.numero <= nombre)) {
      const existant = problemes.find((x) => x.categorie === 'reponse' && new RegExp(`\\b${it.numero}\\b`).test(x.localisation));
      if (existant) existant.gravite = 'bloquant';
      else problemes.push({ gravite: 'bloquant', categorie: 'reponse', localisation: `item ${it.numero}`,
        constat: it.commentaire || 'Réponse attendue jugée fausse ou incomplète.', correction: '' });
    }
    return { ...p, statut: 'ok', problemes, verdict: problemes.some((x) => x.gravite !== 'mineur') ? 'a_reviser' : 'conforme' };
  });
  return { ...critique, parcours };
}
