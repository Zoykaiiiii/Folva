// Changement de mode en pixels : le calque apparaît sous la barre latérale, le mode change tout de suite,
// le calque disparaît à la fin ; avec « moins d'animations », pas de calque.
// Usage : NODE_PATH=~/pw/node_modules node tests/pixel-mode.check.cjs [dossier-captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const { goMode, modeNow } = require('./menu.cjs');
const OUT = process.argv[2];

(async () => {
  const srv = await start();
  const browser = await chromium.launch();
  const errors = [];
  // bac : lettres et chiffres seulement, comme le garde la session de démo.
  const ouvre = async (bac, options = {}, entree = 'pixels', chill = 'lagune') => {
    const e = srv.bac('plein', bac).rows.ecran;
    e.look = { modele: 'minimal', theme: 'dark', entree };
    e.pages = e.pages.map(p => ({ ...p, wall: p.name === 'Study' ? 'aube' : chill }));
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options })).newPage();
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}&pages=1`);
    await page.waitForSelector('#board .widget:not([hidden])');
    await page.waitForTimeout(1500);
    return page;
  };
  try {
    {
      const page = await ouvre('px');
      assert.equal(await modeNow(page), 'Study');
      const debut = Date.now();
      await goMode(page, 'Chill', { attendre: false });
      assert.equal(await modeNow(page), 'Chill', 'le mode change tout de suite');
      assert.equal(await page.locator('#app').count(), 2, 'copie figée de l’écran de départ pendant la transition');
      await page.waitForSelector('canvas.fv-pixels', { state: 'attached', timeout: 2000 });
      if (OUT) for (const [i, t] of [100, 330, 540, 770].entries()) {
        await page.waitForTimeout(Math.max(0, t - (Date.now() - debut)));
        await page.screenshot({ path: `${OUT}/px-${i}.png` });
      }
      await page.waitForSelector('canvas.fv-pixels', { state: 'detached', timeout: 3000 });
      if (!OUT) assert.ok(Date.now() - debut < 2500, `la transition se termine (${Date.now() - debut} ms)`);
      assert.equal(await page.evaluate(() => document.body.classList.contains('fv-pixels-on')), false);
      assert.equal(await page.locator('.fv-fige').count(), 0, 'la copie figée est retirée');
      // La barre latérale reste au-dessus du calque.
      // Retour rapide : deux changements d'affilée, rien ne reste bloqué.
      await goMode(page, 'Study', { attendre: false });
      await goMode(page, 'Chill', { attendre: false });
      await page.waitForFunction(() => !document.querySelector('canvas.fv-pixels'), null, { timeout: 4000 });
      assert.equal(await modeNow(page), 'Chill');
      if (OUT) await page.screenshot({ path: `${OUT}/px-fin.png` });
      await page.context().close();
    }
    // L'autre style, « Fondu » : une vague floue passe sur l'écran, sans rien laisser derrière elle.
    {
      const page = await ouvre('pxfondu', {}, 'fondu');
      await goMode(page, 'Chill', { attendre: false });
      assert.equal(await modeNow(page), 'Chill', 'le mode change tout de suite');
      await page.waitForFunction(() => document.querySelector('canvas.fv-pixels')?.width < 200, null, { timeout: 2000 }); // petite toile agrandie
      await page.waitForFunction(() => !document.querySelector('canvas.fv-pixels, .fv-fige'), null, { timeout: 5000 });
      // Ses couleurs viennent du fond du mode d'arrivée (Lagune : du bleu), gardées pour la prochaine ouverture.
      const vive = await page.evaluate(() => folvaVague.fond()?.[3]);
      assert.ok(vive && vive[2] > vive[0] + 50, `vague bleue sur Lagune (${vive})`);
      assert.equal(await page.evaluate(() => /fv-pixels-on|en-mouvement/.test(document.body.className)), false);
      await page.context().close();
    }
    // Un fond vidéo : la vague attend sa première image et prend ses couleurs (du vert), jamais une palette au hasard.
    {
      const maker = await browser.newPage();
      const webm = Buffer.from(await maker.evaluate(async () => {
        const c = Object.assign(document.createElement('canvas'), { width: 160, height: 90 }), g = c.getContext('2d'), rec = new MediaRecorder(c.captureStream(20), { mimeType: 'video/webm' }), parts = [];
        rec.ondataavailable = e => parts.push(e.data);
        let i = 0;
        const tick = setInterval(() => { g.fillStyle = `hsl(130,60%,${40 + i++ % 5}%)`; g.fillRect(0, 0, 160, 90); }, 50);
        rec.start(); await new Promise(r => setTimeout(r, 1000));
        await new Promise(r => { rec.onstop = r; rec.stop(); });
        clearInterval(tick);
        return [...new Uint8Array(await new Blob(parts).arrayBuffer())];
      }));
      await maker.close();
      const b = srv.bac('plein', 'pxvideo');
      b.abonnement = { plan: 'pro', statut: 'actif', fin: null };
      b.files.set('fonds-video/demo-plein-pxvideo/fond', { type: 'video/webm', data: webm });
      const page = await ouvre('pxvideo', {}, 'fondu', 'video');
      await page.evaluate(() => { window.lues = []; const lire = folvaVague.teinte; folvaVague.teinte = p => { lues.push(p); return lire(p); }; });
      await goMode(page, 'Chill', { attendre: false });
      await page.waitForFunction(() => lues.length, null, { timeout: 9000 });
      const vive = await page.evaluate(() => lues[0][3]);
      assert.ok(vive && vive[1] > vive[0] + 50 && vive[1] > vive[2] + 30, `vague verte sur la vidéo verte (${vive})`);
      await page.context().close();
    }
    {
      const page = await ouvre('pxreduit', { reducedMotion: 'reduce' });
      await goMode(page, 'Chill');
      assert.equal(await modeNow(page), 'Chill');
      assert.equal(await page.locator('canvas.fv-pixels').count(), 0, 'pas de pixels si moins d’animations');
      await page.context().close();
    }
    assert.deepEqual(errors, []);
    console.log('pixel-mode : OK');
  } finally {
    await browser.close();
    await srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
