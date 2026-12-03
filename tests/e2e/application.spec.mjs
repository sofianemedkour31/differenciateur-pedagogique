import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function connexion(page) {
  await page.goto('/');
  await expect(page).toHaveURL(/\/acces\?/);
  await page.getByLabel('Code d’accès', { exact: true }).fill('code-de-test-local');
  await page.getByRole('button', { name: 'Accéder à l’application' }).click();
  await expect(page.getByRole('button', { name: 'Voir des fiches d’exemple' })).toBeVisible();
}

test('accès : refus des requêtes anonymes et des entrées invalides', async ({ request }) => {
  for (const route of ['generer', 'relire', 'ocr']) {
    expect((await request.post(`/api/${route}`, { data: {} })).status()).toBe(401);
  }
  expect((await request.post('/api/acces', { data: { code: 'incorrect' } })).status()).toBe(401);
  expect((await request.post('/api/acces', { data: { code: 'code-de-test-local' } })).status()).toBe(200);
  for (const route of ['generer', 'relire', 'ocr']) {
    expect((await request.post(`/api/${route}`, { data: {} })).status()).toBe(400);
    expect((await request.get(`/api/${route}`)).status()).toBe(405);
  }
  const demande = { source: 'Complète avec le bon accord.', parcours: { type: 'soutien', bloom: 3, nbItems: 5, etayage: 'fort' } };
  const sansCle = await request.post('/api/generer', { data: demande });
  expect(sansCle.status()).toBe(503);
  expect((await sansCle.json()).erreur).toContain('Aucune clé Albert');
});

test('exemples : édition, sauvegarde, réouverture, export/import et impression A5/A4', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await connexion(page);
  await page.getByRole('button', { name: 'Voir des fiches d’exemple' }).click();
  for (const nom of ['Soutien', 'Défi', 'Accessible']) {
    await page.getByRole('tab', { name: nom, exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: `Parcours ${nom}` })).toBeVisible();
  }
  await page.getByRole('tab', { name: 'Soutien', exact: true }).click();
  await page.getByLabel('Titre', { exact: true }).fill('Les accords — vérification');
  await expect(page.getByRole('tabpanel').getByRole('heading', { name: 'Les accords — vérification' })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('editeur.png'), fullPage: true });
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
  await expect(page.locator('.zone-impression--a5 .feuille')).toHaveCount(6);
  await expect.poll(() => page.evaluate(() => Boolean(window.__impression))).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.coque-app')).toBeHidden();
  await expect(page.locator('.zone-impression')).toBeVisible();
  const pdfA5 = await page.pdf({ path: test.info().outputPath('fiches-a5.pdf'), preferCSSPageSize: true });
  expect((pdfA5.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length).toBe(6);
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.getByRole('button', { name: 'Imprimer', exact: true }).click();
  await page.getByRole('radio', { name: '2 × A5 sur une feuille A4' }).check();
  await page.getByRole('dialog').getByRole('button', { name: 'Imprimer', exact: true }).click();
  await expect(page.locator('.zone-impression--a4x2 .planche-a4')).toHaveCount(5);
  await expect.poll(() => page.evaluate(() => window.__impression.includes('a4x2'))).toBe(true);
  await page.emulateMedia({ media: 'print' });
  const pdfA4 = await page.pdf({ path: test.info().outputPath('fiches-a4.pdf'), preferCSSPageSize: true });
  expect((pdfA4.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length).toBe(5);
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.getByRole('link', { name: 'Ma bibliothèque' }).click();
  await expect(page.getByRole('link', { name: 'Les accords — vérification' })).toBeVisible();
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

test('Albert simulé : clé personnelle, génération, relecture et OCR via les vraies routes', async ({ page }) => {
  await connexion(page);
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
  const generation = page.waitForResponse((r) => r.url().endsWith('/api/generer') && r.status() === 200);
  const relecture = page.waitForResponse((r) => r.url().endsWith('/api/relire') && r.status() === 200);
  await page.getByRole('button', { name: 'Générer les fiches', exact: true }).click();
  await generation;
  expect((await (await relecture).json()).sources.albert).toBe(true);
  await expect(page.getByRole('tab', { name: 'Soutien', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Défi', exact: true })).toBeVisible();
  const ocr = page.waitForResponse((r) => r.url().endsWith('/api/ocr') && r.status() === 200);
  await page.locator('input[type=file]').setInputFiles({ name: 'exercice.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH0sAAAAASUVORK5CYII=', 'base64') });
  await ocr;
  await expect(page.getByLabel('Collez l’exercice tel que vous le donnez à la classe')).toHaveValue('Complète : les chats …… dans le jardin.');
});
