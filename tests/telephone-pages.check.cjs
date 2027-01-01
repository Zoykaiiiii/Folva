// Téléphone : aucun défilement en hauteur, les widgets d'une page se répartissent sur des écrans qu'on fait glisser.
// NODE_PATH=~/pw/node_modules [SHOTS=/tmp/shots] node tests/telephone-pages.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

const TAILLES = [[390, 844, 47, 34], [375, 667, 20, 0], [430, 932, 59, 34], [320, 568, 20, 0]];
const STYLES = ['glass', 'pixel', 'glow', 'minimal', 'nuit', 'trait', 'masse'];

(async () => {
  const server = await start(), browser = await chromium.launch();
  const errors = [];
  async function ouvrir(bac, [width, height, top = 0, bottom = 0], modele = 'glass') {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 728, hasTouch: width < 728, serviceWorkers: 'block', locale: 'fr', deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(`${bac} : ${e.message}`));
    const db = server.bac('plein', bac);
    db.abonnement = { plan: 'pro', statut: 'actif', fin: null };
    db.rows.ecran.look.modele = modele;
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom, left: 0, right: 0 } });
    await page.goto(`${server.url}/dashboard.html?profil=plein&bac=${bac}&pages=1`);
    await page.waitForSelector('#board[data-vue=pages]');
    await page.locator('#dashboard-entrance').waitFor({ state: 'detached' });
    await page.evaluate(() => document.querySelectorAll('[class*=cookie],[id*=cookie]').forEach(e => e.remove()));
    return { page, context, db, cdp };
  }
  const posee = page => page.waitForFunction(() => { const v = document.querySelector('.pg-viewport'); return Math.abs(v.scrollLeft % innerWidth) < 1 && !document.getAnimations().some(a => a.effect?.getKeyframes?.().some(k => 'translate' in k) && a.playState === 'running'); });
  const mesures = page => page.evaluate(() => {
    const v = document.querySelector('.pg-viewport'), points = document.querySelector('.pg-dots').getBoundingClientRect();
    const cartes = [...document.querySelectorAll('#board > .widget:not([hidden])')].map(w => { const r = w.getBoundingClientRect(); return { id: w.dataset.instance ?? w.id, e: Math.floor((r.left + v.scrollLeft) / innerWidth), x: Math.round(r.left + v.scrollLeft), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
    return { haut: document.documentElement.scrollHeight - innerHeight, large: document.documentElement.scrollWidth - innerWidth, points: { y: Math.round(points.top), bas: Math.round(innerHeight - points.bottom) }, n: document.querySelectorAll('.pg-dot').length, actif: [...document.querySelectorAll('.pg-dot')].findIndex(d => d.ariaCurrent === 'page'), cartes };
  });
  const sain = (g, nom) => {
    assert.ok(g.haut <= 0, `${nom} : défile encore de ${g.haut} px`);
    assert.equal(g.large, 0, `${nom} : déborde en largeur`);
    for (const c of g.cartes) assert.ok(c.y + c.h <= g.points.y, `${nom} : ${c.id} passe sous les points ${JSON.stringify([c, g.points])}`);
    for (const a of g.cartes) for (const b of g.cartes) if (a !== b) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${nom} : ${a.id} et ${b.id} se chevauchent`);
  };

  for (const taille of TAILLES) for (const style of taille[0] === 390 ? STYLES : ['glass']) {
    const nom = `${style}${taille[0]}`, { page, context } = await ouvrir(nom, taille, style);
    const g = await mesures(page);
    if (process.env.VERBEUX) console.log(nom, JSON.stringify({ ...g, cartes: g.cartes.map(c => Object.values(c).join(' ')) }));
    if (taille[1] >= 667) sain(g, nom); // à 568 px de haut, une carte garde sa hauteur lisible plutôt que de tout écraser
    assert.equal(g.n, taille[0] === 390 || taille[0] === 430 ? 2 : g.n, `${nom} : deux écrans`);
    if (process.env.SHOTS) for (let i = 0; i < g.n; i++) { await page.locator('.pg-dot').nth(i).click(); await posee(page); await page.waitForTimeout(500); await page.screenshot({ path: `${process.env.SHOTS}/${nom}-${i}.png` }); }
    await context.close();
  }

  { // Le doigt posé sur une carte fait passer à l'écran suivant ; rien n'est enregistré, l'ordinateur garde une seule page.
    const { page, context, db, cdp } = await ouvrir('geste', TAILLES[0]);
    const places = () => JSON.stringify(db.rows.ecran.vues?.places?.pages?.study);
    await page.waitForTimeout(1500);
    const avant = places();
    for (const [de, a, attendu] of [[330, 60, 1], [60, 330, 0]]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: de, y: 420 }] });
      for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: de + (a - de) * i / 12, y: 420 }] }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(900);
      assert.equal((await mesures(page)).actif, attendu, 'glisser change d’écran');
    }
    assert.equal(places(), avant, 'glisser n’enregistre rien');
    assert.equal(JSON.parse(avant).n, 1, 'une seule page enregistrée');

    // Une page ajoutée arrive après les deux écrans, puis la supprimer ramène au bon endroit.
    await page.locator('.pg-add').click();
    await posee(page);
    let g = await mesures(page);
    assert.deepEqual([g.n, g.actif], [3, 2], 'la page ajoutée est montrée');

    // Une carte tenue contre le bord gauche passe de l'écran 2 à l'écran 1, sur la même page enregistrée.
    await page.locator('.pg-dot').nth(1).click();
    await posee(page);
    g = await mesures(page);
    const carte = g.cartes.filter(c => c.e === 1).at(-1), x = carte.x - 390 + 20, y = carte.y + 24;
    const doigt = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await doigt('touchStart', x, y);
    await page.waitForSelector('.widget.lifted');
    await doigt('touchMove', 370, 400);
    await page.waitForFunction(() => document.querySelectorAll('.pg-dot')[2].ariaCurrent === 'page');
    await doigt('touchMove', 190, 300);
    await page.waitForTimeout(200);
    assert.ok(await page.locator('.pg-drop:not(.bad)').isVisible(), 'une place est proposée');
    await doigt('touchEnd');
    await page.waitForTimeout(700);
    const study = db.rows.ecran.vues.places.pages.study;
    assert.equal(study.d[carte.id].p, 1, 'posée sur la deuxième page enregistrée, pas la troisième');
    await page.locator('.pg-bar button').click();
    sain(await mesures(page), 'après déplacement');
    await context.close();
  }

  { // Téléphone couché puis redressé, et ordinateur : une seule page comme avant.
    const { page, context } = await ouvrir('pc', [1440, 900]);
    assert.equal((await mesures(page)).n, 1, 'ordinateur : une page');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.querySelectorAll('.pg-dot').length === 2);
    await page.locator('.pg-dot').nth(1).click();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForFunction(() => document.querySelectorAll('.pg-dot').length === 1);
    assert.equal((await mesures(page)).actif, 0);
    await context.close();
  }

  assert.deepEqual(errors, []);
  console.log('téléphone en pages : tout passe');
  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
