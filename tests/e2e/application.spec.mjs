import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function connexion(page) {
  await page.goto('/');
  await expect(page).toHaveURL(/\/acces\?/);
  await page.getByLabel('Code d’accès', { exact: true }).fill('code-de-test-local');
  await page.getByRole('button', { name: 'Accéder à l’application' }).click();
  await expect(page.getByRole('button', { name: 'Voir un exemple complet' })).toBeVisible();
}

test('accès : refus des requêtes anonymes et des entrées invalides', async ({ request }) => {
  for (const route of ['analyser', 'generer', 'critiquer', 'reviser', 'relire', 'ocr', 'adapter', 'remplacer', 'positionner']) {
    expect((await request.post(`/api/${route}`, { data: {} })).status()).toBe(401);
  }
  expect((await request.post('/api/acces', { data: { code: 'incorrect' } })).status()).toBe(401);
  expect((await request.post('/api/acces', { data: { code: 'code-de-test-local' } })).status()).toBe(200);
  for (const route of ['analyser', 'generer', 'critiquer', 'reviser', 'relire', 'ocr', 'adapter', 'remplacer', 'positionner']) {
    expect((await request.post(`/api/${route}`, { data: {} })).status()).toBe(400);
    expect((await request.get(`/api/${route}`)).status()).toBe(405);
  }
  const demande = { objectif: 'Écrire les noms au pluriel.', source: 'Complète avec le bon accord.', parcours: { type: 'consolider', nbItems: 5 } };
  const sansCle = await request.post('/api/generer', { data: demande });
  expect(sansCle.status()).toBe(503);
  expect((await sansCle.json()).erreur).toContain('Aucune clé Albert');
});

