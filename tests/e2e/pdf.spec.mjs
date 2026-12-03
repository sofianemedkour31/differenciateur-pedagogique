import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const fichier = fileURLToPath(new URL('../fixtures/exercices-deux-pages.pdf', import.meta.url));
const protege = fileURLToPath(new URL('../fixtures/document-protege.pdf', import.meta.url));

async function preparer(page) {
  await page.goto('/');
  await page.getByLabel('Code d’accès', { exact: true }).fill('code-de-test-local');
  await page.getByRole('button', { name: 'Accéder à l’application' }).click();
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByLabel('Ma clé Albert (facultatif)').fill('cle-personnelle-de-test');
  await page.getByRole('button', { name: 'Enregistrer les réglages' }).click();
}

async function ouvrir(page, chemin = fichier) {
  await page.getByLabel('Choisir un PDF', { exact: true }).setInputFiles(chemin);
  const dialogue = page.getByRole('dialog', { name: 'Importer un exercice depuis un PDF' });
  await expect(dialogue).toBeVisible();
  return dialogue;
}

async function pageDeux(page) {
  const dialogue = await ouvrir(page);
  await expect(dialogue.getByRole('button', { name: 'Cadrer l’exercice' })).toBeEnabled();
  await dialogue.getByLabel('Page du PDF', { exact: true }).selectOption('2');
  await expect(dialogue.getByRole('img', { name: 'Aperçu de la page 2 du PDF' })).toBeVisible();
  await dialogue.getByRole('button', { name: 'Cadrer l’exercice' }).click();
  return dialogue;
}

async function tracer(page, dialogue) {
  const surface = dialogue.getByRole('group', { name: 'Page 2 : zone de cadrage', exact: true });
  await surface.scrollIntoViewIfNeeded();
  const r = await surface.boundingBox();
  // Tracé en sens inverse, autour du seul exercice central de la deuxième page.
  await page.mouse.move(r.x + r.width * 0.85, r.y + r.height * 0.68);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * 0.1, r.y + r.height * 0.3, { steps: 8 });
  await page.mouse.up();
  await expect(dialogue.getByRole('img', { name: /Aperçu de l’exercice cadré/ })).toBeVisible();
  return surface;
}

test('PDF : choix de la deuxième page, cadrage ajustable et envoi de la seule zone à l’OCR', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await preparer(page);
  const appels = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/ocr')) appels.push(r); });
  const dialogue = await pageDeux(page);
  await expect(dialogue.getByRole('button', { name: 'Lire l’exercice cadré' })).toBeDisabled();
  const surface = await tracer(page, dialogue);
  await surface.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Shift+ArrowRight');
  const coin = await dialogue.locator('[data-coin="bd"]').boundingBox();
  await page.mouse.move(coin.x + coin.width / 2, coin.y + coin.height / 2);
  await page.mouse.down();
  await page.mouse.move(coin.x + coin.width / 2 + 5, coin.y + coin.height / 2 - 5, { steps: 4 });
  await page.mouse.up();
  await page.screenshot({ path: test.info().outputPath('pdf-cadrage.png'), fullPage: true });
  expect(appels).toHaveLength(0);
  const requete = page.waitForRequest((r) => r.url().endsWith('/api/ocr'));
  await dialogue.getByRole('button', { name: 'Lire l’exercice cadré' }).click();
  const payload = (await requete).postDataJSON();
  expect(Object.keys(payload)).toEqual(['image']);
  expect(payload.image).toMatch(/^data:image\/jpeg;base64,/);
  const pixels = await page.evaluate(async (data) => {
    const img = new Image(); img.src = data; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
    const p = ctx.getImageData(0, 0, c.width, c.height).data;
    let rouge = 0, bleu = 0;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i] > 180 && p[i + 1] < 110 && p[i + 2] < 110) rouge++;
      if (p[i + 2] > 180 && p[i] < 110 && p[i + 1] < 110) bleu++;
    }
    return { rouge, bleu, largeur: c.width, hauteur: c.height };
  }, payload.image);
  expect(pixels.rouge).toBe(0);
  expect(pixels.bleu).toBe(0);
  expect(pixels.largeur).toBeLessThanOrEqual(1800);
  expect(pixels.hauteur).toBeLessThanOrEqual(1800);
  await expect(dialogue).toHaveCount(0);
  await expect(page.getByLabel('Collez l’exercice tel que vous le donnez à la classe')).toHaveValue('Complète : les chats …… dans le jardin.');
  expect(erreurs).toEqual([]);
});

