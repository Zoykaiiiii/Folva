// Modèle Illustratif (labo) : faces des widgets Chill, vraies actions depuis la face, vue agrandie, absence hors labo.
// NODE_PATH=~/pw/node_modules node tests/illustratif.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const { goMode } = require('./menu.cjs');

const CHILL = ['respiration', 'ambiance', 'lecture', 'playlist', 'pause', 'inspiration'];

(async () => {
  const server = await start();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const db = server.bac('plein', 'illustratif');
    db.rows.ecran = { ...db.rows.ecran, look: { modele: 'illustratif' } };
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(server.url + '/dashboard.html?profil=plein&bac=illustratif&pages=1&labo=1');
    await page.waitForFunction(() => document.documentElement.dataset.modele === 'illustratif');
    await goMode(page, 'Chill');

    // Chaque widget Chill montre sa face au repos, et cache son contenu.
    for (const id of CHILL) {
      const w = page.locator(`[data-widget=${id}]`);
      await w.locator('.face:not(.t-face)').waitFor({ state: 'attached' });
      const [face, body] = await w.evaluate(el => [getComputedStyle(el.querySelector('.face:not(.t-face)')).display, getComputedStyle(el.querySelector('.body')).display]);
      if (await w.isVisible()) { assert.equal(face, 'flex', `${id} : face visible`); assert.equal(body, 'none', `${id} : contenu caché`); }
    }

    // Respiration : les cercles lancent et arrêtent la vraie séance.
    const breath = page.locator('[data-widget=respiration]');
    await breath.getByRole('button', { name: 'Commencer la respiration' }).click();
    await page.waitForFunction(() => /\d\d:\d\d/.test(document.querySelector('[data-widget=respiration] .meta').textContent));
    await breath.getByRole('button', { name: 'Arrêter la respiration' }).click();
    await breath.getByRole('button', { name: 'Commencer la respiration' }).waitFor();

    // Ambiance : une pastille allume son son, et l'enregistre.
    const vent = page.locator('[data-widget=ambiance] .face:not(.t-face)').getByRole('button', { name: 'Vent', exact: true });
    assert.equal(await vent.getAttribute('aria-pressed'), 'false');
    await vent.click();
    assert.equal(await vent.getAttribute('aria-pressed'), 'true');
    await page.waitForFunction(() => document.querySelector('[data-widget=ambiance] .f-son:nth-child(2)').classList.contains('joue'));
    await vent.click();
    assert.equal(await vent.getAttribute('aria-pressed'), 'false');

    // Lecture : la face reprend le livre et le pourcentage.
    const lecture = page.locator('[data-widget=lecture] .face:not(.t-face)');
    assert.match(await lecture.textContent(), /Monte-Cristo/);
    assert.match(await lecture.locator('.f-pct').textContent(), /27 %/);

    // Pause : une pastille ouvre la vue agrandie avec le décompte, Échap revient à la face.
    // Widgets dessinés en petits carrés (grille fine) : tout le mode Chill tient sur une page.
    assert.equal(await page.locator('.pg-dot').count(), 1, 'une seule page');
    const pause = page.locator('[data-widget=pause]');
    await pause.locator('.face:not(.t-face)').getByRole('button', { name: /Regarder au loin/ }).click();
    await page.waitForFunction(() => document.querySelector('[data-widget=pause]').classList.contains('zoomed'));
    assert.match(await pause.locator('.ring-time').textContent(), /00:(19|20)/);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.widget.zoomed'));

    // La pastille des pages dit toujours le nom de la page.
    assert.match(await page.locator('.pg-name').textContent(), /Page \d/);
    assert.deepEqual(errors, []);

    // Hors labo : pas de modèle Illustratif, l'écran revient au modèle Classique, aucune face n'est créée.
    await page.goto(server.url + '/dashboard.html?profil=plein&bac=illustratif&pages=1&labo=0');
    await page.locator('#board .widget').first().waitFor({ state: 'attached' });
    assert.notEqual(await page.evaluate(() => document.documentElement.dataset.modele), 'illustratif');
    assert.equal(await page.locator('.face:not(.t-face)').count(), 0);
    console.log('illustratif : OK');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