test('exemples : édition, sauvegarde, réouverture, export/import et impression A5/A4', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await connexion(page);
  await page.getByRole('button', { name: 'Voir un exemple complet' }).click();
  for (const nom of ['Consolider', 'Approfondir', 'S’entraîner']) {
    await page.getByRole('tab', { name: nom, exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: `${nom}` })).toBeVisible();
  }
  await page.getByRole('tab', { name: 'Consolider', exact: true }).click();
  await page.getByLabel('Titre', { exact: true }).fill('Les accords — vérification');
  await expect(page.getByRole('tabpanel').getByRole('heading', { name: 'Les accords — vérification' })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('editeur.png'), fullPage: true });
  await page.getByLabel('Nom de la séance dans la bibliothèque').fill('Les accords — vérification');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page).toHaveURL(/\?id=/);
  await page.reload();
  await expect(page.getByLabel('Titre', { exact: true })).toHaveValue('Les accords — vérification');
  const telechargement = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const fichier = await telechargement;
  const donnees = await readFile(await fichier.path());
  expect(JSON.parse(donnees).format).toBe('differenciateur-fiche');
  // Capture le DOM envoyé à l’impression, sans ouvrir de dialogue système.
  await page.evaluate(() => { window.print = () => { window.__impression = document.querySelector('.zone-impression').outerHTML; }; });
  await page.getByRole('button', { name: 'Imprimer', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Imprimer', exact: true }).click();
  await expect(page.locator('.zone-impression--a5 .feuille')).toHaveCount(11);
  await expect.poll(() => page.evaluate(() => Boolean(window.__impression))).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.coque-app')).toBeHidden();
  await expect(page.locator('.zone-impression')).toBeVisible();
  const pdfA5 = await page.pdf({ path: test.info().outputPath('fiches-a5.pdf'), preferCSSPageSize: true });
  expect((pdfA5.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length).toBe(12);
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.getByRole('button', { name: 'Imprimer', exact: true }).click();
  await page.getByRole('radio', { name: '2 × A5 sur une feuille A4' }).check();
  await page.getByRole('dialog').getByRole('button', { name: 'Imprimer', exact: true }).click();
  await expect(page.locator('.zone-impression--a4x2 .planche-a4')).toHaveCount(8);
  await expect.poll(() => page.evaluate(() => window.__impression.includes('a4x2'))).toBe(true);
  await page.emulateMedia({ media: 'print' });
  const pdfA4 = await page.pdf({ path: test.info().outputPath('fiches-a4.pdf'), preferCSSPageSize: true });
  expect((pdfA4.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length).toBe(9);
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.getByRole('link', { name: 'Ma bibliothèque' }).click();
  await expect(page.getByRole('link', { name: 'Les accords — vérification' })).toBeVisible();
  await page.getByRole('button', { name: 'Utiliser comme modèle', exact: true }).click();
  await expect(page.getByText('Fiche de référence', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Dupliquer', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Les accords — vérification (copie)' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'fiche.json', mimeType: 'application/json', buffer: donnees });
  await expect(page.getByRole('button', { name: 'Dupliquer', exact: true })).toHaveCount(3);
  await page.locator('input[type=file]').setInputFiles({ name: 'invalide.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"differenciateur-fiche","projet":{"fiches":{"soutien":{}}}}') });
  await expect(page.getByRole('alert').filter({ hasText: 'fiche invalide' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Dupliquer', exact: true })).toHaveCount(3);
  expect(erreurs).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: test.info().outputPath('bibliotheque-mobile.png'), fullPage: true });
});

test('démarche approfondie : six étapes, cache, analyse modifiée et OCR via les vraies routes', async ({ page }) => {
  await connexion(page);
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
  const appels = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/')) appels.push(new URL(r.url()).pathname); });
  const generation = page.waitForResponse((r) => r.url().endsWith('/api/generer') && r.status() === 200);
  const revision = page.waitForResponse((r) => r.url().endsWith('/api/reviser') && r.status() === 200);
  const relecture = page.waitForResponse((r) => r.url().endsWith('/api/relire') && r.status() === 200);
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await generation;
  expect((await (await revision).json()).compteRendu).toContain('corrigée');
  expect((await (await relecture).json()).sources).toMatchObject({ verification: true, orthographe: true });
  await expect(page.getByRole('tab', { name: 'Consolider', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Approfondir', exact: true })).toBeVisible();
  expect(appels).toEqual([...Array(5).fill('/api/analyser'), '/api/generer', '/api/generer', '/api/generer', '/api/positionner', ...Array(4).fill('/api/critiquer'), '/api/remplacer', ...Array(3).fill('/api/reviser'), '/api/relire']);
  await page.getByRole('tab', { name: /Analyse et démarche/ }).click();
  await expect(page.getByText('Révisée automatiquement', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Objectif reformulé pour l’élève')).toHaveValue(/écrire au pluriel/);
  await page.screenshot({ path: test.info().outputPath('analyse-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('analyse-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  appels.length = 0;
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await expect(page.getByText('Documents repris d’une démarche identique déjà menée.', { exact: true })).toBeVisible();
  expect(appels).toEqual([]);
  await page.getByRole('tab', { name: /Analyse et démarche/ }).click();
  await page.getByRole('textbox', { name: 'Règle', exact: true }).fill('La règle modifiée pour la classe est conservée.');
  const nouvelleRedaction = page.waitForRequest((r) => r.url().endsWith('/api/generer'));
  await page.getByRole('button', { name: 'Rédiger à nouveau à partir de cette analyse' }).click();
  expect((await nouvelleRedaction).postDataJSON().analyse.regle).toBe('La règle modifiée pour la classe est conservée.');
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  expect(appels).not.toContain('/api/analyser');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page).toHaveURL(/\?id=/);
  await page.reload();
  await page.getByRole('tab', { name: /Analyse et démarche/ }).click();
  await expect(page.getByRole('textbox', { name: 'Règle', exact: true })).toHaveValue('La règle modifiée pour la classe est conservée.');
  const ocr = page.waitForResponse((r) => r.url().endsWith('/api/ocr') && r.status() === 200);
  await page.locator('input[accept="image/*"]').setInputFiles({ name: 'exercice.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH0sAAAAASUVORK5CYII=', 'base64') });
  await ocr;
  await expect(page.getByLabel('Exercice tel que vous le donnez à la classe')).toHaveValue('Complète : les chats …… dans le jardin.');
});

test('la critique partielle est signalée et se relance sans refaire les fiches ni l’analyse', async ({ page }) => {
  await connexion(page);
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
  let panne = true;
  await page.route('**/api/critiquer', (route) => {
    const body = route.request().postDataJSON();
    if (panne && body.portee === 'parcours' && body.reglages[0].type === 'approfondir') {
      return route.fulfill({ status: 504, contentType: 'application/json', body: JSON.stringify({ erreur: 'Critique trop lente pour le test.', code: 'ALBERT_TIMEOUT' }) });
    }
    return route.continue();
  });
  const appels = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/')) appels.push(new URL(r.url()).pathname); });
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  await page.getByRole('tab', { name: 'Consolider', exact: true }).click();
  await page.getByLabel('Titre', { exact: true }).fill('Fiche personnalisée à conserver');
  await page.getByRole('tab', { name: /Analyse et démarche/ }).click();
  await expect(page.getByText('Non vérifié', { exact: true })).toBeVisible();
  await expect(page.getByText(/Examen non abouti : Critique trop lente/)).toBeVisible();
  panne = false;
  appels.length = 0;
  await page.getByRole('button', { name: 'Relancer la critique et la correction' }).click();
  await expect(page.getByRole('button', { name: 'Relancer la critique et la correction' })).toBeEnabled();
  expect(appels).not.toContain('/api/analyser');
  expect(appels).not.toContain('/api/generer');
  expect(appels.filter((u) => u === '/api/critiquer')).toHaveLength(4);
  await expect(page.getByText('Non vérifié', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Révisée automatiquement', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Consolider', exact: true }).click();
  await expect(page.getByLabel('Titre', { exact: true })).toHaveValue('Fiche personnalisée à conserver');
});

test('démarche rapide : analyse, rédaction et relecture, sans conserver une ancienne critique', async ({ page }) => {
  await connexion(page);
  await page.getByRole('button', { name: 'Voir un exemple complet' }).click();
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
  await page.getByRole('radio', { name: 'Rapide', exact: true }).check();
  const appels = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/')) appels.push(new URL(r.url()).pathname); });
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  expect(appels).toContain('/api/analyser');
  expect(appels).toContain('/api/relire');
  expect(appels).not.toContain('/api/critiquer');
  expect(appels).not.toContain('/api/reviser');
  await page.getByRole('tab', { name: /Analyse et démarche/ }).click();
  await expect(page.getByRole('heading', { name: 'Critique croisée', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Objectif reformulé pour l’élève')).toBeVisible();
});

test('une clé manquante arrête les appels, puis une analyse indisponible réussit avec le modèle de secours', async ({ page }) => {
  await connexion(page);
  const appels = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/')) appels.push(new URL(r.url()).pathname); });
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Aucune clé Albert disponible' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  expect(appels).toEqual(['/api/analyser']);
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
  await page.getByLabel('Exercice tel que vous le donnez à la classe').fill('Analyse indisponible pour le test. Complète les noms au pluriel.');
  const analyse = page.waitForResponse((r) => r.url().endsWith('/api/analyser') && r.status() === 200);
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  expect((await (await analyse).json()).meta.reprise).toBe(true);
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  await expect(page.getByRole('tab', { name: 'Consolider', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: /Analyse et démarche/ }).click();
  await expect(page.getByText(/Analyse obtenue avec un modèle de secours/).first()).toBeVisible();
});

test('versions adaptées, positionnement et remplacement manuel d’un seul item', async ({ page }) => {
  await connexion(page);
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
  await page.getByRole('checkbox', { name: 'Version adaptée en plus' }).nth(1).check();
  const objectif = await page.getByLabel('Ce que l’élève doit savoir faire à la fin de la séance').inputValue();
  const payloads = [];
  page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/(generer|adapter|positionner|critiquer|remplacer|reviser)$/.test(new URL(r.url()).pathname)) payloads.push(r.postDataJSON()); });
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  await expect(page.getByRole('tab', { name: 'Test', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: /^S’entraîner adapté/ }).click();
  await expect(page.getByRole('tabpanel', { name: 'S’entraîner adapté', exact: true })).toBeVisible();
  expect(payloads.every((p) => p.objectif === objectif)).toBe(true);
  await page.getByRole('tab', { name: 'Consolider', exact: true }).click();
  const enonces = page.getByLabel('Énoncé (« …… » pour la zone à compléter)', { exact: true });
  const valeurs = await enonces.evaluateAll((els) => els.map((e) => e.value));
  await page.getByRole('button', { name: 'Hors objectif', exact: true }).nth(1).click();
  await page.getByLabel('Pourquoi cet item ne convient-il pas ? (facultatif)').fill('Il ne fait pas appliquer la règle.');
  await page.getByRole('button', { name: 'Remplacer cet item', exact: true }).click();
  await expect(enonces.nth(1)).toHaveValue('un métal → des ……');
  expect(await enonces.count()).toBe(valeurs.length);
  for (let i = 0; i < valeurs.length; i++) if (i !== 1) await expect(enonces.nth(i)).toHaveValue(valeurs[i]);
  expect(payloads.at(-1).items).toEqual([{ numero: 2, raison: 'Il ne fait pas appliquer la règle.' }]);
  await page.screenshot({ path: test.info().outputPath('remplacement-v5.png'), fullPage: true });
});

test('l’objectif est obligatoire avant de lancer une génération', async ({ page }) => {
  await connexion(page);
  await page.getByLabel('Ce que l’élève doit savoir faire à la fin de la séance').fill('');
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeDisabled();
});

test('analyse interrompue : reprise après rechargement sans refaire la règle', async ({ page }) => {
  await connexion(page);
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
  let panne = true;
  const sousEtapes = [];
  await page.route('**/api/analyser', (route) => {
    const d = route.request().postDataJSON(); sousEtapes.push(d.portee);
    if (panne && d.portee === 'corpus') return route.fulfill({ status: 504, contentType: 'application/json', body: JSON.stringify({ erreur: 'Corpus trop lent pour le test.', code: 'ALBERT_TIMEOUT' }) });
    return route.continue();
  });
  let redactions = 0;
  page.on('request', (r) => { if (r.url().endsWith('/api/generer')) redactions++; });
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Corpus trop lent' })).toBeVisible();
  expect(redactions).toBe(0);
  await page.reload();
  panne = false; sousEtapes.length = 0;
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  expect(sousEtapes).toEqual(['corpus','plan','plan','plan']);
  await expect(page.getByRole('tab', { name: 'Consolider', exact: true })).toBeVisible();
});

test('révision interrompue : fiches visibles et reprise des seuls items restants après rechargement', async ({ page }) => {
  await connexion(page);
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
  let panne = true, liberer, entre;
  const attente = new Promise((r) => { liberer = r; });
  const entree = new Promise((r) => { entre = r; });
  await page.route('**/api/reviser', async (route) => {
    const d = route.request().postDataJSON();
    if (panne && d.portee === 'items' && d.numeros[0] === 3) {
      entre(); await attente;
      return route.fulfill({ status: 504, contentType: 'application/json', body: JSON.stringify({ erreur: 'Derniers items trop lents pour le test.', code: 'ALBERT_TIMEOUT' }) });
    }
    return route.continue();
  });
  await page.getByRole('button', { name: 'Générer les documents', exact: true }).click();
  await entree;
  await expect(page.getByRole('button', { name: 'Génération en cours…', exact: true })).toBeDisabled();
  await expect(page.getByRole('tab', { name: 'Approfondir', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Approfondir', exact: true }).click();
  await expect(page.getByLabel('Titre', { exact: true })).toBeDisabled();
  const apresErreur = [];
  page.on('request', (r) => { if (/\/api\/(relire|adapter)$/.test(r.url())) apresErreur.push(r.url()); });
  liberer();
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  expect(apresErreur).toEqual([]);
  await page.reload();
  await page.getByRole('tab', { name: /Analyse et démarche/ }).click();
  await expect(page.getByRole('button', { name: 'Reprendre les corrections interrompues' })).toBeVisible();
  const appels = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/')) appels.push({ chemin: new URL(r.url()).pathname, body: r.postDataJSON() }); });
  panne = false;
  await page.getByRole('button', { name: 'Reprendre les corrections interrompues' }).click();
  await expect(page.getByRole('button', { name: 'Générer les documents', exact: true })).toBeEnabled();
  expect(appels.some((r) => ['/api/analyser','/api/generer','/api/critiquer'].includes(r.chemin))).toBe(false);
  expect(appels.filter((r) => r.chemin === '/api/reviser').map((r) => r.body.numeros)).toEqual([[3,4]]);
  await expect(page.getByText('Révisée automatiquement', { exact: true })).toBeVisible();
});
