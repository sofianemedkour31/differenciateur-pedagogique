import test from 'node:test';
import assert from 'node:assert/strict';
import { chatJSON } from '../src/lib/albert.js';
import { validerCritique } from '../src/lib/critique.js';
import { examinerFiches } from '../src/lib/examen.js';
import { lancerDemarche } from '../src/lib/demarche.js';
import { projetVide, preparerFiche } from '../src/lib/projet.js';
import { CritiqueSchema, CRITIQUE_JSON_SCHEMA } from '../src/lib/schemas.js';
import { FICHES_DEMO, ANALYSE_DEMO, CRITIQUE_DEMO } from '../src/lib/exemple.js';

const reglages = Object.entries(projetVide().parcours).map(([type, r]) => ({ type, ...r }));
const contexte = { source: projetVide().source, notion: '', lecon: '', niveau: 'CE2' };

test('la réflexion élevée reste obligatoire lors de la réparation de la réponse', async () => {
  const initial = globalThis.fetch;
  const corps = [];
  globalThis.fetch = async (url, options) => {
    corps.push(JSON.parse(options.body));
    const content = corps.length === 1 ? '{}' : JSON.stringify(CRITIQUE_DEMO);
    return Response.json({ choices: [{ message: { content } }] });
  };
  try {
    await chatJSON({ modele: 'gpt-oss-critique-haute', systeme: '', utilisateur: '', schema: CritiqueSchema,
      jsonSchema: CRITIQUE_JSON_SCHEMA, cle: 'cle-de-test', effort: 'high', reflexionObligatoire: true, maxTokens: 14000 });
    assert.equal(corps.length, 2);
    assert.ok(corps.every((c) => c.reasoning_effort === 'high' && c.max_tokens === 14000));
  } finally { globalThis.fetch = initial; }
});

test('un refus des paramètres ne déclenche jamais une critique sans raisonnement élevé', async () => {
  const initial = globalThis.fetch;
  const corps = [];
  globalThis.fetch = async (url, options) => { corps.push(JSON.parse(options.body)); return new Response('{}', { status: 400 }); };
  try {
    await assert.rejects(chatJSON({ modele: 'gpt-oss-critique-refusee', systeme: '', utilisateur: '', schema: CritiqueSchema,
      jsonSchema: CRITIQUE_JSON_SCHEMA, cle: 'cle-de-test', effort: 'high', reflexionObligatoire: true }), (e) => e.code === 'ALBERT_REASONING_REQUIRED');
    assert.equal(corps.length, 3);
    assert.ok(corps.every((c) => c.reasoning_effort === 'high'));
  } finally { globalThis.fetch = initial; }
});

test('un examen incomplet est refusé et un item à réponse fausse est désigné pour remplacement', () => {
  const donnees = { reglages: [reglages[0]], fiches: { consolider: FICHES_DEMO.consolider }, portee: 'parcours' };
  const critique = structuredClone(CRITIQUE_DEMO);
  critique.parcours = [critique.parcours[0]];
  critique.parcours[0].items.pop();
  assert.throws(() => validerCritique(critique, donnees), (e) => e.code === 'CRITIQUE_INCOMPLETE');
  const complete = structuredClone(CRITIQUE_DEMO);
  complete.parcours[0].items[0].reponse_juste = false;
  complete.parcours[0].problemes = [{ categorie: 'reponse', gravite: 'mineur', localisation: 'item 1', constat: 'Réponse fausse.', correction: '' }];
  const r = validerCritique(complete, donnees);
  assert.equal(r.parcours[0].verdict, 'a_corriger');
  assert.equal(r.parcours[0].aRemplacer[0].numero, 1);
  assert.match(r.parcours[0].aRemplacer[0].raison, /réponse attendue fausse/);
});

test('les examens sont répartis par parcours puis comparés globalement, avec fusion des problèmes', async () => {
  const initial = globalThis.fetch;
  const appels = [];
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body); appels.push(body);
    const critique = structuredClone(CRITIQUE_DEMO);
    critique.parcours = critique.parcours.filter((p) => body.reglages.some((r) => r.type === p.parcours));
    if (body.portee === 'comparaison') {
      critique.parcours.forEach((p) => { p.items = []; p.problemes = []; });
      critique.parcours[0].problemes.push({ categorie: 'objectif', gravite: 'important', localisation: 'objectif', constat: 'Objectifs différents.', correction: 'Rétablir l’objectif commun.' });
    }
    return Response.json({ critique });
  };
  try {
    const r = await examinerFiches({ contexte, analyse: ANALYSE_DEMO, reglages, fiches: FICHES_DEMO });
    assert.deepEqual(appels.map((a) => a.portee), ['parcours', 'parcours', 'parcours', 'comparaison']);
    assert.ok(appels.slice(0, 3).every((a) => a.reglages.length === 1 && Object.keys(a.fiches).length === 1));
    assert.equal(appels[3].reglages.length, 3);
    assert.equal(r.critique.verification_progression, true);
    assert.equal(r.critique.parcours[0].verdict, 'a_corriger');
    assert.equal(r.avertissements.length, 0);
  } finally { globalThis.fetch = initial; }
});

test('une critique partielle distingue un parcours non vérifié et une comparaison non aboutie', async () => {
  const initial = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    if (body.portee === 'comparaison' || body.reglages[0].type === 'approfondir') return Response.json({ erreur: 'Délai dépassé.', code: 'ALBERT_TIMEOUT' }, { status: 504 });
    return Response.json({ critique: structuredClone(CRITIQUE_DEMO) });
  };
  try {
    const r = await examinerFiches({ contexte, analyse: ANALYSE_DEMO, reglages, fiches: FICHES_DEMO });
    assert.equal(r.critique.parcours.find((p) => p.parcours === 'approfondir').statut, 'erreur');
    assert.equal(r.critique.parcours.find((p) => p.parcours === 'consolider').statut, 'ok');
    assert.equal(r.critique.verification_progression, false);
    assert.equal(r.avertissements.length, 2);
  } finally { globalThis.fetch = initial; }
});

test('la relance de critique conserve les fiches et ne rappelle ni analyse ni rédaction', async () => {
  const initial = globalThis.fetch;
  const appels = [];
  globalThis.fetch = async (url, options) => {
    appels.push(url);
    if (url === '/api/relire') return Response.json({ signalements: [], sources: {}, avertissements: [] });
    if (url !== '/api/critiquer') throw new Error(`Appel inattendu : ${url}`);
    const body = JSON.parse(options.body);
    const critique = structuredClone(CRITIQUE_DEMO);
    critique.parcours = critique.parcours.filter((p) => body.reglages.some((r) => r.type === p.parcours));
    critique.parcours.forEach((p) => { p.problemes = []; });
    return Response.json({ critique });
  };
  try {
    const projet = { ...projetVide(), analyse: ANALYSE_DEMO, fiches: Object.fromEntries(Object.entries(FICHES_DEMO).map(([id, f]) => [id, preparerFiche(f)])) };
    projet.fiches.consolider.titre = 'Ma fiche conservée';
    const r = await lancerDemarche({ projet, cibles: ['consolider', 'approfondir'], reutiliserFiches: true, forcer: true });
    assert.equal(r.fiches.consolider.titre, 'Ma fiche conservée');
    assert.ok(appels.every((u) => u === '/api/critiquer' || u === '/api/relire'));
    assert.equal(r.journal.find((e) => e.etape === 'redaction').statut, 'saute');
  } finally { globalThis.fetch = initial; }
});
