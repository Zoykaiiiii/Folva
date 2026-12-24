// Accueil, deuxième partie : PC, la section reste bloquée et le scroll passe d'un panneau à l'autre, dans les deux sens ;
// téléphone, quatre panneaux empilés. Clic, clavier, fond peint en entier, mouvement réduit.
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
      // À la molette : la section ne bouge plus, les panneaux passent un par un, puis la page repart.
      const haut = () => page.locator('.fz-tour').evaluate(e => Math.round(e.getBoundingClientRect().top)), fixe = await page.locator('.fz-tour').evaluate(e => Math.round(parseFloat(getComputedStyle(e).top)));
      await page.locator('.fz-tour-piste').evaluate((e, y) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - y - 100, behavior: 'instant' }), fixe);
      await page.mouse.move(700, 400);
      const parcours = async pas => {
        const vus = [], hauts = [];
        for (let k = 0; k < 40; k++) { await page.mouse.wheel(0, pas); await attendre(60); const a = await actif(page); if (vus.at(-1) !== a) vus.push(a); hauts.push(await haut()); }
        return { vus, bloque: hauts.filter(h => Math.abs(h - fixe) <= 1).length, fin: hauts.at(-1) };
      };
      const bas = await parcours(80);
      assert.deepEqual(bas.vus, [0, 1, 2, 3], 'un panneau après l’autre'); assert.ok(bas.bloque >= 20, `section bloquée (${bas.bloque})`); assert.ok(bas.fin < fixe - 200, 'la page repart après le dernier');
      assert.deepEqual((await parcours(-80)).vus, [3, 2, 1, 0], 'et dans l’autre sens');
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
      const coins = await page.locator('.fz-fond').evaluate(c => { const g = c.getContext('2d'); return [[.3, .2], [.7, .2], [.3, .8], [.7, .8]].map(([x, y]) => [...g.getImageData(c.width * x, c.height * y, 1, 1).data].join()); });
      assert.ok(coins.every(c => c !== '47,91,234,255' && c !== '27,27,32,255'), 'le fond peint couvre tout le panneau : ' + coins);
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
  essais.push(async () => { // photos lentes : l'ancien fond reste, jamais de panneau noir, puis le fond peint arrive
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    let ouvrirPhotos; const attente = new Promise(r => { ouvrirPhotos = r; });
    await page.route('**/landing/tour/mur-*', async r => { await attente; await r.continue(); });
    await page.goto(BASE + '/fr', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('.fz-fond').width !== 300);
    await page.locator('.fz-tour-btn').nth(3).click(); await attendre(1500);
    const milieu = () => page.locator('.fz-fond').evaluate(c => [...c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data].slice(0, 3).join());
    assert.equal(await milieu(), '47,91,234', 'photos lentes : le fond précédent reste');
    ouvrirPhotos();
    await page.waitForFunction(() => { const c = document.querySelector('.fz-fond'); return [...c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data].slice(0, 3).join() !== '47,91,234'; }, null, { timeout: 10000 });
    await page.context().close();
  });
  for (const essai of essais) await essai(); // l'un après l'autre : en parallèle, les images prennent du retard
  await browser.close();
  console.log('landing-tour : ok');
})().catch(e => { console.error(e); process.exit(1); });
