// Page étudiante : arrive en Glass, change de style toute seule, s'arrête au premier choix, reste fixe en mouvement réduit ; le bouton retient le style affiché.
// Lancement : URL_LP=http://localhost:3210 NODE_PATH=~/pw/node_modules node tests/etudiant.check.cjs [dossier-captures]
const assert = require('node:assert');
const { chromium } = require('playwright');
const BASE = process.env.URL_LP || 'http://localhost:3210', SHOTS = process.argv[2];
(async () => {
  const browser = await chromium.launch();
  for (const [nom, chemin, options] of [['pc', 'fr/tableau-de-bord-etudiant', { viewport: { width: 1440, height: 900 } }], ['tel', 'en/student-dashboard', { viewport: { width: 390, height: 844 } }], ['fixe', 'fr/tableau-de-bord-etudiant', { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }]]) {
    const page = await browser.newPage(options), erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.goto(`${BASE}/${chemin}`, { waitUntil: 'load' });
    const style = () => page.evaluate(() => document.querySelector('input[name=et-style]:checked').value);
    assert.equal(await style(), 'glass');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/etudiant-${nom}.png` });
    if (nom === 'fixe') { await page.waitForTimeout(5000); assert.equal(await style(), 'glass'); }
    else {
      for (const suivant of ['minimal', 'glow']) await page.waitForFunction((s) => document.querySelector('input[name=et-style]:checked').value === s, suivant, { timeout: 15000 });
      await page.locator('.et-styles label', { hasText: 'Pixel' }).click(); await page.waitForTimeout(4500);
      assert.equal(await style(), 'pixel', 'le choix arrête le défilé');
      const visibles = await page.evaluate(() => [...document.querySelectorAll('.et-plateau picture')].filter((p) => getComputedStyle(p).opacity > 0).length);
      assert.equal(visibles, 1);
      await page.locator('.fz-act a[data-invite]').first().click(); await page.waitForURL('**/login.html*');
      assert.equal(await page.evaluate(() => localStorage.getItem('renzvi:tableau')), 'etudiant:pixel');
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} : la page déborde`);
    assert.deepEqual(erreurs, []); await page.close(); console.log(nom, 'ok');
  }
  await browser.close(); console.log('etudiant : ok');
})().catch((e) => { console.error(e); process.exit(1); });
