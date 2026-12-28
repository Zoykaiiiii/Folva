// Accent blanc au départ, réglable dans Classic, Minimal Dark et Pixel ; « Réinitialiser le tableau » relance le funnel sans rien perdre.
// NODE_PATH=~/pw/node_modules node tests/accent-reinit.check.cjs [dossier-captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const SHOTS = process.argv[2];

(async () => {
  const server = await start(), browser = await chromium.launch(), erreurs = [];
  const ouvrir = async (nom, ecran) => {
    const page = await browser.newPage({ locale: 'fr-FR', viewport: { width: 1440, height: 710 } }), b = server.bac('plein', nom);
    page.on('pageerror', e => erreurs.push(e.message));
    b.rows.ecran = { ...b.rows.ecran, ...ecran };
    await page.goto(`${server.url}/dashboard.html?profil=plein&bac=${nom}&pages=1`);
    await page.locator('[data-widget=taches] > .t-face svg').first().waitFor({ state: 'attached', timeout: 60000 });
    return { page, b };
  };
  const ev = page => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ev').trim());
  // La carte se redessine après le changement : on attend un trait ou une forme de cette couleur.
  const peinte = (page, rgb, quoi) => page.waitForFunction(rgb => [...document.querySelectorAll('[data-widget] > .t-face svg *')].some(n => { const s = getComputedStyle(n); return s.stroke === rgb || s.fill === rgb; }), rgb, { timeout: 15000 }).catch(() => assert.fail(quoi));
  const enRgb = c => `rgb(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(', ')})`;
  try {
    // Un ancien compte : « vert » était la valeur de départ, il passe à la couleur de départ (rouge en Classic). Un vert choisi depuis reste vert.
    const { page, b } = await ouvrir('accent', { accent: 'vert', look: { modele: 'glass', theme: 'light' } });
    assert.equal(await ev(page), '#d7261e');
    await peinte(page, enRgb('#d7261e'), 'le dessin prend la couleur de départ');
    await page.locator('#open-custom').click();
    const nuancier = page.locator('#swatches');
    for (const style of ['pixel', 'minimal', 'nuit']) {
      await page.locator(`#look-modele [data-value=${style}]`).click();
      assert.ok(await nuancier.isVisible(), `${style} : la couleur d’accent se choisit`);
    }
    await nuancier.getByRole('button', { name: 'Bleu', exact: true }).click();
    await peinte(page, enRgb(await ev(page)), 'la carte suit tout de suite');
    assert.notEqual(await ev(page), '#d7261e');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/accent-panneau.png` });
    await nuancier.getByRole('button', { name: 'Vert', exact: true }).click();
    for (let i = 0; i < 50 && b.rows.ecran.accent !== 'vert'; i++) await page.waitForTimeout(200);
    await page.reload();
    await page.locator('[data-widget=taches] > .t-face svg').first().waitFor({ state: 'attached', timeout: 60000 });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.accent), 'vert', 'un vert choisi reste vert');
    await page.close();

    // Réinitialiser : annuler ne fait rien ; sinon le funnel repart, et rien n'est enregistré avant sa fin.
    const { page: p, b: c } = await ouvrir('reinit', { look: { modele: 'glass', theme: 'dark' }, accentV: 2, accent: 'bleu' });
    const taches = JSON.stringify(c.rows.taches), demander = async () => { await p.locator('#open-custom').click(); await p.locator('#layout-reset').click(); };
    await demander();
    await p.locator('#page-dialog').getByRole('button', { name: 'Annuler' }).click();
    assert.equal(await p.locator('.funnel-ouvert').count(), 0);
    await p.locator('#layout-reset').click();
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/reinit-question.png` });
    await p.locator('#page-dialog').getByRole('button', { name: 'Réinitialiser' }).click();
    await p.locator('body.funnel-ouvert').waitFor({ timeout: 60000 });
    const avant = [...c.rows.ecran.widgets];
    if (SHOTS) { await p.waitForTimeout(1500); await p.screenshot({ path: `${SHOTS}/reinit-funnel.png` }); }
    // Recharger au milieu rend l'ancien tableau.
    await p.reload();
    await p.locator('[data-widget=taches] > .t-face svg').first().waitFor({ state: 'attached', timeout: 60000 });
    assert.deepEqual(c.rows.ecran.widgets, avant, 'rien n’a changé avant la fin');
    // Jusqu'au bout, avec « Passer ».
    await demander();
    await p.locator('#page-dialog').getByRole('button', { name: 'Réinitialiser' }).click();
    await p.locator('body.funnel-ouvert').waitFor({ timeout: 60000 });
    await p.getByRole('button', { name: /^Passer/ }).first().click();
    await p.locator('[data-widget=taches] > .t-face svg').first().waitFor({ state: 'attached', timeout: 60000 });
    for (let i = 0; i < 50 && c.rows.ecran.accent !== 'blanc'; i++) await p.waitForTimeout(200);
    assert.equal(c.rows.ecran.accent, 'blanc');
    assert.equal(c.rows.ecran.done, true);
    assert.equal(JSON.stringify(c.rows.taches), taches, 'les tâches sont gardées');
    if (SHOTS) { await p.waitForTimeout(2500); await p.screenshot({ path: `${SHOTS}/reinit-fin.png` }); }
    assert.deepEqual(erreurs, []);
    console.log('ok - accent blanc et réglable, réinitialisation par le funnel');
  } finally { await browser.close(); await server.close(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
