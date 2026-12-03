// Orchestration de la démarche réflexive, étape par étape, depuis le navigateur.
// Chaque étape est une route API distincte : l'enseignant voit la progression,
// et aucune fonction serveur ne dépasse sa durée maximale.
import { appelerApi } from './client';
import { cleCache, ecrireCache, lireCache } from './cache';
import { PARCOURS } from './pedagogie';
import { analyserCle, champsDeFiche, preparerFiche, uid } from './projet';
import { examinerFiches } from './examen';

export const ETAPES = [
  { id: 'analyse', nom: 'Analyse didactique', aide: 'Objectif commun, règle, exceptions, erreurs prévisibles, exemples vérifiés.' },
  { id: 'redaction', nom: 'Rédaction des parcours', aide: 'Un brouillon de réflexion précède chaque fiche.' },
  { id: 'critique', nom: 'Critique croisée', aide: 'Un second modèle refait chaque item et examine la grille complète.' },
  { id: 'revision', nom: 'Révision automatique', aide: 'Les fiches jugées à revoir sont corrigées par leur rédacteur.' },
  { id: 'relecture', nom: 'Relecture finale', aide: 'Orthographe, justesse des réponses, ambiguïtés.' },
];

export const MODES = {
  approfondie: { nom: 'Approfondie', aide: 'Les 5 étapes, avec examen de chaque parcours. Plusieurs minutes selon Albert.', etapes: ETAPES.map((e) => e.id) },
  rapide: { nom: 'Rapide', aide: 'Sans critique ni révision. Comptez 1 à 2 minutes.', etapes: ['analyse', 'redaction', 'relecture'] },
};

const nomParcours = (id) => PARCOURS.find((p) => p.id === id)?.nom ?? id;
const pluriel = (n, singulier, plurielForme = `${singulier}s`) => `${n} ${n > 1 ? plurielForme : singulier}`;

/** Analyse modifiée par l'enseignant, débarrassée des lignes vides. */
export function nettoyerAnalyse(a) {
  if (!a) return null;
  const liste = (l) => (l ?? []).map((x) => x.trim()).filter(Boolean);
  return {
    ...a,
    exceptions: liste(a.exceptions),
    prerequis: liste(a.prerequis),
    erreurs_previsibles: liste(a.erreurs_previsibles),
    vigilance: liste(a.vigilance),
    corpus: (a.corpus ?? []).filter((c) => c.entree?.trim() && c.sortie?.trim()),
    plans: (a.plans ?? []).map((p) => ({ ...p, types_items: liste(p.types_items) })),
  };
}

/** Fiche sans les identifiants techniques, pour l'envoyer aux routes API. */
export function ficheBrute(fiche) {
  if (!fiche) return null;
  return {
    ...fiche,
    consigne: fiche.consigne.map(({ uid: _u, ...e }) => e),
    items: fiche.items.map(({ uid: _u, bloom_verifie: _b, ...i }) => i),
  };
}

const contexteDe = (projet) => ({
  source: projet.source,
  notion: projet.notion,
  lecon: projet.lecon,
  niveau: projet.niveau,
});

export const reglagesActifs = (projet) =>
  PARCOURS.filter((p) => projet.parcours[p.id].actif).map((p) => {
    const { bloom, etayage, nbItems } = projet.parcours[p.id];
    return { type: p.id, bloom, etayage, nbItems };
  });

/** Relecture finale de fiches déjà préparées (avec identifiants). Renvoie des signalements localisés. */
export async function relireFiches(fiches, ids, { niveau, notion }) {
  const champs = [];
  const table = {};
  ids.forEach((p) =>
    champsDeFiche(p, fiches[p]).forEach((c) => {
      const id = `c${champs.length + 1}`;
      table[id] = c.cle;
      champs.push({ id, parcours: p, nature: c.nature, texte: c.texte.slice(0, 1000) });
    })
  );
  if (!champs.length) return { signalements: [], sources: {}, avertissements: [] };
  const data = await appelerApi('/api/relire', { method: 'POST', body: { champs, niveau, notion }, timeoutMs: 300000 });
  return {
    ...data,
    signalements: data.signalements.map((s) => ({
      id: uid(),
      parcours: analyserCle(table[s.id]).p,
      cle: table[s.id],
      type: s.type,
      extrait: s.extrait,
      suggestion: s.suggestion,
      explication: s.explication,
      source: s.source,
      statut: 'ouvert',
    })),
  };
}

/**
 * Lance la démarche pour les parcours « cibles ».
 * onEtape(id, { statut: 'en_cours' | 'ok' | 'erreur' | 'saute', detail, duree })
 */