test('PDF : erreur OCR récupérable et annulation sans modifier l’exercice', async ({ page }) => {
  await preparer(page);
  const source = page.getByLabel('Collez l’exercice tel que vous le donnez à la classe');
  const avant = await source.inputValue();
  const dialogue = await pageDeux(page);
  await tracer(page, dialogue);
  await page.route('**/api/ocr', (route) => route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ erreur: 'OCR momentanément indisponible.' }) }), { times: 1 });
  await dialogue.getByRole('button', { name: 'Lire l’exercice cadré' }).click();
  await expect(dialogue.getByRole('alert')).toContainText('OCR momentanément indisponible.');
  await expect(source).toHaveValue(avant);
  // L’import peut être annulé même pendant une requête en cours.
  let enAttente;
  await page.route('**/api/ocr', (route) => { enAttente = route; });
  const depart = page.waitForRequest((r) => r.url().endsWith('/api/ocr'));
  await dialogue.getByRole('button', { name: 'Lire l’exercice cadré' }).click();
  await depart;
  await dialogue.getByRole('button', { name: 'Annuler', exact: true }).click();
  await expect(dialogue).toHaveCount(0);
  await enAttente.abort().catch(() => {});
  await expect(source).toHaveValue(avant);
  await page.unroute('**/api/ocr');
  const reprise = await pageDeux(page);
  await tracer(page, reprise);
  await reprise.getByRole('button', { name: 'Lire l’exercice cadré' }).click();
  await expect(reprise).toHaveCount(0);
});

test.describe('PDF sur mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('cadrage tactile, changement de page, clavier et fichiers invalides', async ({ page, context }) => {
    await preparer(page);
    const source = page.getByLabel('Collez l’exercice tel que vous le donnez à la classe');
    const avant = await source.inputValue();
    const dialogue = await pageDeux(page);
    const surface = dialogue.getByRole('group', { name: 'Page 2 : zone de cadrage', exact: true });
    await surface.scrollIntoViewIfNeeded();
    const r = await surface.boundingBox();
    const cdp = await context.newCDPSession(page);
    const debut = { x: r.x + r.width * 0.1, y: r.y + r.height * 0.3 };
    const fin = { x: r.x + r.width * 0.85, y: r.y + r.height * 0.68 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [debut] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [fin] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(dialogue.getByRole('img', { name: /Aperçu de l’exercice cadré/ })).toBeVisible();
    await expect(dialogue.getByRole('button', { name: 'Lire l’exercice cadré' })).toBeInViewport();
    await expect(dialogue.getByRole('button', { name: 'Annuler', exact: true })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath('pdf-mobile.png'), fullPage: true });
    await dialogue.getByRole('button', { name: 'Changer de page' }).click();
    await dialogue.getByLabel('Page du PDF').selectOption('1');
    await expect(dialogue.getByRole('img', { name: 'Aperçu de la page 1 du PDF' })).toBeVisible();
    await dialogue.getByRole('button', { name: 'Cadrer l’exercice' }).click();
    await expect(dialogue.getByRole('button', { name: 'Lire l’exercice cadré' })).toBeDisabled();
    const clavier = dialogue.getByRole('group', { name: 'Page 1 : zone de cadrage', exact: true });
    await clavier.focus();
    await page.keyboard.press('ArrowRight');
    await expect(dialogue.getByRole('button', { name: 'Lire l’exercice cadré' })).toBeEnabled();
    await page.keyboard.press('Escape');
    await expect(source).toHaveValue(avant);
    const invalide = await ouvrir(page, { name: 'invalide.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pas un document PDF') });
    await expect(invalide.getByRole('alert')).toContainText('Impossible de lire ce PDF');
    await invalide.getByRole('button', { name: 'Annuler', exact: true }).click();
    const verrouille = await ouvrir(page, protege);
    await expect(verrouille.getByRole('alert')).toContainText('mot de passe');
    await verrouille.getByRole('button', { name: 'Annuler', exact: true }).click();
    await expect(source).toHaveValue(avant);
  });
});
