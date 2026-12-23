// Accueil : les deux bandes de pixels bougent à l'écran, s'arrêtent hors écran, restent fixes en mouvement réduit ;
// et Zvi saute sur le titre sans jamais revenir une image à son ancienne place (défaut corrigé le 23 déc. 2026).
// Lancement (landing sur :3210) : NODE_PATH=~/pw/node_modules node tests/landing-pixels.check.cjs [dossier-captures]
const assert = require('node:assert');
const { chromium } = require('playwright');
const URL = process.env.URL_LP || 'http://localhost:3210/fr', SHOTS = process.argv[2];
const attendre = ms => new Promise(r => setTimeout(r, ms));
const image = (page, sel) => page.locator(sel).evaluate(c => c.toDataURL());
const aller = (page, sel) => page.locator(sel).evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
const BANDES = ['.px-bande-noir', '.px-bande-retour'];

async function zvi(page, nom, H) {
  const { haut, h } = await page.evaluate(() => { const e = document.querySelector('.zs-intro'); return { haut: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight }; });
  await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), haut);
  await page.waitForSelector('.zs-zvi', { state: 'attached' });
  await page.evaluate(() => {
    window.suivi = [];
    const f = () => { const r = document.querySelector('.zs-zvi').getBoundingClientRect(), s = document.querySelector('.zs-scene').getBoundingClientRect(); suivi.push([r.left - s.left, r.top - s.top]); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  // Descente puis remontée, au rythme d'une molette.
  for (const sens of [1, -1]) {
    for (let y = 0; y < h - H; y += 100) { await page.evaluate(d => scrollBy({ top: d, behavior: 'instant' }), sens * 100); await attendre(70); }
    await attendre(1900);
    assert.equal(await page.locator('.zs-zvi').getAttribute('data-etape'), sens > 0 ? '4' : '0', `${nom} : Zvi n'est pas arrivé`);
    if (sens > 0) {
      assert.equal(await page.locator('.zs-legende').evaluate(e => getComputedStyle(e).opacity), '1', `${nom} : « Bonjour » absent`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${nom}-zvi.png` });
    }
  }
  const retours = await page.evaluate(() => suivi.filter((c, i) => {
    if (i < 2) return false;
    const [a, b] = [suivi[i - 2], suivi[i - 1]], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    return d(a, b) > 30 && d(b, c) > 30 && d(a, c) < d(a, b) / 2;
  }).length);
  assert.equal(retours, 0, `${nom} : Zvi clignote ${retours} fois`);
}

(async () => {
  const browser = await chromium.launch();
  await Promise.all([['pc', { width: 1440, height: 900 }], ['tel', { width: 390, height: 844 }]].map(async ([nom, viewport]) => {
    const page = await (await browser.newContext({ viewport })).newPage(), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await attendre(1500);
    for (const b of BANDES) {
      await aller(page, b); await attendre(500);
      const a = await image(page, b); await attendre(500);
      assert.notEqual(a, await image(page, b), `${nom} ${b} : figée`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${nom}${b}.png` });
    }
    await page.evaluate(() => scrollTo(0, 0)); await attendre(500);
    const a = await image(page, BANDES[0]); await attendre(500);
    assert.equal(a, await image(page, BANDES[0]), `${nom} : dessine hors écran`);
    await zvi(page, nom, viewport.height);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} : débordement`);
    assert.deepEqual(erreurs, []);
  }));
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'domcontentloaded' }); await attendre(1000);
  await aller(page, BANDES[0]); await attendre(300);
  const a = await image(page, BANDES[0]); await attendre(500);
  assert.equal(a, await image(page, BANDES[0]), 'mouvement réduit : la bande bouge');
  assert.ok(await page.locator(BANDES[0]).evaluate(c => c.getContext('2d').getImageData(5, c.height - 5, 1, 1).data[3] === 255), 'mouvement réduit : bande vide');
  await browser.close();
  console.log('landing-pixels : ok');
})().catch(e => { console.error(e); process.exit(1); });
