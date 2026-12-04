// Orchestration de la démarche, étape par étape, depuis le navigateur.
// Chaque étape est une route API distincte : l'enseignant voit la progression,
// et aucune fonction serveur ne dépasse sa durée maximale.
import { appelerApi } from './client';
import { cleCache, ecrireCache, lireCache } from './cache';
import { PARCOURS, infoDocument, parcoursParId } from './pedagogie';
import { analyserCle, champsDeFiche, preparerFiche, uid } from './projet';
import { referencesPour } from './stockage';
import { examinerFiches } from './examen';
import { analyserParEtapes, reviserParEtapes } from './preparation';
import { FicheClient } from './schemas';

export const ETAPES = [
  { id: 'analyse', nom: 'Analyse didactique', aide: 'Règle, exceptions, erreurs typiques, exemples vérifiés, plan de chaque parcours.' },
  { id: 'redaction', nom: 'Rédaction', aide: 'Les trois parcours et le test de positionnement, chacun précédé d’un brouillon de réflexion.' },
  { id: 'critique', nom: 'Critique croisée', aide: 'Un second modèle vérifie chaque item : règle mobilisée, réponse juste, périmètre respecté.' },
  { id: 'correction', nom: 'Correction', aide: 'Les items mal alignés sont remplacés un à un ; les fiches à revoir sont révisées.' },
  { id: 'adaptation', nom: 'Adaptation', aide: 'Versions adaptées des parcours demandés (FALC, consigne fractionnée).' },
  { id: 'relecture', nom: 'Relecture finale', aide: 'Justesse des réponses, ambiguïtés, orthographe.' },
];

export const MODES = {
  approfondie: { nom: 'Approfondie', aide: 'Les 6 étapes, avec examen de chaque parcours. Plusieurs minutes selon Albert.', etapes: ETAPES.map((e) => e.id) },
  rapide: {
    nom: 'Rapide',
    aide: 'Sans critique ni correction. Comptez 1 à 3 minutes.',
    etapes: ['analyse', 'redaction', 'adaptation', 'relecture'],
  },
};

const nomDoc = (id) => infoDocument(id)?.nom ?? id;
const pluriel = (n, singulier, plurielForme = `${singulier}s`) => `${n} ${n > 1 ? plurielForme : singulier}`;
const LONG = 300000;

/** Fiche sans les identifiants techniques, pour l'envoyer aux routes API. */
export function ficheBrute(fiche) {
  if (!fiche) return null;
  return {
    ...fiche,
    consigne: (fiche.consigne ?? []).map(({ uid: _u, ...e }) => e),
    items: (fiche.items ?? []).map(({ uid: _u, alerte: _a, ...i }) => i),
  };
}

/** Analyse modifiée par l'enseignant, débarrassée des lignes vides. */
export function nettoyerAnalyse(a) {
  if (!a) return null;
  const liste = (l) => (l ?? []).map((x) => x.trim()).filter(Boolean);
  return {
    ...a,
    exceptions: liste(a.exceptions),
    prerequis: liste(a.prerequis),
    hors_perimetre: liste(a.hors_perimetre),
    vigilance: liste(a.vigilance),
    erreurs: (a.erreurs ?? []).filter((e) => e.erreur?.trim() && e.revele?.trim() && e.remediation?.trim()),
    corpus: (a.corpus ?? []).filter((c) => c.entree?.trim() && c.sortie?.trim()),
  };
}

export const contexteDe = (p) => ({
  objectif: p.objectif,
  competence: p.competence,
  perimetre: p.perimetre,
  source: p.source,
  notion: p.notion,
  lecon: p.lecon,
  niveau: p.niveau,
});

export const reglagesActifs = (projet) =>
  PARCOURS.filter((p) => projet.parcours[p.id].actif).map((p) => ({ type: p.id, nbItems: projet.parcours[p.id].nbItems }));

