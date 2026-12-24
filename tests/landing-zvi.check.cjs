// Partie Zvi de l'accueil : la vague suit le défilement dans les deux sens, six widgets sortent un par un, les cartes et les quatre Zvi
// s'animent à l'écran seulement ; choix au clavier ; mouvement réduit sans défilement bloqué ; anglais et page étudiante.
// Lancement (landing sur :3210) : NODE_PATH=~/pw/node_modules node tests/landing-zvi.check.cjs [dossier-captures]
const assert = require('node:assert');
const { chromium } = require('playwright');
const BASE = process.env.URL_LP || 'http://localhost:3210', SHOTS = process.argv[2];
const attendre = ms => new Promise(r => setTimeout(r, ms));
const photo = (page, nom) => SHOTS && page.screenshot({ path: `${SHOTS}/zvi-${nom}.png` });
const sur = (page, p) => page.evaluate(q => { const e = document.querySelector('.zs-piste'), s = e.firstElementChild; scrollTo({ top: e.getBoundingClientRect().top + scrollY + (e.offsetHeight - s.offsetHeight) * q, behavior: 'instant' }); }, p);
const vus = page => page.locator('.zs-bento > div').evaluateAll(l => l.filter(e => getComputedStyle(e).visibility === 'visible').length);
const toile = (page, sel) => page.locator(sel).first().evaluate(c => c.toDataURL());

(async () => {
  const browser = await chromium.launch();
  const ouvrir = async (options, chemin) => {
    const page = await (await browser.newContext(options)).newPage(), erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    await page.goto(BASE + chemin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('.zs-scene > .zs-mer')?.style.width); // React a pris la main
    return { page, erreurs, fin: async nom => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nom + ' : débordement');
      assert.deepEqual(erreurs, [], nom); await page.context().close();
    } };
  };
  const entier = async (nom, viewport, chemin) => {
    const { page, fin } = await ouvrir({ viewport }, chemin);
    for (const [p, n, dit] of [[0.1, 0, 0], [0.17, 0, 0], [0.3, 0, 1], [0.41, 1, 2], [0.505, 2, 3], [0.6, 3, 4], [0.695, 4, 5], [0.79, 5, 6], [0.89, 6, 7]]) {
      await sur(page, p); await attendre(1000);
      assert.equal(await vus(page), n, `${nom} ${p} : widgets sortis`);
      if (p > 0.2) assert.equal(await page.locator('.zs-phrase [data-dit]').count(), dit, `${nom} ${p} : phrase`);
      assert.ok((await page.locator('.zs-bulle').textContent()).length > 5, `${nom} ${p} : bulle vide`);
      await photo(page, `${nom}-${String(p * 1000).padStart(3, '0')}`);
    }
    assert.ok(await page.locator('.zs-bento img').evaluateAll(l => l.every(i => i.complete && i.naturalWidth)), nom + ' : photos chargées');
    await sur(page, 1); await attendre(900); await photo(page, nom + '-fin');
    const cases = await page.locator('.zs-bento').evaluate(b => { const m = b.getBoundingClientRect(); return [...b.children].every(c => { const r = c.getBoundingClientRect(); return r.left >= m.left - 1 && r.right <= m.right + 1 && r.top >= m.top - 1 && r.bottom <= m.bottom + 1; }); });
    assert.ok(cases, nom + ' : chaque widget à sa place');
    await sur(page, 0.41); await attendre(1300);
    assert.equal(await vus(page), 1, nom + ' : tout se range en remontant');
    // Hors écran, rien ne se dessine.
    await page.evaluate(() => scrollTo(0, 0)); await attendre(500);
    const a = await toile(page, '.zs-scene > .zs-mer'); await attendre(400);
    assert.equal(a, await toile(page, '.zs-scene > .zs-mer'), nom + ' : dessine hors écran');
    // Les cartes, puis les quatre Zvi.
    await page.locator('.zs-cartes').scrollIntoViewIfNeeded(); await page.locator('.zs-cartes li').nth(viewport.width < 900 ? 1 : 4).evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await attendre(1900);
    await photo(page, nom + '-cartes');
    const choix = page.locator('.zs-choix');
    await page.locator('.zs-large').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await attendre(900);
    await photo(page, nom + '-quatre');
    await choix.nth(0).focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await attendre(1000);
    assert.deepEqual(await choix.evaluateAll(l => l.map(e => e.getAttribute('aria-pressed'))), ['false', 'true', 'false', 'false'], nom + ' : le chat au clavier');
    const zone = await choix.nth(3).evaluate(e => { const r = e.getBoundingClientRect(); return [r.left, r.top - 30]; });
    await page.mouse.click(...zone); await attendre(300);
    assert.equal(await choix.nth(3).getAttribute('aria-pressed'), 'true', nom + ' : le dauphin au clic');
    await fin(nom);
  };
  await Promise.all([
    entier('pc', { width: 1440, height: 900 }, '/fr'),
    entier('tel', { width: 390, height: 844 }, '/en'),
  ]);
  await Promise.all([
    (async () => { // petit portable, page étudiante : la phrase et les widgets tiennent entre le menu et l'eau
      const { page, fin } = await ouvrir({ viewport: { width: 1024, height: 640 } }, '/fr/tableau-de-bord-etudiant');
      await sur(page, 0.89); await attendre(1500); await photo(page, 'etudes');
      const r = await page.locator('.zs-cadre').evaluate(e => { const b = e.getBoundingClientRect(); return [b.top, b.bottom]; });
      assert.ok(r[0] >= 56 && r[1] <= 640, 'petit portable : cadre ' + r);
      await fin('études');
    })(),
    (async () => {
      const { page, fin } = await ouvrir({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, '/fr');
      const h = await page.locator('.zs-piste').evaluate(e => e.offsetHeight);
      assert.ok(h <= 1000, 'mouvement réduit : pas de piste (' + h + ')');
      await page.locator('.zs-piste').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await attendre(800);
      assert.equal(await vus(page), 6, 'mouvement réduit : tout est là');
      const a = await toile(page, '.zs-scene > .zs-mer'); await attendre(400);
      assert.equal(a, await toile(page, '.zs-scene > .zs-mer'), 'mouvement réduit : la mer bouge');
      await photo(page, 'fixe'); await fin('mouvement réduit');
    })(),
  ]);
  await browser.close();
  console.log('landing-zvi : ok');
})().catch(e => { console.error(e); process.exit(1); });
