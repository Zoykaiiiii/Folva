// App installée sur iPhone : l'accueil, les tarifs et la connexion passent sous l'heure sans rien y cacher ; dans Safari, rien ne bouge.
// Il faut la landing lancée : npm --prefix prototype run dev -- -p 3210. Lancement : NODE_PATH=~/pw/node_modules node tests/plein-ecran.check.cjs [dossier-captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const HAUT = 47, SHOTS = process.argv[2], L = process.env.LANDING || 'http://localhost:3210';
(async () => {
  const srv = await start(), br = await chromium.launch();
  for (const [nom, url, premier] of [['accueil', `${L}/`, '.fz-bar'], ['tarifs', `${L}/tarifs`, '.fz-bar'], ['connexion', `${srv.url}/login.html`, '.enseigne svg']]) for (const app of [true, false]) {
    const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }), c = await p.context().newCDPSession(p);
    if (app) {
      // Chromium sans écran ne sait pas simuler une app installée : la condition est remplacée par une toujours vraie.
      await p.route(/\.css|login\.html/, async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace(/\(display-mode: ?standalone\)/g, '(min-width:1px)') }); });
      await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: HAUT, bottom: 34 } });
    }
    await p.goto(url, { timeout: 90000 }); await p.locator(premier).first().waitFor();
    const lu = await p.evaluate(s => ({ y: document.querySelector(s).getBoundingClientRect().top, barre: document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]')?.content, vue: document.querySelector('meta[name=viewport]').content, large: document.documentElement.scrollWidth }), premier);
    assert.equal(lu.barre, 'black-translucent', nom); assert.match(lu.vue, /viewport-fit=cover/, nom); assert.ok(lu.large <= 390, `${nom} déborde`);
    if (app) assert.ok(lu.y >= HAUT, `${nom} : le haut passe sous l'heure (${lu.y})`);
    else if (premier === '.fz-bar') assert.equal(lu.y, 0, `${nom} : inchangé dans Safari`);
    if (SHOTS) { await p.waitForTimeout(1200); await p.screenshot({ path: `${SHOTS}/pe-${nom}-${app ? 'app' : 'safari'}.png` }); }
    if (premier === '.fz-bar' && app) { await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(300); assert.equal(await p.locator(premier).first().evaluate(n => Math.round(n.getBoundingClientRect().top)), HAUT, `${nom} : la barre reste sous l'heure`); }
    await p.close();
  }
  console.log('plein-ecran : OK'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
