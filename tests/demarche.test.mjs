import test from 'node:test';
import assert from 'node:assert/strict';
import { lancerDemarche } from '../src/lib/demarche.js';
import { projetVide } from '../src/lib/projet.js';
import { FICHES_DEMO, ANALYSE_DEMO, CRITIQUE_DEMO } from '../src/lib/exemple.js';

test('une critique échouée peut être relancée ; seule une démarche réussie est mise en cache', async () => {
  const initial = globalThis.fetch;
  const contenu = new Map();
  globalThis.localStorage = { getItem: (k) => contenu.get(k) ?? null, setItem: (k, v) => contenu.set(k, v), removeItem: (k) => contenu.delete(k) };
  let panne = true;
  const appels = [];
  globalThis.fetch = async (url, options) => {
    appels.push(url);
    if (url === '/api/analyser') { const d = JSON.parse(options.body); return Response.json({ analyse: { ...ANALYSE_DEMO, ...(d.portee === 'plan' ? { plans: ANALYSE_DEMO.plans.filter((p) => p.parcours === d.parcours[0].type) } : {}) } }); }
    if (url === '/api/generer') return Response.json({ fiche: FICHES_DEMO.consolider, meta: {} });
    if (url === '/api/critiquer') return panne ? Response.json({ erreur: 'Service indisponible' }, { status: 502 }) : Response.json({ critique: CRITIQUE_DEMO });
    if (url === '/api/relire') return Response.json({ signalements: [], sources: {}, avertissements: [] });
    throw new Error(`Appel inattendu : ${url}`);
  };
  try {
    const projet = projetVide();
    projet.parcours.approfondir.actif = false;
    projet.parcours.entrainer.actif = false;
    const demande = { projet, cibles: ['consolider'] };
    const echec = await lancerDemarche(demande);
    assert.equal(echec.journal.find((e) => e.etape === 'critique').statut, 'erreur');
    panne = false;
    const reussite = await lancerDemarche(demande);
    assert.equal(appels.filter((u) => u === '/api/critiquer').length, 2);
    assert.equal(reussite.depuisCache, undefined);
    const nombre = appels.length;
    assert.equal((await lancerDemarche(demande)).depuisCache, true);
    assert.equal(appels.length, nombre);
  } finally { globalThis.fetch = initial; delete globalThis.localStorage; }
});

test('une clé absente ou refusée et un quota atteint arrêtent la démarche avant la rédaction', async () => {
  const initial = globalThis.fetch;
  const contenu = new Map();
  globalThis.localStorage = { getItem: (k) => contenu.get(k) ?? null, setItem: (k, v) => contenu.set(k, v) };
  try {
    for (const code of ['ALBERT_KEY_MISSING', 'ALBERT_KEY_REJECTED', 'ALBERT_QUOTA']) {
      const appels = [];
      globalThis.fetch = async (url) => { appels.push(url); return Response.json({ erreur: 'Vérifiez les réglages Albert.', code }, { status: 503 }); };
      await assert.rejects(lancerDemarche({ projet: projetVide(), cibles: ['consolider'] }), (e) => e.code === code);
      assert.deepEqual(appels, ['/api/analyser']);
    }
  } finally { globalThis.fetch = initial; delete globalThis.localStorage; }
});
