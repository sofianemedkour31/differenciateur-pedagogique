import test from 'node:test';
import assert from 'node:assert/strict';
import { chatJSON, extraireJSON } from '../src/lib/albert.js';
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
    const contenu = appels.length === 2 ? '{"titre":"incomplet"}' : JSON.stringify(FICHES_DEMO.soutien);
    return Response.json({ choices: [{ message: { content: contenu }, finish_reason: 'stop' }] });
  };
  try {
    const resultat = await chatJSON({ modele: 'modele-test-reparation', systeme: 'Rédige une fiche.', utilisateur: 'Un exercice.', schema: FicheSchema, jsonSchema: FICHE_JSON_SCHEMA, cle: 'cle-de-test' });
    assert.equal(resultat.reparation, true);
    assert.equal(resultat.format, 'json_object');
    assert.equal(resultat.donnees.titre, FICHES_DEMO.soutien.titre);
    assert.equal(appels.length, 3);
    assert.equal(appels[0].response_format.type, 'json_schema');
    assert.equal(appels[1].response_format.type, 'json_object');
    assert.equal(appels[2].messages.at(-1).role, 'user');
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
