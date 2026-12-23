// Accueil, deuxième partie : un seul panneau qui change (PC), quatre panneaux empilés (téléphone). Avance seule, s'arrête
// au premier choix, marche au clavier, change de style, reste fixe en mouvement réduit.
// Lancement (landing sur :3210) : NODE_PATH=~/pw/node_modules node tests/landing-tour.check.cjs [dossier-captures]
const assert = require('node:assert');
const { chromium, webkit } = require('playwright');
const BASE = process.env.URL_LP || 'http://localhost:3210', SHOTS = process.argv[2];
const moteur = process.env.WEBKIT === '1' ? webkit : chromium;
const attendre = ms => new Promise(r => setTimeout(r, ms));
const actif = page => page.locator('.fz-tour-list > li').evaluateAll(l => l.findIndex(e => e.hasAttribute('data-actif')));
const style = page => page.locator('.tw-choix button').evaluateAll(l => l.findIndex(e => e.getAttribute('aria-pressed') === 'true'));

(async () => {
  const browser = await moteur.launch();
  const ouvrir = async (options, chemin) => {
    const page = await (await browser.newContext(options)).newPage(), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    page.on('response', r => { if (r.status() >= 400 && r.url().includes('/landing/tour/')) erreurs.push(r.url()); });
    await page.goto(BASE + chemin, { waitUntil: 'domcontentloaded' });
    await page.locator('.fz-tour').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(() => [...document.querySelectorAll('.fz-tour canvas')].some(c => c.clientWidth && c.width >= c.clientWidth && c.width !== 300)); // React a pris la main
    return { page, erreurs };
  };
  const finir = async ({ page, erreurs }, nom) => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nom + ' : débordement');
    assert.deepEqual(erreurs, [], nom);
    await page.context().close();
  };
  const charge = page => page.waitForFunction(() => [...document.querySelectorAll('.fz-panneau img')].filter(i => i.offsetWidth).every(i => i.complete && i.naturalWidth));

  const essais = [
    async () => {
      const o = await ouvrir({ viewport: { width: 1440, height: 900 } }, '/fr'), { page } = o;
      await page.waitForFunction(() => document.querySelectorAll('.fz-tour-list > li')[1].hasAttribute('data-actif'), null, { timeout: 20000 }); // avance seul
      const fond = () => page.locator('.fz-fond').evaluate(c => [...c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data].slice(0, 3));
      for (const [i, rgb] of [[2, [228, 87, 46]], [0, [47, 91, 234]], [1, [15, 122, 85]]]) {
        await page.locator('.fz-tour-btn').nth(i).click(); await attendre(1800);
        assert.equal(await actif(page), i);
        assert.deepEqual(await fond(), rgb, 'le fond a pris la couleur du panneau ' + i);
        assert.deepEqual(await page.locator('.fz-panneau').evaluateAll(l => l.map(e => getComputedStyle(e).visibility === 'visible')), [0, 1, 2, 3].map(j => j === i));
        await charge(page);
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/tour-pc-${i}.png` });
      }
      await page.locator('.fz-tour-btn').nth(3).focus(); await page.keyboard.press('Enter');
      await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); // Glow
      await attendre(6500);
      assert.equal(await actif(page), 3, 'le choix tient'); assert.equal(await style(page), 2, 'le style choisi tient');
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/tour-pc-3.png` });
      await finir(o, 'pc');
    },
    async () => {
      const o = await ouvrir({ viewport: { width: 390, height: 844 } }, '/en'), { page } = o;
      const h = await page.locator('.fz-panneau').evaluateAll(l => l.map(e => e.getBoundingClientRect()).map(r => [r.top, r.width]));
      assert.ok(h.every(([y, l], i) => l === 358 && (!i || y > h[i - 1][0] + 300)), 'quatre panneaux empilés');
      for (let i = 0; i < 4; i++) { await page.locator('.fz-panneau').nth(i).evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await attendre(500); if (SHOTS) await page.locator('.fz-panneau').nth(i).screenshot({ path: `${SHOTS}/tour-tel-${i}.png` }); }
      await charge(page);
      await page.locator('.tw-choix button').nth(3).click(); await attendre(3000);
      assert.equal(await style(page), 3, 'téléphone : style choisi');
      await finir(o, 'téléphone');
    },
    async () => {
      const o = await ouvrir({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce' }, '/fr'), { page } = o;
      await attendre(2500);
      const image = () => page.locator('.fz-fond').evaluate(c => c.toDataURL()), a = await image();
      await attendre(6500);
      assert.ok(a === await image(), 'mouvement réduit : le fond bouge'); assert.equal(await actif(page), 0, 'mouvement réduit : avance seul');
      await finir(o, 'mouvement réduit');
    },
  ];
  for (const essai of essais) await essai(); // l'un après l'autre : en parallèle, les images prennent du retard
  await browser.close();
  console.log('landing-tour : ok');
})().catch(e => { console.error(e); process.exit(1); });
