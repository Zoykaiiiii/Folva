// La molette du temps sur la carte Marée de focus : voisin, glisser, élan, clavier, plus de 3 heures, durée gardée, et aucune session lancée par erreur.
// NODE_PATH=~/pw/node_modules node tests/maree-molette.check.cjs [dossier-captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const SHOTS = process.argv[2];

(async () => {
  const srv = await start(), browser = await chromium.launch(), erreurs = [];
  const essayer = async (modele, viewport) => {
    const nom = `molette${modele}${viewport.width}`, bac = srv.bac('plein', nom);
    bac.rows.ecran.look = { ...bac.rows.ecran.look, modele, fini: 'classique' };
    const context = await browser.newContext({ viewport, hasTouch: true }), page = await context.newPage();
    page.on('pageerror', e => erreurs.push(`${nom} : ${e.message}`));
    await page.addInitScript(() => localStorage.setItem('renzvi:language', 'fr'));
    const ouvrir = async () => { await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${nom}`); await page.locator('.maree-reglage .molette').waitFor(); await page.waitForTimeout(1200); await page.locator('.maree-reglage').scrollIntoViewIfNeeded(); };
    await ouvrir();
    const molette = page.locator('.maree-reglage .molette'), session = page.locator('#flight:not([hidden])');
    const vaut = async n => { await page.waitForFunction(v => document.querySelector('.maree-reglage .molette').ariaValueNow === String(v), n, { timeout: 4000 }); };
    const r = await molette.boundingBox(), x = r.x + r.width / 2, y = r.y + 26;
    await vaut(25);
    await page.mouse.click(x + r.width * .3, y); await vaut(30);
    await page.mouse.click(x - r.width * .3, y); await page.waitForTimeout(500);
    await vaut(25);
    // Toucher le milieu de la carte ou son titre ne lance rien.
    await page.mouse.click(x, y); await page.locator('.maree-reglage .t-ttl').click({ force: true });
    assert.equal(await session.count(), 0, `${nom} : aucune session lancée par erreur`);
    // Lancer du doigt : l'élan dépasse le trajet du doigt, et s'arrête sur un multiple de 5.
    // Gestes envoyés dans la page, à 16 ms d'écart : un vrai doigt simulé arrive trop lentement sur une machine chargée.
    await molette.evaluate(async (m, x) => {
      m.setPointerCapture = () => {};
      const doigt = (type, px) => m.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 99, pointerType: 'touch', clientX: px }));
      doigt('pointerdown', x + 60);
      for (let i = 1; i <= 6; i++) { const t = performance.now(); while (performance.now() - t < 16); doigt('pointermove', x + 60 - i * 20); }
      doigt('pointerup', x - 60);
    }, x);
    await page.waitForTimeout(900);
    const lance = Number(await molette.getAttribute('aria-valuenow'));
    assert.ok(lance > 30 && lance % 5 === 0, `${nom} : élan jusqu’à ${lance}`);
    // Clavier : pas de limite à 3 heures, et jamais moins de 5 minutes.
    await molette.focus();
    await page.keyboard.press('Home'); await vaut(5);
    await page.keyboard.press('ArrowLeft'); await vaut(5);
    for (let i = 0; i < 40; i++) await page.keyboard.press('PageUp');
    await vaut(1205);
    assert.equal(await molette.getAttribute('aria-valuetext'), '20 h 05');
    await page.waitForFunction(() => [...document.querySelectorAll('.maree-reglage .molette span')].some(n => !n.hidden && n.firstChild.textContent === '20h05' && n.lastChild.style.opacity === '0' && n.style.opacity === '1'), null, { timeout: 5000 });
    if (SHOTS) await page.locator('#board [data-widget=vol]').screenshot({ path: `${SHOTS}/${nom}.png` });
    await page.keyboard.press('Home');
    for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
    await vaut(45);
    await page.waitForTimeout(1500);
    assert.equal(bac.rows.vol.length, 45, `${nom} : durée enregistrée`);
    await ouvrir(); await vaut(45);
    await page.locator('.maree-go').click();
    await page.locator('#flight-run').waitFor();
    assert.match(await page.textContent('#flight-clock'), /^45 min/);
    await context.close();
  };
  try {
    const pc = { width: 1440, height: 900 }, tel = { width: 390, height: 844 };
    await Promise.all([essayer('glass', pc), essayer('pixel', tel)]);
    await Promise.all([essayer('nuit', tel), essayer('glow', pc)]);
    assert.deepEqual(erreurs, []);
    console.log('maree-molette : OK');
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
