import test from 'node:test';
import assert from 'node:assert/strict';
import { analyserParEtapes, reviserParEtapes } from '../src/lib/preparation.js';
import { lancerDemarche } from '../src/lib/demarche.js';
import reviser from '../src/pages/api/reviser.js';
import { ANALYSE_DEMO, FICHES_DEMO, CRITIQUE_DEMO } from '../src/lib/exemple.js';
import { projetVide } from '../src/lib/projet.js';

const projet = projetVide();
const contexte = Object.fromEntries(['objectif','competence','perimetre','source','notion','lecon','niveau'].map((k) => [k, projet[k]]));
const reglages = [{ type: 'consolider', nbItems: 5 }, { type: 'approfondir', nbItems: 4 }];
const installerStockage = () => {
  const map = new Map();
  globalThis.localStorage = { getItem: (k) => map.get(k) ?? null, setItem: (k,v) => map.set(k,v), removeItem: (k) => map.delete(k) };
};
const analysePour = (d) => ({ ...ANALYSE_DEMO, ...(d.portee === 'plan' ? { plans: ANALYSE_DEMO.plans.filter((p) => p.parcours === d.parcours[0].type) } : {}) });

test('analyse interrompue : seule la sous-étape manquante est rappelée et un nouvel objectif invalide la reprise', async () => {
  installerStockage(); const initial = fetch; const appels = []; let panne = true;
  globalThis.fetch = async (url, options) => {
    const d = JSON.parse(options.body); appels.push(d);
    if (panne && d.portee === 'plan' && d.parcours[0].type === 'approfondir') return Response.json({ erreur: 'Temps dépassé', code: 'ALBERT_TIMEOUT' }, { status: 504 });
    return Response.json({ analyse: analysePour(d) });
  };
  try {
    await assert.rejects(analyserParEtapes(contexte, reglages), (e) => e.code === 'ALBERT_TIMEOUT');
    assert.deepEqual(appels.map((d) => d.portee), ['fond', 'corpus', 'plan', 'plan']);
    panne = false; appels.length = 0;
    const r = await analyserParEtapes(contexte, reglages);
    assert.equal(r.analyse.plans.length, 2);
    assert.deepEqual(appels.map((d) => [d.portee, d.parcours[0].type]), [['plan', 'approfondir']]);
    appels.length = 0;
    await analyserParEtapes({ ...contexte, objectif: 'Accorder les adjectifs au pluriel.' }, reglages);
    assert.equal(appels[0].portee, 'fond');
  } finally { globalThis.fetch = initial; delete globalThis.localStorage; }
});

test('analyse incomplète : aucune rédaction sans référence validée', async () => {
  installerStockage(); const initial = fetch; const appels = []; const publications = [];
  globalThis.fetch = async (url, options) => {
    const d = JSON.parse(options.body); appels.push(url);
    if (d.portee === 'corpus') return Response.json({ erreur: 'Temps dépassé', code: 'ALBERT_TIMEOUT' }, { status: 504 });
    return Response.json({ analyse: analysePour(d) });
  };
  try {
    await assert.rejects(lancerDemarche({ projet, cibles: ['consolider'], onResultat: (p) => publications.push(p) }), (e) => e.code === 'ALBERT_TIMEOUT');
    assert.ok(appels.every((u) => u === '/api/analyser'));
    assert.ok(publications.some((p) => p.journal?.some((e) => e.etape === 'analyse' && e.statut === 'erreur')));
  } finally { globalThis.fetch = initial; delete globalThis.localStorage; }
});

