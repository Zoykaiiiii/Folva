// Entrée version A (21 déc.) : pixels qui forment le logo, puis le tableau s'ouvre en pixels ; fondu pour le funnel ; rien en mouvement réduit.
// NODE_PATH=~/pw/node_modules [ARTIFACTS=/tmp/entrance] node tests/entrance.check.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

(async () => {
  const server = await start();
  const browser = await chromium.launch();
  const artifacts = process.env.ARTIFACTS;
  if (artifacts) fs.mkdirSync(artifacts, { recursive: true });
  const url = (profile, bac = '') => `${server.url}/dashboard.html?profil=${profile}&bac=${bac}&pages=1`;
  const selector = '#dashboard-entrance';
  const suivre = s => {
    new MutationObserver(() => {
      if (document.querySelector(s)) window.introIn ??= performance.now();
      else if (window.introIn) window.introOut ??= performance.now();
    }).observe(document, { childList: true, subtree: true });
  };
  try {
    for (const width of [390, 1440]) {
      const mobile = width < 728;
      const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(suivre, selector);
      await page.goto(url('simple'), { waitUntil: 'commit' });
      await page.locator(`${selector}[data-playing] canvas`).waitFor({ state: 'attached' });
      const debut = await page.evaluate(s => {
        const l = document.querySelector(s);
        return { blanc: getComputedStyle(l).backgroundColor, mot: +getComputedStyle(l.querySelector('span')).opacity };
      }, selector);
      assert.equal(debut.blanc, 'rgb(255, 255, 255)');
      assert.ok(debut.mot < .5, `le mot arrive après les pixels (${debut.mot})`);
      // Le logo est dessiné en pixels : le canvas a des pixels noirs à l'endroit du logo.
      await page.waitForTimeout(1250);
      const logo = await page.evaluate(s => {
        const l = document.querySelector(s);
        if (!l) return null;
        const c = l.querySelector('canvas'), r = l.querySelector('svg').getBoundingClientRect(), k = devicePixelRatio;
        const d = c.getContext('2d').getImageData(r.left * k, r.top * k, r.width * k, r.height * k).data;
        let noirs = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 200 && d[i - 1] < 60) noirs++;
        return { noirs, mot: +getComputedStyle(l.querySelector('span')).opacity };
      }, selector);
      if (logo) assert.ok(logo.noirs > 100, `logo en pixels (${logo.noirs})`);
      if (artifacts && logo) await page.screenshot({ path: `${artifacts}/entree-logo-${width}.png` });
      await page.waitForFunction(() => window.introOut, null, { timeout: 15000 });
      const duree = await page.evaluate(() => window.introOut - window.introIn);
      assert.ok(duree >= 1300 && duree <= 6000, `durée ${duree} ms`);
      await page.locator('[data-widget=minuteur] .primary').filter({ hasText: 'Démarrer' }).click();
      await page.getByRole('button', { name: 'Pause', exact: true }).waitFor();
      assert.deepEqual(errors, []);
      console.log(`${width} px : ${Math.round(duree)} ms`);
      await context.close();
    }

    // Nouveau compte : l'entrée s'efface en fondu, le funnel est là.
    const funnel = await browser.newPage();
    await funnel.addInitScript(suivre, selector);
    await funnel.goto(url('nouveau', 'entree'), { waitUntil: 'commit' });
    await funnel.waitForFunction(() => window.introOut, null, { timeout: 15000 });
    await funnel.locator('.funnel h1').waitFor();
    await funnel.close();

    const reduced = await browser.newPage({ reducedMotion: 'reduce' });
    await reduced.goto(url('simple'));
    assert.equal(await reduced.locator(selector).count(), 0);
    await reduced.locator('[data-widget=minuteur] .primary').filter({ hasText: 'Démarrer' }).click();
    await reduced.close();
    console.log('Entrée en pixels, ouverture du tableau, funnel et mouvement réduit OK');
  } finally {
    await browser.close();
    await server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
