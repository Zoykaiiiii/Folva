// Entrée (24 déc.) : la vague de pixels dans une palette au hasard, puis le tableau s'ouvre en pixels ; fondu pour le funnel ; rien en mouvement réduit.
// NODE_PATH=~/pw/node_modules [ARTIFACTS=/tmp/entrance] node tests/entrance.check.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { start } = require('./brut.cjs');

(async () => {
  // Un serveur d'essai par étape : le minuteur lancé dans l'une ne doit pas se retrouver dans la suivante.
  let server = await start();
  const neuf = async () => { await server.close(); server = await start(); };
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
      await neuf();
      const mobile = width < 728;
      const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(suivre, selector);
      await page.goto(url('simple'), { waitUntil: 'commit' });
      await page.locator(`${selector}[data-playing] canvas`).first().waitFor({ state: 'attached' });
      await page.waitForTimeout(500);
      const lire = () => page.evaluate(s => {
        const l = document.querySelector(s), c = l?.querySelector('canvas');
        if (!c) return null;
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, r = c.getBoundingClientRect();
        return { couleurs: new Set(Array.from({ length: d.length / 4 }, (_, i) => d.slice(i * 4, i * 4 + 3).join())).size, somme: d.reduce((a, v) => a + v, 0),
          couvre: r.width >= innerWidth && r.height >= innerHeight, nom: getComputedStyle(l.querySelector('.brand-lockup')).color, palette: localStorage.getItem('flowzvi:vague') };
      }, selector);
      const un = await lire();
      assert.ok(un.couvre && un.couleurs > 8, `la vague couvre l’écran (${JSON.stringify(un)})`);
      assert.equal(un.nom, 'rgb(255, 255, 255)');
      if (artifacts) await page.screenshot({ path: `${artifacts}/entree-${width}.png` });
      // Le fil séparé dessine par-dessus la première toile : on compare deux photos de l'écran.
      const photo = () => page.screenshot({ clip: { x: 0, y: 0, width: 200, height: 200 } });
      if (await page.locator(selector).count()) { const a = await photo(); await page.waitForTimeout(150); assert.ok(!a.equals(await photo()), 'la vague bouge'); }
      await page.waitForFunction(() => window.introOut, null, { timeout: 15000 });
      const duree = await page.evaluate(() => window.introOut - window.introIn);
      assert.ok(duree >= 1300 && duree <= 6000, `durée ${duree} ms`);
      await page.locator('[data-widget=minuteur] .primary').filter({ hasText: 'Démarrer' }).click();
      await page.getByRole('button', { name: 'Pause', exact: true }).waitFor();
      assert.deepEqual(errors, []);
      console.log(`${width} px : ${Math.round(duree)} ms`);
      await context.close();
    }

    const couleurs = await browser.newPage();
    // Jamais deux fois la même palette de suite.
    let derniere = null;
    for (let i = 0; i < 6; i++) {
      await couleurs.goto(url('simple'), { waitUntil: 'commit' });
      await couleurs.locator(`${selector}[data-playing] canvas`).first().waitFor({ state: 'attached' });
      const p = await couleurs.evaluate(() => localStorage.getItem('flowzvi:vague'));
      assert.ok(p !== derniere && +p >= 0 && +p < 6, `palette ${derniere} puis ${p}`);
      derniere = p;
    }
    // Ensuite, les couleurs du fond d'écran : un fond bleu et jaune donne du bleu et un accent jaune, un fond gris reste gris.
    const teintes = await couleurs.evaluate(() => {
      const image = (...c) => Uint8ClampedArray.from({ length: 4000 }, (_, i) => [...c[Math.floor(i / 4) % c.length], 255][i % 4]), v = window.folvaVague;
      return [v.couleurs(image([20, 60, 160], [30, 90, 200], [240, 180, 40])), v.couleurs(image([250, 250, 250], [90, 90, 92])), v.couleurs(image([170, 196, 184], [165, 192, 180], [172, 198, 186], [226, 92, 48]))];
    });
    const [bleu, gris, pale] = teintes;
    assert.ok(pale[3][1] > pale[3][0] + 20, `un fond vert pâle taché d'orange reste vert ${JSON.stringify(pale)}`);
    assert.ok(bleu.length === 7 && bleu[3][2] > bleu[3][0] + 60 && bleu[6][0] > bleu[6][2] + 60, JSON.stringify(bleu));
    assert.ok(gris.every(c => Math.max(...c) - Math.min(...c) < 12), JSON.stringify(gris));
    // Pixels et fondu alternent ; le choix fait dans Personnaliser (gardé dans renzvi:look) gagne ; la connexion suit la même règle.
    const style = async () => { await couleurs.goto(url('simple'), { waitUntil: 'commit' }); return couleurs.locator(`${selector}[data-playing]`).getAttribute('data-playing'); };
    const vus = [await style(), await style(), await style()];
    assert.ok(vus[0] !== vus[1] && vus[0] === vus[2], `alternance ${vus}`);
    await couleurs.locator(selector).waitFor({ state: 'detached', timeout: 15000 });
    await couleurs.locator('#open-custom').evaluate(b => b.click());
    await couleurs.locator('#look-entree [data-value=fondu]').click();
    assert.equal(await couleurs.locator('#look-entree [aria-pressed=true] .theme-name').textContent(), 'Fondu');
    assert.equal(await couleurs.locator('#look-entree canvas').count(), 6, 'vignettes : quatre vagues, dont deux avec leur teinte');
    await couleurs.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.deepEqual([await style(), await style()], ['fondu', 'fondu']);
    if (artifacts) { await couleurs.waitForTimeout(600); await couleurs.screenshot({ path: `${artifacts}/entree-fondu.png` }); }
    await couleurs.locator(selector).waitFor({ state: 'detached', timeout: 15000 });
    await couleurs.goto(`${server.url}/login.html`);
    assert.equal(await couleurs.locator('.art canvas').count(), 2, 'connexion : le fond et le nom');
    await couleurs.close();

    // Nouveau compte : l'entrée s'efface en fondu, le funnel est là.
    const funnel = await browser.newPage();
    await funnel.addInitScript(suivre, selector);
    await funnel.goto(url('nouveau', 'entree'), { waitUntil: 'commit' });
    await funnel.waitForFunction(() => window.introOut, null, { timeout: 15000 });
    await funnel.locator('.funnel h1').waitFor();
    await funnel.close();

    await neuf();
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
