// Éventail des intégrations de l'accueil : ouvert à l'écran, une carte devant à la fois, rien qui déborde ni qui couvre le titre, fixe en mouvement réduit.
// Lancement : URL_LP=http://localhost:3210 NODE_PATH=~/pw/node_modules node tests/landing-eventail.check.cjs [dossier-captures]
const assert = require('node:assert');
const { chromium } = require('playwright');
const BASE = process.env.URL_LP || 'http://localhost:3210', SHOTS = process.argv[2];
(async () => {
  const browser = await chromium.launch();
  for (const [nom, lang, options] of [['pc', 'fr', { viewport: { width: 1440, height: 900 } }], ['tel', 'fr', { viewport: { width: 390, height: 844 } }], ['pc-en', 'en', { viewport: { width: 1024, height: 768 } }], ['fixe', 'fr', { viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' }]]) {
    const page = await browser.newPage(options), erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.goto(`${BASE}/${lang}`, { waitUntil: 'load' });
    if (nom !== 'fixe') await page.waitForSelector('.ev[data-ferme]', { state: 'attached', timeout: 20000 });
    await page.locator('.ev').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForSelector('.ev:not([data-ferme])');
    await page.waitForTimeout(1200);
    const vu = await page.evaluate(() => {
      const r = (e) => e.getBoundingClientRect(), cartes = [...document.querySelectorAll('.ev-cartes li')], panneau = r(document.querySelector('.ev'));
      return { noms: cartes.map((c) => c.querySelector('b').textContent), textes: cartes.every((c) => c.scrollWidth <= c.clientWidth && c.scrollHeight <= c.clientHeight),
        logos: cartes.every((c) => { const i = c.querySelector('img'); return i ? i.complete && i.naturalWidth > 0 : !!c.querySelector('svg'); }),
        largeur: document.documentElement.scrollWidth - innerWidth, haut: Math.min(...cartes.map((c) => r(c).top)) - panneau.top,
        titre: r(document.querySelector('.ev h2')).top - r(cartes[2]).bottom,
        couvert: cartes.some((c) => { const a = r(c), b = document.createRange(); b.selectNodeContents(document.querySelector('.ev h2')); const t = b.getBoundingClientRect(); return a.bottom > t.top && a.right > t.left && a.left < t.right; }) };
    });
    assert.equal(vu.noms.length, 5); assert.equal(vu.noms[1], lang === 'fr' ? 'Google Agenda' : 'Google Calendar');
    assert.ok(vu.textes, `${nom} : texte coupé dans une carte`); assert.ok(vu.logos, `${nom} : logo absent`);
    assert.ok(vu.largeur <= 0, `${nom} : la page déborde`); assert.ok(vu.haut > 10, `${nom} : carte coupée en haut`);
    assert.ok(vu.titre > 0 && !vu.couvert, `${nom} : une carte couvre le titre`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/eventail-${nom}.png` });
    const devant = () => page.evaluate(() => [...document.querySelectorAll('.ev-cartes li')].findIndex((c) => c.dataset.devant));
    const a = await devant(); await page.waitForTimeout(2500); const b = await devant();
    assert.equal(a !== b, nom !== 'fixe', `${nom} : cartes qui passent devant`);
    if (nom === 'pc') { await page.locator('.ev-cartes li').first().hover(); assert.equal(await devant(), 0); await page.waitForTimeout(2500); assert.equal(await devant(), 0, 'la carte survolée reste devant'); }
    assert.deepEqual(erreurs, []);
    await page.close(); console.log(nom, 'ok');
  }
  await browser.close(); console.log('landing-eventail : ok');
})().catch((e) => { console.error(e); process.exit(1); });
