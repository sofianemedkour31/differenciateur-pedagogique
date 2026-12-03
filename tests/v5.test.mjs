import test from 'node:test';
import assert from 'node:assert/strict';
import generer from '../src/pages/api/generer.js';
import critiquer from '../src/pages/api/critiquer.js';
import remplacer from '../src/pages/api/remplacer.js';
import adapter from '../src/pages/api/adapter.js';
import positionner from '../src/pages/api/positionner.js';
import { FICHES_DEMO, ANALYSE_DEMO, CRITIQUE_DEMO } from '../src/lib/exemple.js';
import { validerCritique } from '../src/lib/critique.js';
import { validerProjetImporte } from '../src/lib/importation.js';
import { documentsActifs, projetVide } from '../src/lib/projet.js';
import { enregistrerFiche, basculerReference, referencesPour } from '../src/lib/stockage.js';

const projet = projetVide();
const contexte = Object.fromEntries(['objectif', 'competence', 'perimetre', 'source', 'notion', 'lecon', 'niveau'].map((k) => [k, projet[k]]));
const reglage = { type: 'consolider', nbItems: 5 };
const reponse = () => ({ status(code) { this.code = code; return this; }, json(data) { this.data = data; }, setHeader() {} });

test('les nouvelles routes gardent les délais longs et transmettent l’objectif et le périmètre', async () => {
  const initial = fetch, minuteur = globalThis.setTimeout;
  const demandes = [], delais = [];
  globalThis.setTimeout = (fn, ms, ...args) => { delais.push(ms); return minuteur(fn, ms, ...args); };
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body); demandes.push(body);
    const nom = body.response_format.json_schema.name;
    const objet = nom === 'test_positionnement' ? FICHES_DEMO.positionnement
      : nom === 'critique_pedagogique' ? { ...CRITIQUE_DEMO, parcours: [CRITIQUE_DEMO.parcours[0]] }
      : FICHES_DEMO.consolider;
    return Response.json({ choices: [{ message: { content: JSON.stringify(objet) } }] });
  };
  try {
    for (const [handler, body] of [
      [generer, { ...contexte, parcours: reglage, analyse: ANALYSE_DEMO, passerelles: false }],
      [adapter, { ...contexte, parcours: reglage, fiche: FICHES_DEMO.consolider }],
      [positionner, { ...contexte, parcours: [reglage] }],
      [critiquer, { ...contexte, reglages: [reglage], fiches: { consolider: FICHES_DEMO.consolider }, portee: 'parcours' }],
    ]) {
      const res = reponse();
      await handler({ method: 'POST', headers: { 'x-albert-key': 'cle-personnelle-de-test' }, body }, res);
      assert.equal(res.code, 200);
      if (handler === generer) assert.equal(res.data.fiche.plus_loin, null);
      if (handler === adapter) assert.equal(res.data.fiche.reprise, null);
    }
    assert.deepEqual(delais, [180000, 180000, 180000, 260000]);
    assert.equal(demandes.at(-1).reasoning_effort, 'high');
    assert.equal(demandes.at(-1).max_tokens, 14000);
    assert.ok(demandes.slice(0, 3).every((d) => d.chat_template_kwargs.enable_thinking));
    assert.ok(demandes.every((d) => d.messages[1].content.includes(projet.objectif) && d.messages[1].content.includes(projet.perimetre)));
  } finally { globalThis.fetch = initial; globalThis.setTimeout = minuteur; }
});

test('un remplacement ne renvoie que les numéros demandés, sans doublons', async () => {
  const initial = fetch;
  globalThis.fetch = async () => Response.json({ choices: [{ message: { content: JSON.stringify({
    items: [2, 1, 2, 3].map((numero) => ({ numero, ...FICHES_DEMO.consolider.items[0] })),
  }) } }] });
  try {
    const res = reponse();
    await remplacer({ method: 'POST', headers: { 'x-albert-key': 'cle-personnelle-de-test' }, body: {
      ...contexte, parcours: reglage, fiche: FICHES_DEMO.consolider, items: [{ numero: 2, raison: 'Cet item est hors objectif.' }],
    } }, res);
    assert.equal(res.code, 200);
    assert.deepEqual(res.data.items.map((it) => it.numero), [2]);
  } finally { globalThis.fetch = initial; }
});

test('les quatre critères d’alignement déclenchent un remplacement et les items manquants sont refusés', () => {
  const d = { reglages: [reglage], fiches: { consolider: FICHES_DEMO.consolider }, portee: 'parcours' };
  for (const [champ, valeur] of [['mobilise_regle', false], ['reussite_sans_regle', true], ['hors_perimetre', true], ['reponse_juste', false]]) {
    const c = structuredClone(CRITIQUE_DEMO); c.parcours[0].items[0][champ] = valeur;
    const r = validerCritique(c, d);
    assert.equal(r.parcours[0].verdict, 'a_corriger');
    assert.deepEqual(r.parcours[0].aRemplacer.map((it) => it.numero), [1]);
  }
  assert.throws(() => validerCritique({ ...CRITIQUE_DEMO, parcours: [] }, d), (e) => e.code === 'CRITIQUE_INCOMPLETE');
});

test('une ancienne séance migre sans perdre les fiches adaptées ni l’historique', () => {
  const ancien = { version: 4, mode: 'rapide', source: projet.source, titre: 'Ma séance v4', analyse: { objectif: 'Mon ancien objectif' },
    critique: { parcours: [] }, journal: [], fiches: { accessible: { ...FICHES_DEMO.consolider, items: [{ ...FICHES_DEMO.consolider.items[0], bloom: 3 }] } } };
  const migre = validerProjetImporte(ancien);
  assert.equal(migre.version, 5);
  assert.equal(migre.objectif, 'Mon ancien objectif');
  assert.equal(migre.mode, 'rapide');
  assert.equal(migre.fiches.consolider_adapte.items[0].tache, 'transformer');
  assert.deepEqual(documentsActifs(migre), ['consolider_adapte']);
  assert.deepEqual(migre.historiqueV4.analyse, ancien.analyse);
  assert.deepEqual(validerProjetImporte(migre).historiqueV4, migre.historiqueV4);
});

test('les fiches de référence sont proposées pour la même notion, sans réutiliser la séance courante', () => {
  const contenu = new Map();
  globalThis.localStorage = { getItem: (k) => contenu.get(k) ?? null, setItem: (k, v) => contenu.set(k, v) };
  try {
    const id = enregistrerFiche({ ...projet, fiches: { consolider: FICHES_DEMO.consolider } });
    assert.equal(basculerReference(id), true);
    assert.ok(referencesPour(projet).consolider.includes(FICHES_DEMO.consolider.titre));
    assert.deepEqual(referencesPour({ ...projet, id }), {});
    assert.deepEqual(referencesPour({ ...projet, notion: 'Conjugaison', objectif: 'Conjuguer être au futur' }), {});
  } finally { delete globalThis.localStorage; }
});