export async function lancerDemarche({ projet, cibles, mode = 'approfondie', reutiliserAnalyse = false, reutiliserFiches = false, forcer = false, onEtape }) {
  const etapes = MODES[mode]?.etapes ?? MODES.approfondie.etapes;
  const contexte = contexteDe(projet);
  const reglages = reglagesActifs(projet);
  const journal = [];
  const signaler = (id, statut, detail = '', duree) => {
    const entree = { etape: id, statut, detail, duree };
    if (statut !== 'en_cours') journal.push(entree);
    onEtape?.(id, entree);
  };
  const chrono = () => {
    const t = Date.now();
    return () => Date.now() - t;
  };

  // Démarche complète déjà faite avec exactement les mêmes réglages : on la reprend.
  const complete = !reutiliserAnalyse && !reutiliserFiches && cibles.length === reglages.length;
  const cle = complete ? await cleCache({ ...contexte, reglages, mode }) : null;
  if (cle && !forcer) {
    const cache = lireCache(cle);
    if (cache?.fiches) {
      etapes.forEach((id) => signaler(id, 'ok', 'Reprise d’une démarche identique déjà menée.'));
      return { ...cache, depuisCache: true, journal: [...cache.journal, ...journal] };
    }
  }

  // 1. Analyse didactique -------------------------------------------------
  let analyse = reutiliserAnalyse || reutiliserFiches ? nettoyerAnalyse(projet.analyse) : null;
  if (analyse) {
    signaler('analyse', 'ok', 'Analyse existante réutilisée.');
  } else if (reutiliserFiches) {
    signaler('analyse', 'saute', 'Fiches existantes reprises pour la critique.');
  } else {
    const t = chrono();
    signaler('analyse', 'en_cours', 'Cette étape peut prendre plusieurs minutes selon la disponibilité d’Albert.');
    try {
      const data = await appelerApi('/api/analyser', { method: 'POST', body: { ...contexte, parcours: reglages }, timeoutMs: 300000 });
      analyse = data.analyse;
      signaler(
        'analyse',
        'ok',
        `${pluriel(analyse.corpus.length, 'exemple vérifié', 'exemples vérifiés')}, ${pluriel(analyse.erreurs_previsibles.length, 'erreur prévisible', 'erreurs prévisibles')}.${data.meta?.reprise ? ' Analyse obtenue avec un modèle de secours après une première tentative infructueuse.' : ''}`,
        t()
      );
    } catch (e) {
      if (['ALBERT_KEY_MISSING', 'ALBERT_KEY_REJECTED', 'ALBERT_QUOTA'].includes(e.code)) {
        signaler('analyse', 'erreur', e.message, t());
        throw e;
      }
      analyse = null;
      signaler('analyse', 'erreur', `${e.message} La rédaction continue sans analyse préalable.`, t());
    }
  }

  // 2. Rédaction, en parallèle -------------------------------------------
  const t2 = chrono();
  signaler('redaction', 'en_cours');
  const brutes = {};
  const erreurs = {};
  const metas = {};
  if (reutiliserFiches) {
    cibles.forEach((id) => { if (projet.fiches[id]) { brutes[id] = ficheBrute(projet.fiches[id]); metas[id] = projet.meta?.[id] ?? {}; } });
  } else {
    await Promise.all(
      cibles.map(async (id) => {
        const r = reglages.find((x) => x.type === id);
        try {
          const data = await appelerApi('/api/generer', {
            method: 'POST',
            body: { ...contexte, parcours: r, analyse },
            timeoutMs: 300000,
          });
          brutes[id] = data.fiche;
          metas[id] = { ...data.meta, reglage: r };
        } catch (e) {
          erreurs[id] = e.message;
        }
      })
    );
  }
  const reussis = cibles.filter((id) => brutes[id]);
  const detailRedaction = [
    reussis.length ? `${reussis.map(nomParcours).join(', ')} : rédigé${reussis.length > 1 ? 's' : ''}.` : '',
    ...Object.entries(erreurs).map(([id, m]) => `${nomParcours(id)} : ${m}`),
  ]
    .filter(Boolean)
    .join(' ');
  signaler('redaction', reutiliserFiches ? 'saute' : reussis.length ? 'ok' : 'erreur', reutiliserFiches ? 'Fiches existantes conservées, aucune nouvelle rédaction.' : detailRedaction, t2());
  if (!reussis.length) return { analyse, fiches: {}, erreurs, journal };

  // 3. Critique croisée ----------------------------------------------------
  let critique = null;
  let arretCritique = '';
  const comptesRendus = {};
  if (etapes.includes('critique')) {
    const t3 = chrono();
    signaler('critique', 'en_cours');
    const aExaminer = {};
    reglages.forEach(({ type }) => {
      aExaminer[type] = brutes[type] ?? ficheBrute(projet.fiches[type]) ?? null;
    });
    try {
      const examen = await examinerFiches({ contexte, analyse, reglages: reglages.filter((r) => aExaminer[r.type]), fiches: aExaminer,
        onProgression: (detail) => signaler('critique', 'en_cours', detail) });
      critique = examen.critique;
      arretCritique = examen.arret;
      const problemes = critique.parcours.flatMap((p) => p.problemes);
      const graves = problemes.filter((p) => p.gravite !== 'mineur').length;
      signaler(
        'critique',
        examen.avertissements.length ? 'erreur' : 'ok',
        examen.avertissements.length ? examen.avertissements.join(' ') : problemes.length
          ? `${pluriel(problemes.length, 'problème')} relevé${problemes.length > 1 ? 's' : ''}, dont ${graves} à corriger.`
          : 'Aucun problème relevé.',
        t3()
      );
    } catch (e) {
      signaler('critique', 'erreur', e.message, t3());
    }
  } else {
    signaler('critique', 'saute', 'Étape non prévue en démarche rapide.');
  }

  // 4. Révision ------------------------------------------------------------
  const revises = [];
  if (etapes.includes('revision') && critique && !arretCritique) {
    const aReviser = critique.parcours.filter((p) => p.statut !== 'erreur' && reussis.includes(p.parcours) && p.verdict === 'a_reviser');
    if (!aReviser.length) {
      signaler('revision', 'saute', 'Aucune fiche à réviser.');
    } else {
      const t4 = chrono();
      signaler('revision', 'en_cours');
      await Promise.all(
        aReviser.map(async (p) => {
          try {
            const data = await appelerApi('/api/reviser', {
              method: 'POST',
              body: {
                ...contexte,
                analyse,
                parcours: reglages.find((r) => r.type === p.parcours),
                fiche: brutes[p.parcours],
                problemes: p.problemes,
              },
              timeoutMs: 300000,
            });
            brutes[p.parcours] = data.fiche;
            comptesRendus[p.parcours] = data.compteRendu;
            revises.push(p.parcours);
          } catch (e) {
            comptesRendus[p.parcours] = `Révision impossible : ${e.message}`;
          }
        })
      );
      const echecs = aReviser.filter((p) => !revises.includes(p.parcours));
      signaler(
        'revision',
        revises.length ? 'ok' : 'erreur',
        [
          revises.length ? `${revises.map(nomParcours).join(', ')} : révisé${revises.length > 1 ? 's' : ''}.` : '',
          echecs.length ? `${echecs.map((p) => nomParcours(p.parcours)).join(', ')} : révision impossible, fiche d’origine conservée.` : '',
        ]
          .filter(Boolean)
          .join(' '),
        t4()
      );
    }
  } else if (etapes.includes('revision')) {
    signaler('revision', 'saute', arretCritique ? 'Révision non lancée après l’erreur Albert.' : 'Pas de critique disponible.');
  } else {
    signaler('revision', 'saute', 'Étape non prévue en démarche rapide.');
  }

  // Niveau de Bloom estimé par la critique, pour les fiches non réécrites.
  const fiches = {};
  for (const id of reussis) {
    const examen = critique?.parcours.find((p) => p.parcours === id);
    const brute = brutes[id];
    if (examen && !revises.includes(id)) {
      brute.items = brute.items.map((it, n) => {
        const verdict = examen.items.find((x) => x.numero === n + 1);
        return verdict ? { ...it, bloom_verifie: verdict.bloom_reel } : it;
      });
    }
    fiches[id] = preparerFiche(brute);
  }

  // 5. Relecture finale ----------------------------------------------------
  let relecture = { signalements: [], avertissements: [], sources: {} };
  const t5 = chrono();
  signaler('relecture', 'en_cours');
  if (arretCritique) {
    relecture.avertissements.push(arretCritique);
    signaler('relecture', 'saute', 'Relecture non lancée après l’erreur Albert.');
  } else {
    try {
      relecture = await relireFiches(fiches, reussis, contexte);
      const n = relecture.signalements.length;
      signaler(
        'relecture',
        relecture.avertissements.length ? 'erreur' : 'ok',
        [n ? `${pluriel(n, 'point')} à vérifier.` : 'Aucun point à vérifier.', ...relecture.avertissements].join(' '),
        t5()
      );
    } catch (e) {
      signaler('relecture', 'erreur', e.message, t5());
    }
  }

  const resultat = {
    analyse,
    fiches,
    metas,
    critique: critique ? { ...critique, revises, comptesRendus, date: new Date().toISOString() } : null,
    signalements: relecture.signalements,
    relecture: { sources: relecture.sources, avertissements: relecture.avertissements },
    erreurs,
    journal,
  };
  if (cle && !Object.keys(erreurs).length && !journal.some((e) => e.statut === 'erreur')) ecrireCache(cle, { ...resultat, journal });
  return resultat;
}
