// Vidéo du haut de l'accueil : lecture auto en boucle, bouton Pause, pause hors écran, version légère au téléphone, image fixe sans mouvement ou sans JavaScript.
// Lancement (landing sur :3210) : NODE_PATH=~/pw/node_modules node tests/landing-video.check.cjs [dossier-captures]
const assert = require('node:assert');
const { chromium } = require('playwright');
const BASE = process.env.URL_LP || 'http://localhost:3210', SHOTS = process.argv[2];
(async () => {
  const browser = await chromium.launch({ channel: process.env.CANAL || 'chrome' }); // le Chromium de Playwright ne lit pas le H.264
  const ouvrir = async (options, lang = 'fr') => { const page = await browser.newPage(options), erreurs = []; page.setDefaultTimeout(12000); page.on('pageerror', e => erreurs.push(e.message)); await page.goto(`${BASE}/${lang}`, { waitUntil: 'load' }); return { page, erreurs }; };
  const t = page => page.evaluate(() => { const v = document.querySelector('.hv video'); return { t: v.currentTime, pause: v.paused, src: v.currentSrc.split('/').pop() }; });
  for (const [nom, viewport, lang, fichier] of [['pc', { width: 1440, height: 1200 }, 'fr', 'hero-dynamique.mp4'], ['tel', { width: 390, height: 844 }, 'en', 'hero-dynamique-en-mobile.mp4']]) {
    const { page, erreurs } = await ouvrir({ viewport }, lang), bouton = page.locator('.hv-bouton');
    await page.locator('.hv').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.hv video').currentTime > .3, null, { timeout: 20000 });
    assert.equal((await t(page)).src, fichier);
    await page.locator('.hv-bouton', { hasText: 'Pause' }).waitFor();
    await bouton.click();
    assert.ok((await t(page)).pause); await page.locator('.hv-bouton', { hasText: lang === 'fr' ? 'Lecture' : 'Play' }).waitFor(); // le texte suit l'évènement pause, un instant après
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(400);
    await page.locator('.hv').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    assert.ok((await t(page)).pause, 'la pause voulue tient après un défilement');
    await bouton.click(); await page.waitForFunction(() => !document.querySelector('.hv video').paused);
    if (SHOTS) for (const s of [5, 17, 31]) { // l'image demandée, une fois décodée
      await page.evaluate(s => new Promise(ok => { const v = document.querySelector('.hv video'); v.onseeked = ok; v.currentTime = s; }), s);
      await page.waitForTimeout(150); await page.screenshot({ path: `${SHOTS}/${nom}-${s}.png` });
    }
    await page.evaluate(() => { const v = document.querySelector('.hv video'); v.currentTime = v.duration - .3; });
    await page.waitForFunction(() => { const v = document.querySelector('.hv video'); return v.currentTime < 5 && !v.paused; }, null, { timeout: 10000 });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => document.querySelector('.hv video').paused);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} : débordement`);
    assert.deepEqual(erreurs, []); await page.close(); console.log(nom, 'ok');
  }
  for (const [nom, options] of [['réduit', { reducedMotion: 'reduce' }], ['sans-js', { javaScriptEnabled: false }]]) {
    const { page } = await ouvrir({ viewport: { width: 1440, height: 1200 }, ...options });
    await page.locator('.hv img').scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
    assert.equal(await page.locator('.hv img').evaluate(i => getComputedStyle(i).visibility), 'visible', nom);
    assert.ok(await page.locator('.hv img').evaluate(i => i.naturalWidth > 0), `${nom} : image absente`);
    await page.locator('.hv video').waitFor({ state: 'hidden' }); // cachée une fois la page active
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${nom}.png` });
    await page.close(); console.log(nom, 'ok');
  }
  await browser.close(); console.log('landing-video : ok');
})().catch(e => { console.error(e); process.exit(1); });
