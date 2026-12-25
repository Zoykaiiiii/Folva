// Anglais par défaut sur tout le site, français en deuxième choix (Damien, 26 déc. 2026).
// NODE_PATH=~/pw/node_modules node tests/langue-defaut.check.cjs, landing lancée sur 3210 (ou LANDING=adresse).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const SITE = process.env.LANDING || 'http://localhost:3210', PHOTOS = process.env.PHOTOS;

(async () => {
  const nav = await chromium.launch();
  const lang = page => page.evaluate(() => document.documentElement.lang);
  const ouvrir = async (options = {}) => {
    const ctx = await nav.newContext({ locale: 'fr-FR', viewport: { width: 1280, height: 900 }, ...options }), page = await ctx.newPage();
    let chargements = 0;
    page.on('request', r => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) chargements++; });
    return { ctx, page, compte: () => chargements, aller: chemin => page.goto(SITE + chemin, { waitUntil: 'load' }) };
  };
  try {
    await Promise.all([
      (async () => { // Navigateur français, première visite : tout en anglais.
        const { ctx, page, aller, compte } = await ouvrir();
        for (const [i, chemin] of ['/', '/tarifs', '/bientot', '/login.html'].entries()) {
          await aller(chemin);
          assert.equal(await lang(page), 'en', `${chemin} en anglais`);
          assert.equal(compte(), i + 1, `${chemin} : un seul chargement`);
        }
        await ctx.close();
      })(),
      ...[1280, 375].map(async width => { // Le choix « Français » en bas de page reste partout.
        const { ctx, page, aller } = await ouvrir({ locale: 'en-US', viewport: { width, height: 850 } });
        await aller('/tarifs');
        const choix = page.locator('.pied-langues a');
        assert.deepEqual(await choix.allTextContents(), ['English', 'Français']);
        assert.equal(await page.locator('.pied-langues [aria-current]').textContent(), 'English');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse');
        await choix.first().scrollIntoViewIfNeeded();
        if (PHOTOS) await page.screenshot({ path: `${PHOTOS}/langue-${width}.png` });
        await page.getByRole('link', { name: 'Français' }).click();
        await page.waitForURL('**/fr/tarifs');
        assert.equal(await lang(page), 'fr');
        for (const chemin of ['/', '/tarifs', '/login.html']) { await aller(chemin); assert.equal(await lang(page), 'fr', `${chemin} garde le français`); }
        await aller('/en');
        await aller('/');
        assert.equal(await lang(page), 'en', 'retour à l’anglais');
        await ctx.close();
      }),
      (async () => { // Français choisi dans le tableau, sans cookie : une seule recharge, puis plus rien.
        const { ctx, page, aller, compte } = await ouvrir();
        await aller('/robots.txt');
        await page.evaluate(() => localStorage.setItem('renzvi:language', 'fr'));
        await aller('/');
        await page.waitForFunction(() => document.documentElement.lang === 'fr');
        await page.waitForTimeout(800);
        assert.equal(compte(), 3);
        await ctx.close();
      })(),
      (async () => { // Une autre langue choisie n'est pas effacée.
        const { ctx, page, aller } = await ouvrir();
        await aller('/robots.txt');
        await page.evaluate(() => localStorage.setItem('renzvi:language', 'de'));
        await aller('/en/tarifs');
        assert.equal(await page.evaluate(() => localStorage.getItem('renzvi:language')), 'de');
        await ctx.close();
      })(),
    ]);
    console.log('langue-defaut : anglais par défaut, français au choix OK');
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
