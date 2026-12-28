// Marée de focus (site/dashboard.html, startFlight) dans un vrai Chromium, sur le serveur de démo (Supabase simulé) :
// boutons lisibles en thème sombre et clair (actifs et désactivés), annulation qui revient au dashboard en douceur
// sans clic de plus, clics répétés, contexte rendu intact (mode, page, défilement, widgets, focus), rien qui traîne,
// téléphone et mouvement réduit.
// Lancement : NODE_PATH=~/pw/node_modules node tests/vol-retour.check.cjs   (SHOTS=dossier pour garder les captures)
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const { custom, closeCustom, modeNow } = require('./menu.cjs');

(async () => {
  const srv = await start();
  const browser = await chromium.launch();
  const errors = [];
  const shot = (page, name, clip) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, clip });
  const open = async (viewport, bac, opts = {}) => {
    const context = await browser.newContext({ viewport, hasTouch: !!opts.touch, isMobile: !!opts.touch, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    if (!opts.touch) await page.mouse.move(720, 500);
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}`);
    await page.waitForSelector('#board .widget:not([hidden])');
    if (opts.dark) { await custom(page); await page.click('.theme-btn[data-value=dark]'); await closeCustom(page); }
    return { page, context };
  };
  // Contraste WCAG entre le texte d'un bouton et son fond (fond composé sur celui du vol quand il est transparent).
  const contrast = locator => locator.evaluate(b => {
    const rgb = c => c.match(/[\d.]+/g).map(Number);
    const lum = ([r, g, bl]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(bl); };
    const cs = getComputedStyle(b), base = rgb(getComputedStyle(document.getElementById('flight')).backgroundColor);
    const [r, g, bl, a = 1] = rgb(cs.backgroundColor);
    const bg = [r, g, bl].map((v, i) => v * a + base[i] * (1 - a));
    const [l1, l2] = [lum(rgb(cs.color)), lum(bg)].sort((x, y) => y - x);
    return { ratio: (l1 + .05) / (l2 + .05), opacity: Number(cs.opacity) };
  });
  const widgets = page => page.locator('#board .widget:not([hidden])').evaluateAll(n => n.map(w => w.dataset.widget));
  const takeOff = async page => {
    await page.locator('[data-widget=vol] .vol-go').click();
    await page.waitForSelector('#flight-run:not([hidden])');
  };
  const volWidget = page => page.locator('[data-widget=vol]');
  // Les deux clics d'annulation d'un coup (dans les 3 s de la confirmation, même si le navigateur de test est lent).
  const cancel = page => page.locator('#flight-cancel').evaluate(b => { b.click(); b.click(); });

  // 1. « Arrêter » lisible dans les deux thèmes.
  for (const dark of [true, false]) {
    const { page, context } = await open({ width: 1440, height: 900 }, `btn-${dark}`, { dark, reduced: true });
    await takeOff(page);
    const t = await contrast(page.getByRole('button', { name: 'Arrêter', exact: true }));
    assert.ok(t.ratio >= 7 && t.opacity === 1, `« Arrêter » lisible (${t.ratio.toFixed(1)}:1, thème ${dark ? 'sombre' : 'clair'})`);
    await context.close();
  }

  // 2. Annulation avec animation : accusé, fondu court, dashboard intact, un seul effet malgré les clics répétés.
  {
    const { page, context } = await open({ width: 1440, height: 900 }, 'annule');
    await volWidget(page).scrollIntoViewIfNeeded();
    const before = { mode: await modeNow(page), widgets: await widgets(page), meta: await volWidget(page).locator('.meta').textContent() };
    // Le navigateur peut faire défiler la page pour atteindre le bouton avant d'envoyer le clic.
    const [scrollAtBoarding] = await Promise.all([
      page.evaluate(() => new Promise(resolve => document.addEventListener('click', () => resolve(scrollY), { capture: true, once: true }))),
      takeOff(page)
    ]);
    await page.getByRole('button', { name: 'Arrêter', exact: true }).click();
    const sure = page.getByRole('button', { name: 'Vraiment arrêter ?' });
    // Relever le fondu dans la même tâche que le clic, même avec un GPU logiciel lent.
    const fade = await sure.evaluate(b => {
      b.click();
      return document.getElementById('flight').getAnimations().map(a => a.effect.getTiming().duration);
    });
    // Clics répétés pendant le retour : aucun effet.
    await page.locator('#flight-cancel').evaluate(b => { b.click(); b.click(); });
    assert.equal(await page.isVisible('#flight-end'), false, 'pas de bouton à toucher pour revenir');
    // La scène s'efface en reculant (pas de disparition sèche), réglée sur 250 à 450 ms. Pas de mesure en temps réel :
    // sans carte graphique, ce navigateur de test met plusieurs secondes à redessiner le dashboard givré qui réapparaît.
    assert.equal(fade.length, 1, 'la scène s’efface');
    assert.ok(fade[0] >= 250 && fade[0] <= 450, `fondu court (${fade[0]} ms)`);
    await page.waitForSelector('#flight', { state: 'hidden' });
    assert.equal(await page.locator('#app').evaluate(a => a.inert), false);
    assert.equal(await page.locator('#flight').evaluate(n => n.getAnimations().length), 0, 'aucune animation laissée sur la scène');
    assert.equal(await page.locator('#flight-view canvas').count(), 0, 'paysage arrêté');
    assert.equal(await page.evaluate(() => document.fullscreenElement), null);
    assert.equal(await page.title(), 'Mon écran — Folva');
    assert.equal(await modeNow(page), before.mode, 'même mode');
    assert.deepEqual(await widgets(page), before.widgets, 'mêmes widgets, même ordre');
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - scrollAtBoarding) <= 1, 'même défilement');
    assert.equal(await volWidget(page).locator('.meta').textContent(), before.meta, 'moins d’une minute écoulée');
    assert.match(await volWidget(page).locator('.vol-said').textContent(), /^Session arrêtée\.(?: Temps de focus enregistré \(\d+ s\)\.)?$/);
    await page.waitForFunction(() => document.activeElement.classList.contains('vol-go')); // le focus revient au bouton du vol
    await shot(page, 'vol-retour-dashboard');
    // Le vol suivant repart propre : bouton d'annulation actif, message effacé.
    await takeOff(page);
    assert.equal(await volWidget(page).locator('.vol-said').textContent(), '');
    assert.equal(await page.locator('#flight-cancel').isDisabled(), false);
    assert.equal(await page.locator('#flight').evaluate(n => getComputedStyle(n).opacity), '1', 'la scène réapparaît entière');
    await cancel(page);
    await page.waitForSelector('#flight', { state: 'hidden' });
    await context.close();
  }

  // 3. Onglet caché au moment de l'annulation : retour immédiat, sans compter sur une animation invisible.
  {
    const { page, context } = await open({ width: 1440, height: 900 }, 'cache');
    await takeOff(page);
    await page.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 2 * 60000;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      dispatchEvent(new Event('visibilitychange')); // départ du délai de grâce
      window.__now = now;
      Date.now = () => now() + 3 * 60000; // l'onglet a dormi plus que le délai de grâce
      dispatchEvent(new Event('visibilitychange')); // réveil tardif, toujours caché
    });
    assert.equal(await page.isVisible('#flight'), false, 'déjà revenu, sans animation');
    assert.equal(await page.locator('#flight').evaluate(n => n.getAnimations().length), 0);
    await page.evaluate(() => { Date.now = window.__now; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); dispatchEvent(new Event('visibilitychange')); });
    assert.match(await volWidget(page).locator('.vol-said').textContent(), /quittée plus de 10 secondes.*\(2 min\)/);
    assert.equal(await page.locator('#app').evaluate(a => a.inert), false);
    await context.close();
  }

  // 4. Téléphone, puis mouvement réduit : même retour (immédiat en mouvement réduit).
  for (const opts of [{ touch: true }, { reduced: true }]) {
    const { page, context } = await open(opts.touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }, opts.touch ? 'tel' : 'reduit', opts);
    await takeOff(page);
    await cancel(page);
    if (opts.reduced) assert.equal(await page.isVisible('#flight'), false, 'mouvement réduit : retour immédiat');
    await page.waitForSelector('#flight', { state: 'hidden' });
    assert.equal(await page.locator('#app').evaluate(a => a.inert), false);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    if (opts.touch) await shot(page, 'vol-retour-telephone');
    await context.close();
  }

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('vol-retour : tous les parcours passent');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
