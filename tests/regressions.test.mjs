import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { destinationInterne } from '../src/lib/navigation.js';
import { refuserAcces } from '../src/lib/api.js';
import { FicheSchema, PositionnementSchema, GenererEntree, AnalyseClient, AnalyseSchema } from '../src/lib/schemas.js';
import { FICHES_DEMO, ANALYSE_DEMO, CRITIQUE_DEMO, JOURNAL_DEMO } from '../src/lib/exemple.js';
import { projetVide, preparerFiche } from '../src/lib/projet.js';
import { enregistrerFiche, chargerFiche, exporterFiche, exporterBibliotheque, importerDonnees, listerFiches, dupliquerFiche, supprimerFiche } from '../src/lib/stockage.js';

test('la connexion conserve les liens internes et refuse les redirections externes', () => {
  assert.equal(destinationInterne('/bibliotheque?q=accord#fiche'), '/bibliotheque?q=accord#fiche');
  for (const lien of ['//example.com', '/\\example.com', '/\t/example.com', 'https://example.com', undefined]) {
    assert.equal(destinationInterne(lien), '/');
  }
});

test('les routes payantes vérifient le cookie, même sans middleware', () => {
  const precedent = process.env.ACCESS_CODE;
  process.env.ACCESS_CODE = 'code-de-test';
  try {
    const res = { status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
    for (const valeur of ['', 'a'.repeat(63), 'é'.repeat(64), '0'.repeat(64)]) {
      assert.equal(refuserAcces({ cookies: { dp_acces: valeur } }, res), true);
      assert.equal(res.code, 401);
    }
    const cookie = createHash('sha256').update('dp:code-de-test').digest('hex');
    assert.equal(refuserAcces({ cookies: { dp_acces: cookie } }, res), false);
    delete process.env.ACCESS_CODE;
    assert.equal(refuserAcces({}, res), false);
  } finally {
    if (precedent === undefined) delete process.env.ACCESS_CODE;
    else process.env.ACCESS_CODE = precedent;
  }
});

test('les trois fiches d’exemple et les demandes respectent les schémas', () => {
  for (const [id, fiche] of Object.entries(FICHES_DEMO)) assert.equal((id === 'positionnement' ? PositionnementSchema : FicheSchema).safeParse(fiche).success, true);
  assert.equal(GenererEntree.safeParse({ objectif: 'Écrire les noms au pluriel.', source: 'Complète les accords.', niveau: 'CE2', parcours: { type: 'consolider', bloom: 3, etayage: 'fort', nbItems: 5 } }).success, true);
  assert.equal(GenererEntree.safeParse({ source: 'court' }).success, false);
});

test('bibliothèque : enregistrer, rouvrir, dupliquer, exporter et importer sans écraser', () => {
  const contenu = new Map();
  globalThis.localStorage = { getItem: (k) => contenu.get(k) ?? null, setItem: (k, v) => contenu.set(k, v) };
  const projet = { ...projetVide(), fiches: Object.fromEntries(Object.entries(FICHES_DEMO).map(([k, f]) => [k, preparerFiche(f)])) };
  const id = enregistrerFiche(projet);
  const relu = chargerFiche(id);
  assert.equal(relu.fiches.consolider.titre, projet.fiches.consolider.titre);
  const copie = dupliquerFiche(id);
  assert.notEqual(copie, id);
  assert.equal(importerDonnees(exporterFiche(relu)), 1);
  assert.equal(listerFiches().length, 3);
  const sauvegarde = exporterBibliotheque();
  assert.equal(importerDonnees(sauvegarde), 3);
  assert.equal(new Set(listerFiches().map((f) => f.id)).size, 6);
  supprimerFiche(copie);
  assert.equal(listerFiches().length, 5);
  // Une réponse volontairement laissée vide reste importable.
  relu.fiches.consolider.items[0].reponse = '';
  assert.equal(importerDonnees(exporterFiche(relu)), 1);
  const avant = exporterBibliotheque();
  for (const fiches of [{ consolider: {} }, { consolider: { ...FICHES_DEMO.consolider, items: 'invalide' } }]) {
    assert.throws(() => importerDonnees({ format: 'differenciateur-fiche', projet: { ...projet, fiches } }), /invalide/);
  }
  assert.throws(() => importerDonnees({ ...sauvegarde, fiches: [...sauvegarde.fiches, null] }), /invalide/);
  assert.deepEqual(exporterBibliotheque().fiches, avant.fiches);
  delete globalThis.localStorage;
});

test('les exports v5 conservent analyse, critique, journal, mode et tâches', () => {
  assert.equal(AnalyseClient.safeParse({ ...ANALYSE_DEMO, corpus: [] }).success, true);
  assert.equal(AnalyseSchema.safeParse({ ...ANALYSE_DEMO, corpus: [] }).success, false);
  const contenu = new Map();
  globalThis.localStorage = { getItem: (k) => contenu.get(k) ?? null, setItem: (k, v) => contenu.set(k, v) };
  try {
    const projet = { ...projetVide(), mode: 'rapide', analyse: structuredClone(ANALYSE_DEMO), critique: CRITIQUE_DEMO, journal: JOURNAL_DEMO,
      fiches: { consolider: preparerFiche(FICHES_DEMO.consolider) } };
    // Une ligne de corpus ajoutée mais encore vide doit pouvoir être sauvegardée.
    projet.analyse.corpus.push({ entree: '', sortie: '', cas: 'regulier', frequence: 'frequent', remarque: '' });
    projet.fiches.consolider.items[0].tache = 'justifier';
    importerDonnees(exporterFiche(projet));
    const relu = chargerFiche(listerFiches()[0].id);
    assert.deepEqual(relu.analyse, projet.analyse);
    assert.deepEqual(relu.critique, projet.critique);
    assert.deepEqual(relu.journal, projet.journal);
    assert.equal(relu.mode, 'rapide');
    assert.equal(relu.fiches.consolider.items[0].tache, 'justifier');
    assert.throws(() => importerDonnees(exporterFiche({ ...projet, critique: { parcours: 'invalide' } })), /invalide/);
  } finally { delete globalThis.localStorage; }
});
