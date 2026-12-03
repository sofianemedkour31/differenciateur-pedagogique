import test from 'node:test';
import assert from 'node:assert/strict';
import { analyserExercice } from '../src/lib/analyse.js';
import { MODELES } from '../src/lib/albert.js';
import { ANALYSE_DEMO, EXERCICE_EXEMPLE } from '../src/lib/exemple.js';

const donnees = { objectif: 'Écrire au pluriel les noms terminés par -al.', source: EXERCICE_EXEMPLE, notion: '', lecon: '', niveau: 'CE2',
  parcours: [{ type: 'consolider', bloom: 3, etayage: 'fort', nbItems: 5 }] };
const reponse = () => Response.json({ choices: [{ message: { content: JSON.stringify({ ...ANALYSE_DEMO, raisonnement: '' }) }, finish_reason: 'stop' }] });

test('analyse : un dépassement du délai utilise un autre modèle dans le budget restant', async () => {
  const initial = globalThis.fetch;
  const horloge = Date.now;
  const minuteur = globalThis.setTimeout;
  let temps = 1000;
  const corps = [], delais = [];
  Date.now = () => temps;
  globalThis.setTimeout = (fn, ms, ...args) => { delais.push(ms); return minuteur(fn, ms, ...args); };
  globalThis.fetch = async (url, options) => {
    corps.push(JSON.parse(options.body));
    if (corps.length === 1) { temps += 180000; throw new DOMException('timeout', 'AbortError'); }
    return reponse();
  };
  try {
    const r = await analyserExercice(donnees, 'cle-de-test');
    assert.equal(r.reprise, true);
    assert.equal(r.donnees.objectif_eleve, ANALYSE_DEMO.objectif_eleve);
    assert.equal(corps.length, 2);
    assert.equal(corps[0].model, MODELES.raisonnement);
    assert.equal(corps[0].reasoning_effort, 'medium');
    assert.equal(corps[0].max_tokens, 6500);
    assert.notEqual(corps[1].model, corps[0].model);
    assert.equal(corps[1].reasoning_effort, undefined);
    assert.deepEqual(delais, [180000, 85000]);
  } finally { globalThis.fetch = initial; Date.now = horloge; globalThis.setTimeout = minuteur; }
});

test('analyse : une indisponibilité 503 utilise le secours, une clé refusée ou un quota ne sont pas relancés', async () => {
  const initial = globalThis.fetch;
  try {
    let appels = 0;
    globalThis.fetch = async () => { appels++; return appels === 1 ? new Response('{}', { status: 503 }) : reponse(); };
    assert.equal((await analyserExercice(donnees, 'cle-de-test')).reprise, true);
    assert.equal(appels, 2);
    for (const status of [401, 403, 429]) {
      appels = 0;
      globalThis.fetch = async () => { appels++; return new Response('{}', { status }); };
      await assert.rejects(analyserExercice(donnees, 'cle-de-test'), (e) => e.status === status);
      assert.equal(appels, 1);
    }
    const cleServeur = process.env.ALBERT_API_KEY;
    delete process.env.ALBERT_API_KEY;
    try {
      appels = 0;
      await assert.rejects(analyserExercice(donnees), (e) => e.code === 'ALBERT_KEY_MISSING');
      assert.equal(appels, 0);
    } finally { if (cleServeur !== undefined) process.env.ALBERT_API_KEY = cleServeur; }
  } finally { globalThis.fetch = initial; }
});

test('analyse : aucune tentative supplémentaire après épuisement du budget global', async () => {
  const initial = globalThis.fetch;
  const horloge = Date.now;
  let temps = 1000, appels = 0;
  Date.now = () => temps;
  globalThis.fetch = async () => { appels++; temps += 270000; throw new DOMException('timeout', 'AbortError'); };
  try {
    await assert.rejects(analyserExercice(donnees, 'cle-de-test'), (e) => e.code === 'ALBERT_TIMEOUT');
    assert.equal(appels, 1);
  } finally { globalThis.fetch = initial; Date.now = horloge; }
});
