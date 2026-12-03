import test from 'node:test';
import assert from 'node:assert/strict';
import { chatJSON, extraireJSON, objetsJSON } from '../src/lib/albert.js';
import { FicheSchema, FICHE_JSON_SCHEMA } from '../src/lib/schemas.js';
import { FICHES_DEMO } from '../src/lib/exemple.js';

test('Albert : formats de repli, réparation et validation de la réponse', async () => {
  const initial = globalThis.fetch;
  const appels = [];
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    appels.push(body);
    assert.equal(options.headers.Authorization, 'Bearer cle-de-test');
    if (appels.length === 1) return new Response('{"error":"format inconnu"}', { status: 422 });
    const contenu = appels.length === 2 ? '{"titre":"incomplet"}' : JSON.stringify(FICHES_DEMO.consolider);
    return Response.json({ choices: [{ message: { content: contenu }, finish_reason: 'stop' }] });
  };
  try {
    const resultat = await chatJSON({ modele: 'modele-test-reparation', systeme: 'Rédige une fiche.', utilisateur: 'Un exercice.', schema: FicheSchema, jsonSchema: FICHE_JSON_SCHEMA, cle: 'cle-de-test' });
    assert.equal(resultat.reparation, true);
    assert.equal(resultat.format, 'json_object');
    assert.equal(resultat.donnees.titre, FICHES_DEMO.consolider.titre);
    assert.equal(appels.length, 3);
    assert.equal(appels[0].response_format.type, 'json_schema');
    assert.equal(appels[1].response_format.type, 'json_object');
    assert.equal(appels[2].messages.at(-1).role, 'user');
  } finally { globalThis.fetch = initial; }
});

test('les objets JSON sont extraits sans confondre brouillon, chaînes et réponse finale', () => {
  const texte = '<think>{"secret":"brouillon"}</think> {"essai":1}\n```json\n{"titre":"une accolade } et un mot \\\"cité\\\""}\n```';
  assert.equal(objetsJSON(texte).length, 2);
  assert.deepEqual(extraireJSON(texte), { titre: 'une accolade } et un mot "cité"' });
});

test('les replis partagent le budget maximal de la route', async () => {
  const initial = globalThis.fetch;
  const horloge = Date.now;
  let temps = 1000;
  let appels = 0;
  Date.now = () => temps;
  globalThis.fetch = async () => { appels++; temps += 60; return new Response('{}', { status: 422 }); };
  try {
    await assert.rejects(chatJSON({ modele: 'modele-test-budget', systeme: '', utilisateur: '', schema: FicheSchema,
      jsonSchema: FICHE_JSON_SCHEMA, cle: 'cle-de-test', timeoutMs: 100, budgetMs: 100 }), (e) => e.status === 504);
    assert.equal(appels, 2);
  } finally { globalThis.fetch = initial; Date.now = horloge; }
});

test('les paramètres de réflexion refusés sont retirés sans abandonner la validation', async () => {
  const initial = globalThis.fetch;
  const bodies = [];
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    bodies.push(body);
    if (body.reasoning_effort) return new Response('{}', { status: 400 });
    return Response.json({ choices: [{ message: { content: JSON.stringify(FICHES_DEMO.consolider) } }] });
  };
  try {
    const demande = { modele: 'gpt-oss-test-repli', systeme: '', utilisateur: '', schema: FicheSchema,
      jsonSchema: FICHE_JSON_SCHEMA, cle: 'cle-de-test', effort: 'high' };
    const r = await chatJSON(demande);
    assert.equal(r.reflexion, false);
    assert.equal(bodies.length, 4);
    await chatJSON(demande);
    assert.equal(bodies.length, 5);
    assert.equal(bodies.at(-1).reasoning_effort, undefined);
  } finally { globalThis.fetch = initial; }
});

test('Albert : les erreurs de clé ou de quota ne provoquent pas de nouvelles tentatives', async () => {
  const initial = globalThis.fetch;
  try {
    for (const status of [401, 429]) {
      let appels = 0;
      globalThis.fetch = async () => { appels++; return new Response('{}', { status }); };
      await assert.rejects(chatJSON({ modele: `modele-test-${status}`, systeme: '', utilisateur: '', schema: FicheSchema, jsonSchema: FICHE_JSON_SCHEMA, cle: 'cle-de-test' }), (e) => e.status === status);
      assert.equal(appels, 1);
    }
  } finally { globalThis.fetch = initial; }
  assert.deepEqual(extraireJSON('Voici : ```json\n{"ok":true}\n```'), { ok: true });
});