test('révision interrompue : cadre et premiers items sont conservés, reprise sur les deux items restants', async () => {
  installerStockage(); const initial = fetch; const appels = []; let panne = true, derniere;
  const donnees = { ...contexte, parcours: reglages[1], fiche: structuredClone(FICHES_DEMO.approfondir), problemes: [{ gravite: 'important', categorie: 'consigne', localisation: 'consigne', constat: 'Clarifier.', correction: '' }] };
  globalThis.fetch = async (url, options) => {
    const d = JSON.parse(options.body); appels.push(d);
    if (panne && d.numeros?.[0] === 3) return Response.json({ erreur: 'Temps dépassé' }, { status: 504 });
    const fiche = structuredClone(d.fiche);
    if (d.portee === 'cadre') fiche.rappel = 'Rappel corrigé.';
    else for (const n of d.numeros) fiche.items[n - 1].reponse = `Correction ${n}`;
    return Response.json({ fiche, compteRendu: 'Correction vérifiée.' });
  };
  try {
    await assert.rejects(reviserParEtapes(donnees, (f) => { derniere = f; }));
    assert.equal(derniere.rappel, 'Rappel corrigé.');
    assert.equal(derniere.items[0].reponse, 'Correction 1');
    panne = false; appels.length = 0;
    const apresInterface = { ...derniere, items: derniere.items.map((it) => ({ uid: 'interface', ...it, alerte: 'ancien signalement' })) };
    const r = await reviserParEtapes({ ...donnees, fiche: apresInterface });
    assert.deepEqual(appels.map((d) => d.numeros), [[3,4]]);
    assert.equal(r.fiche.items[3].reponse, 'Correction 4');
    appels.length = 0;
    await reviserParEtapes({ ...donnees, fiche: { ...r.fiche, titre: 'Modification de l’enseignant' } });
    assert.equal(appels[0].portee, 'cadre');
  } finally { globalThis.fetch = initial; delete globalThis.localStorage; }
});

test('la révision du cadre préserve les items ; une réponse partielle sur les items est refusée', async () => {
  const initial = fetch; let scope = 'cadre'; const requetes = [];
  globalThis.fetch = async (url, options) => {
    requetes.push(JSON.parse(options.body));
    return Response.json({ choices: [{ message: { content: JSON.stringify(scope === 'cadre'
      ? { ...FICHES_DEMO.approfondir, items: [] }
      : { items: [{ ...FICHES_DEMO.approfondir.items[0], numero: 1 }] }) } }] });
  };
  const appeler = async (portee) => {
    const res = { status(code) { this.code = code; return this; }, json(data) { this.data = data; }, setHeader() {} };
    await reviser({ method: 'POST', headers: { 'x-albert-key': 'cle-personnelle-de-test' }, body: {
      ...contexte, portee, ...(portee === 'items' ? { numeros: [1,2] } : {}), parcours: reglages[1], fiche: FICHES_DEMO.approfondir,
      problemes: [{ gravite: 'important', categorie: 'consigne', localisation: 'consigne', constat: 'Clarifier la consigne.', correction: '' }],
    } }, res);
    return res;
  };
  try {
    const cadre = await appeler(scope);
    assert.equal(cadre.code, 200);
    assert.deepEqual(cadre.data.fiche.items, FICHES_DEMO.approfondir.items);
    scope = 'items'; const incomplet = await appeler(scope);
    assert.equal(incomplet.code, 502);
    assert.equal(incomplet.data.code, 'REVISION_INCOMPLETE');
    assert.ok(requetes.every((d) => d.chat_template_kwargs.enable_thinking && d.max_tokens === 10000));
  } finally { globalThis.fetch = initial; }
});

test('les fiches sont publiées pendant que la critique attend encore sa réponse', async () => {
  installerStockage(); const initial = fetch; const publications = [];
  let terminer, commence;
  const attente = new Promise((r) => { terminer = r; });
  const entreeCritique = new Promise((r) => { commence = r; });
  globalThis.fetch = async (url, options) => {
    const d = JSON.parse(options.body);
    if (url === '/api/analyser') return Response.json({ analyse: analysePour(d) });
    if (url === '/api/generer') return Response.json({ fiche: FICHES_DEMO.consolider });
    if (url === '/api/critiquer') { commence(); await attente; return Response.json({ critique: { ...CRITIQUE_DEMO, parcours: [CRITIQUE_DEMO.parcours[0]] } }); }
    if (url === '/api/relire') return Response.json({ signalements: [], sources: {}, avertissements: [] });
    throw new Error(url);
  };
  try {
    const p = { ...projet, parcours: { ...projet.parcours, entrainer: { ...projet.parcours.entrainer, actif: false }, approfondir: { ...projet.parcours.approfondir, actif: false } } };
    const travail = lancerDemarche({ projet: p, cibles: ['consolider'], onResultat: (r) => publications.push(r) });
    await entreeCritique;
    assert.ok(publications.some((r) => r.fiches?.consolider));
    terminer(); await travail;
  } finally { terminer(); globalThis.fetch = initial; delete globalThis.localStorage; }
});
