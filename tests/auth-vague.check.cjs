// Panneau de la page de connexion : la vague bouge, les six palettes s'enchaînent, rien ne bouge si l'appareil le demande.
// Lancement : NODE_PATH=<dossier node_modules contenant playwright> node tests/auth-vague.check.cjs [adresse] [dossier-captures]
const assert = require('node:assert');
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || 'http://localhost:3210') + '/login.html', SHOTS = process.argv[3];
const coin = page => page.evaluate(() => { const c = document.getElementById('vague'); return [...c.getContext('2d').getImageData(0, 0, c.width, c.height).data].filter((_, i) => i % 4 < 3 && i % 41 < 3).join(); });
const teintes = page => page.evaluate(() => { const c = document.getElementById('vague'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add('#' + [0, 1, 2].map(k => d[i + k].toString(16).padStart(2, '0')).join('')); return [...s]; });
(async () => {
  const b = await chromium.launch();
  const cas = async (nom, opts, corps) => {
    const page = await b.newPage(opts), err = [];
    page.on('pageerror', e => err.push(e.message));
    await page.clock.install(); await page.goto(URL_); await page.clock.runFor(300);
    assert.ok(await page.locator('.enseigne').isVisible(), `${nom} : le nom est visible`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} : pas de débordement`);
    await corps(page, nom); assert.deepEqual(err, [], `${nom} : ${err}`); console.log(nom, 'ok');
  };
  const bouge = async (page, nom) => {
    const vues = [];
    for (let i = 0; i < 7; i++) {
      vues.push(await teintes(page));
      if (SHOTS) { await page.screenshot({ path: `${SHOTS}/${nom}-${i}.png` }); await page.clock.runFor(4500); await page.screenshot({ path: `${SHOTS}/${nom}-${i}b.png` }); await page.clock.runFor(1500); }
      else await page.clock.runFor(6000);
    }
    for (let i = 0; i < 6; i++) assert.ok(!vues[i].some(c => vues[(i + 1) % 6].includes(c)), `${nom} : palette ${i + 1} remplacée en entier`);
    assert.ok(vues[6].some(c => vues[0].includes(c)), `${nom} : retour à la première palette`);
  };
  await Promise.all([
    cas('pc', { viewport: { width: 1440, height: 900 }, colorScheme: 'light' }, bouge),
    cas('tel', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }, async (page, nom) => {
      await bouge(page, nom);
      const lien = await page.locator('.mark').boundingBox(); assert.ok(lien.width > 300 && lien.height > 150, 'tel : le panneau ramène à l’accueil');
    }),
    cas('fixe', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, async page => {
      const a = await coin(page); await page.clock.runFor(8000); assert.equal(await coin(page), a, 'fixe : rien ne bouge');
    }),
    // La vague fondue, choisie dans Personnaliser : fond et nom bougent, la couleur change, rien ne bouge si l'appareil le demande.
    ...['no-preference', 'reduce'].map(reducedMotion => cas(`fondu ${reducedMotion}`, { viewport: { width: 1440, height: 900 }, reducedMotion, storageState: { cookies: [], origins: [{ origin: new URL(URL_).origin, localStorage: [{ name: 'renzvi:look', value: '{"entree":"fondu"}' }] }] } }, async (page, nom) => {
      const lire = () => page.evaluate(() => [...document.querySelectorAll('.art canvas')].map(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((a, v, i) => (a * 31 + v) % 1e9, 0)));
      const place = await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.enseigne')); const a = r.getBoundingClientRect(), v = document.querySelectorAll('.art canvas')[1].parentElement.getBoundingClientRect(); return Math.abs(a.left - v.left) + Math.abs(a.width - v.width); });
      assert.ok(place < 1, `${nom} : la teinte couvre le nom (${place})`);
      const un = await lire(); assert.equal(un.length, 2); await page.clock.runFor(1000); const deux = await lire();
      for (const i of [0, 1]) assert.equal(un[i] === deux[i], reducedMotion === 'reduce', `${nom} : toile ${i}`);
    })),
  ]);
  await b.close(); console.log('auth-vague : ok');
})().catch(e => { console.error(e); process.exit(1); });