/** Relecture finale de documents déjà préparés (avec identifiants). */
export async function relireFiches(fiches, ids, { niveau, notion, objectif }) {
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
  const data = await appelerApi('/api/relire', { method: 'POST', body: { champs, niveau, notion, objectif }, timeoutMs: LONG });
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

/** Remplace des items d'une fiche (numéros à partir de 1) et renvoie la fiche brute modifiée. */
async function remplacerItems({ contexte, analyse, reglage, fiche, items }) {
  const data = await appelerApi('/api/remplacer', {
    method: 'POST',
    body: { ...contexte, analyse, parcours: reglage, fiche, items },
    timeoutMs: LONG,
  });
  const nouvelle = { ...fiche, items: [...fiche.items] };
  const faits = [];
  for (const it of data.items) {
    if (it.numero >= 1 && it.numero <= nouvelle.items.length) {
      const { numero, ...item } = it;
      nouvelle.items[numero - 1] = item;
      faits.push(numero);
    }
  }
  return { fiche: nouvelle, faits, compteRendu: data.compteRendu };
}

/**
 * L'enseignant juge un item hors objectif : on le remplace, seul.
 * Renvoie le nouvel item (sans identifiant).
 */
export async function remplacerUnItem(projet, docId, numero, raison) {
  const info = infoDocument(docId);
  const base = info.base ?? 'entrainer';
  const r = await remplacerItems({
    contexte: contexteDe(projet),
    analyse: nettoyerAnalyse(projet.analyse),
    reglage: { type: base, nbItems: projet.parcours[base]?.nbItems ?? 5 },
    fiche: ficheBrute(projet.fiches[docId]),
    items: [{ numero, raison: raison || "L'enseignant juge cet item hors de l'objectif de séance." }],
  });
  if (!r.faits.includes(numero)) throw new Error('Albert n’a pas proposé de remplacement pour cet item. Réessayez.');
  return r.fiche.items[numero - 1];
}

async function adapter({ contexte, analyse, reglage, fiche }) {
  const data = await appelerApi('/api/adapter', { method: 'POST', body: { ...contexte, analyse, parcours: reglage, fiche }, timeoutMs: LONG });
  return data.fiche;
}

async function positionner({ contexte, analyse, reglages }) {
  const data = await appelerApi('/api/positionner', { method: 'POST', body: { ...contexte, analyse, parcours: reglages }, timeoutMs: LONG });
  const { items, ...reste } = data.test;
  return {
    ...reste,
    objectif: '',
    rappel: '',
    exemple: null,
    production: null,
    plus_loin: null,
    reprise: null,
    criteres: [],
    items: items.map((it) => ({ ...it, coup_de_pouce: '', tache: 'transformer' })),
  };
}

/** Régénère un seul document annexe : version adaptée ou test de positionnement. */
export async function regenererAnnexe(projet, docId) {
  const contexte = contexteDe(projet);
  const analyse = nettoyerAnalyse(projet.analyse);
  if (docId === 'positionnement') return preparerFiche(await positionner({ contexte, analyse, reglages: reglagesActifs(projet) }));
  const base = infoDocument(docId).base;
  const source = projet.fiches[base];
  if (!source) throw new Error(`Générez d’abord le parcours ${parcoursParId(base).nom}.`);
  return preparerFiche(
    await adapter({ contexte, analyse, reglage: { type: base, nbItems: projet.parcours[base].nbItems }, fiche: ficheBrute(source) })
  );
}

/**
 * Lance la démarche pour les parcours « cibles ».
 * onEtape(id, { statut: 'en_cours' | 'ok' | 'erreur' | 'saute', detail, duree })
 */
export async function lancerDemarche({ projet, cibles, mode = 'approfondie', reutiliserAnalyse = false, reutiliserFiches = false, reutiliserCritique = false, forcer = false, onEtape, onResultat }) {
  const etapes = MODES[mode]?.etapes ?? MODES.approfondie.etapes;
  const contexte = contexteDe(projet);
  const reglages = reglagesActifs(projet);
  const options = projet.options ?? {};
  const references = options.references !== false ? referencesPour(projet) : {};
  const avecPositionnement = !reutiliserFiches && options.positionnement !== false && cibles.length === reglages.length && reglages.length > 1;
  const publier = (patch) => onResultat?.(structuredClone(patch));
  const journal = [];
  const signaler = (id, statut, detail = '', duree) => {
    const entree = { etape: id, statut, detail, duree };
    if (statut !== 'en_cours') { journal.push(entree); publier({ journal: [...journal] }); }
    else publier({ journal: [...journal, entree] });
    onEtape?.(id, entree);
  };
  const chrono = () => {
    const t = Date.now();
    return () => Date.now() - t;
  };
  const reglageDe = (id) => reglages.find((r) => r.type === id);

  // Démarche complète déjà menée avec exactement les mêmes réglages : on la reprend.
  const complete = !reutiliserAnalyse && !reutiliserFiches && cibles.length === reglages.length;
  const adaptesDemandes = cibles.filter((id) => projet.parcours[id].adapte);
  const cle = complete ? await cleCache({ ...contexte, reglages, mode, options, adaptesDemandes, references }) : null;
  if (cle && !forcer) {
    const cache = lireCache(cle);
    if (cache?.fiches) {
      etapes.forEach((id) => signaler(id, 'ok', 'Reprise d’une démarche identique déjà menée.'));
      return { ...cache, depuisCache: true, journal };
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
      const data = await analyserParEtapes(contexte, reglages, (detail) => signaler('analyse', 'en_cours', detail));
      analyse = data.analyse;
      publier({ analyse });
      signaler(
        'analyse',
        'ok',
        `${pluriel(analyse.corpus.length, 'exemple vérifié', 'exemples vérifiés')}, ${pluriel(analyse.erreurs.length, 'erreur typique', 'erreurs typiques')}.${data.meta?.reprise ? ' Analyse obtenue avec un modèle de secours après une première tentative infructueuse.' : ''}`,
        t()
      );
    } catch (e) {
      if (['ALBERT_KEY_MISSING', 'ALBERT_KEY_REJECTED', 'ALBERT_QUOTA'].includes(e.code)) {
        signaler('analyse', 'erreur', e.message, t());
        throw e;
      }
      signaler('analyse', 'erreur', `${e.message} Les sous-étapes validées sont conservées. Relancez pour reprendre l’analyse.`, t());
      throw e;
    }
  }

  // 2. Rédaction des parcours (et du test de positionnement), en parallèle --
  const t2 = chrono();
  signaler('redaction', 'en_cours');
  const brutes = {};
  const erreurs = {};
  const metas = {};
  if (reutiliserFiches) {
    cibles.forEach((id) => { if (projet.fiches[id]) { brutes[id] = ficheBrute(projet.fiches[id]); metas[id] = projet.meta?.[id] ?? {}; } });
    if (projet.fiches.positionnement) brutes.positionnement = ficheBrute(projet.fiches.positionnement);
  } else {
    await Promise.all([
      ...cibles.map(async (id) => {
        try {
          const data = await appelerApi('/api/generer', {
            method: 'POST',
            body: { ...contexte, parcours: reglageDe(id), analyse, reference: references[id] ?? '', passerelles: options.passerelles !== false },
            timeoutMs: LONG,
          });
          brutes[id] = data.fiche;
          metas[id] = { ...data.meta, reference: Boolean(references[id]) };
          publier({ analyse, fiches: { [id]: preparerFiche(brutes[id]) }, critique: null });
        } catch (e) {
          erreurs[id] = e.message;
        }
      }),
      avecPositionnement &&
        positionner({ contexte, analyse, reglages })
          .then((test) => {
            brutes.positionnement = test;
            publier({ fiches: { positionnement: preparerFiche(test) } });
          })
          .catch((e) => {
            erreurs.positionnement = e.message;
          }),
    ]);
  }
  const reussis = cibles.filter((id) => brutes[id]);
  const rediges = [...reussis, ...(brutes.positionnement ? ['positionnement'] : [])];
  signaler(
    'redaction',
    reutiliserFiches ? 'saute' : Object.keys(erreurs).length || !reussis.length ? 'erreur' : 'ok',
    reutiliserFiches ? 'Fiches existantes conservées, aucune nouvelle rédaction.' : [
      rediges.length ? `${rediges.map(nomDoc).join(', ')} : rédigé${rediges.length > 1 ? 's' : ''}.` : '',
      Object.keys(references).filter((id) => reussis.includes(id)).length ? 'Fiches de référence utilisées comme modèles.' : '',
      ...Object.entries(erreurs).map(([id, m]) => `${nomDoc(id)} : ${m}`),
    ]
      .filter(Boolean)
      .join(' '),
    t2()
  );
  if (!reussis.length) return { analyse, fiches: {}, erreurs, journal };

  // 3. Critique croisée -----------------------------------------------------
  let critique = null;
  let arretAlbert = "";
  const empreinteCritique = await cleCache({ contexte, reglages });
  const empreinteFiche = (f) => cleCache({ fiche: FicheClient.parse(ficheBrute(f)) });
  const empreintesCourantes = reutiliserCritique ? Object.fromEntries(await Promise.all(reglages.filter((r) => projet.fiches[r.type])
    .map(async (r) => [r.type, await empreinteFiche(projet.fiches[r.type])]))) : {};
  const reprendreControle = reutiliserCritique && projet.critique?.empreinte === empreinteCritique
    && Object.entries(empreintesCourantes).every(([id, cle]) => projet.critique.empreintesFiches?.[id] === cle);
  if (reprendreControle) {
    critique = structuredClone(projet.critique);
    const incomplet = critique.parcours.some((p) => p.statut === 'erreur') || (critique.parcours.length > 1 && critique.verification_progression === false);
    signaler('critique', incomplet ? 'erreur' : 'ok', incomplet ? 'Critique partielle réutilisée ; les contrôles non aboutis restent à vérifier.' : 'Critique existante réutilisée pour reprendre les corrections interrompues.');
  } else if (etapes.includes('critique')) {
    const t3 = chrono();
    signaler('critique', 'en_cours');
    const aExaminer = {};
    reglages.forEach(({ type }) => {
      aExaminer[type] = brutes[type] ?? ficheBrute(projet.fiches[type]) ?? null;
    });
    try {
      const examen = await examinerFiches({ contexte, analyse, reglages: reglages.filter((r) => aExaminer[r.type]), fiches: aExaminer,
        onProgression: (detail) => signaler('critique', 'en_cours', detail) });
      critique = { ...examen.critique, empreinte: empreinteCritique, empreintesFiches: Object.fromEntries(await Promise.all(reglages.filter((r) => aExaminer[r.type]).map(async (r) => [r.type, await empreinteFiche(aExaminer[r.type])]))) };
      publier({ critique });
      arretAlbert = examen.arret;
      const nbItems = critique.parcours.reduce((n, p) => n + p.items.length, 0);
      const nbMal = critique.parcours.reduce((n, p) => n + p.aRemplacer.length, 0);
      const graves = critique.parcours.flatMap((p) => p.problemes).filter((x) => x.gravite !== 'mineur').length;
      signaler(
        'critique',
        examen.avertissements.length ? 'erreur' : 'ok',
        examen.avertissements.length ? examen.avertissements.join(' ') : `${pluriel(nbItems, 'item contrôlé', 'items contrôlés')}, ${nbMal ? `${pluriel(nbMal, 'à remplacer', 'à remplacer')}` : 'tous alignés'}. ${graves ? `${pluriel(graves, 'problème de fiche', 'problèmes de fiche')} à corriger.` : ''}`.trim(),
        t3()
      );
    } catch (e) {
      signaler('critique', 'erreur', e.message, t3());
    }
  } else {
    signaler('critique', 'saute', 'Étape non prévue en démarche rapide.');
  }

  // 4. Correction : remplacement ciblé ou révision complète ------------------
  const remplaces = reprendreControle ? { ...critique.remplaces } : {};
  const revises = reprendreControle ? [...(critique.revises ?? [])] : [];
  const comptesRendus = reprendreControle ? { ...critique.comptesRendus } : {};
  const alertes = {};
  const echecsCorrection = [];
  if (etapes.includes('correction') && critique && !arretAlbert) {
    const aCorriger = critique.parcours.filter((p) => p.statut !== 'erreur' && reussis.includes(p.parcours) && p.verdict === 'a_corriger' && !revises.includes(p.parcours)
      && (p.problemes.some((x) => x.gravite !== 'mineur') || p.aRemplacer.some((x) => !remplaces[p.parcours]?.includes(x.numero))));
    if (!aCorriger.length) {
      signaler('correction', 'saute', 'Aucune correction nécessaire.');
    } else {
      const t4 = chrono();
      signaler('correction', 'en_cours');
      await Promise.all(
        aCorriger.map(async (p) => {
          const id = p.parcours;
          const graves = p.problemes.filter((x) => x.gravite !== 'mineur');
          try {
            if (graves.length) {
              // Problèmes de fiche : révision complète, items mal alignés compris.
              const problemes = [
                ...p.aRemplacer.map((x) => ({ gravite: 'bloquant', categorie: 'alignement', localisation: `item ${x.numero}`, constat: x.raison, correction: '' })),
                ...p.problemes,
              ];
              const data = await reviserParEtapes({ ...contexte, analyse, parcours: reglageDe(id), fiche: brutes[id], problemes, passerelles: options.passerelles !== false },
                async (fiche) => {
                  brutes[id] = fiche;
                  critique.empreintesFiches[id] = await empreinteFiche(fiche);
                  publier({ fiches: { [id]: preparerFiche(fiche) }, critique: { ...critique, remplaces, revises, comptesRendus } });
                },
                (detail) => signaler('correction', 'en_cours', `${nomDoc(id)} : ${detail}`), () => arretAlbert);
              brutes[id] = data.fiche;
              comptesRendus[id] = data.compteRendu;
              revises.push(id);
            } else {
              // Seulement des items mal alignés : on remplace ces items, et rien d'autre.
              const r = await remplacerItems({ contexte, analyse, reglage: reglageDe(id), fiche: brutes[id], items: p.aRemplacer });
              brutes[id] = r.fiche;
              remplaces[id] = r.faits;
              comptesRendus[id] = r.compteRendu;
              publier({ fiches: { [id]: preparerFiche(brutes[id]) } });
              p.aRemplacer.filter((x) => !r.faits.includes(x.numero)).forEach((x) => {
                (alertes[id] ??= {})[x.numero] = x.raison;
              });
            }
          } catch (e) {
            if ([0, 429, 502, 503, 504].includes(e.status)) arretAlbert = e.message;
            echecsCorrection.push(id);
            comptesRendus[id] = `Correction impossible : ${e.message}`;
            p.aRemplacer.forEach((x) => {
              (alertes[id] ??= {})[x.numero] = x.raison;
            });
          } finally {
            critique.empreintesFiches[id] = await empreinteFiche(brutes[id]);
            publier({ critique: { ...critique, remplaces, revises, comptesRendus } });
          }
        })
      );
      const resume = aCorriger.map((p) => {
        const id = p.parcours;
        if (revises.includes(id)) return `${nomDoc(id)} : révisé.`;
        if (remplaces[id]?.length) return `${nomDoc(id)} : ${pluriel(remplaces[id].length, 'item remplacé', 'items remplacés')}.`;
        return `${nomDoc(id)} : correction impossible, à vérifier.`;
      });
      signaler('correction', echecsCorrection.length || Object.keys(alertes).length ? 'erreur' : 'ok', resume.join(' '), t4());
    }
  } else if (etapes.includes('correction')) {
    signaler('correction', 'saute', arretAlbert ? 'Correction non lancée après l’erreur Albert.' : 'Pas de critique disponible.');
  } else {
    signaler('correction', 'saute', 'Étape non prévue en démarche rapide.');
  }

  // Préparation des fiches (identifiants, alertes restantes).
  const fiches = {};
  for (const id of [...reussis, ...(brutes.positionnement ? ['positionnement'] : [])]) {
    const brute = brutes[id];
    if (alertes[id]) {
      brute.items = brute.items.map((it, n) => (alertes[id][n + 1] ? { ...it, alerte: alertes[id][n + 1] } : it));
    }
    fiches[id] = preparerFiche(brute);
  }

  // 5. Adaptation -------------------------------------------------------------
  const aAdapter = reussis.filter((id) => projet.parcours[id].adapte);
  if (arretAlbert) {
    signaler('adaptation', 'saute', 'Adaptation non lancée après l’erreur Albert.');
  } else if (!aAdapter.length) {
    signaler('adaptation', 'saute', 'Aucune version adaptée demandée.');
  } else {
    const t5 = chrono();
    signaler('adaptation', 'en_cours');
    const echecs = [];
    await Promise.all(
      aAdapter.map(async (id) => {
        try {
          if (reutiliserFiches && projet.fiches[`${id}_adapte`] && !revises.includes(id) && !remplaces[id]?.length) {
            fiches[`${id}_adapte`] = projet.fiches[`${id}_adapte`];
            return;
          }
          fiches[`${id}_adapte`] = preparerFiche(await adapter({ contexte, analyse, reglage: reglageDe(id), fiche: ficheBrute(fiches[id]) }));
          publier({ fiches: { [`${id}_adapte`]: fiches[`${id}_adapte`] } });
        } catch (e) {
          echecs.push(`${nomDoc(id)} : ${e.message}`);
        }
      })
    );
    const faits = aAdapter.filter((id) => fiches[`${id}_adapte`]);
    signaler(
      'adaptation',
      echecs.length ? 'erreur' : 'ok',
      [faits.length ? `${faits.map(nomDoc).join(', ')} : version adaptée rédigée.` : '', ...echecs].filter(Boolean).join(' '),
      t5()
    );
  }

  // 6. Relecture finale ---------------------------------------------------------
  const ids = Object.keys(fiches);
  let relecture = { signalements: [], avertissements: [], sources: {} };
  const t6 = chrono();
  signaler('relecture', 'en_cours');
  if (arretAlbert) {
    relecture.avertissements.push(arretAlbert);
    signaler('relecture', 'saute', 'Relecture non lancée après l’erreur Albert.');
  } else {
    try {
      relecture = await relireFiches(fiches, ids, contexte);
      const n = relecture.signalements.length;
      signaler(
        'relecture',
        relecture.avertissements.length ? 'erreur' : 'ok',
        [n ? `${pluriel(n, 'point')} à vérifier.` : 'Aucun point à vérifier.', ...relecture.avertissements].join(' '),
        t6()
      );
    } catch (e) {
      signaler('relecture', 'erreur', e.message, t6());
    }
  }

  const resultat = {
    analyse,
    fiches,
    metas,
    critique: critique ? { ...critique, remplaces, revises, comptesRendus, date: new Date().toISOString() } : null,
    signalements: relecture.signalements,
    relecture: { sources: relecture.sources, avertissements: relecture.avertissements },
    erreurs,
    journal,
  };
  if (cle && !Object.keys(erreurs).length && !journal.some((e) => e.statut === 'erreur')) ecrireCache(cle, resultat);
  return resultat;
}
