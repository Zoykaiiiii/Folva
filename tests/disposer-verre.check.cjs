// Classic : entrer en mode Disposer puis en sortir ne change ni la couleur ni le flou des cartes.
// NODE_PATH=~/pw/node_modules [SHOTS=/tmp/shots] node tests/disposer-verre.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

(async () => {
  const server = await start(), browser = await chromium.launch();
  await Promise.all(['dark', 'light'].map(async theme => {
    server.bac('plein', theme).rows.ecran.look = { modele: 'glass', theme };
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' })).newPage();
    await page.goto(`${server.url}/dashboard.html?profil=plein&bac=${theme}&pages=1`);
    await page.waitForSelector('#board[data-vue=pages]');
    await page.locator('#dashboard-entrance').waitFor({ state: 'detached' });
    await page.evaluate(() => document.querySelectorAll('[class*=cookie],[id*=cookie]').forEach(e => e.remove()));
    await page.waitForTimeout(800);
    const verre = () => page.evaluate(() => [...document.querySelectorAll('#board > .widget:not([hidden])')].map(w => { const c = getComputedStyle(w); return [w.dataset.instance, c.backgroundColor, c.backgroundImage, c.backdropFilter].join(' | '); }));
    const photo = nom => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${theme}-${nom}.png` });
    const avant = await verre();
    assert.ok(avant.length > 5 && avant.every(v => v.includes('blur(26px)')), `${theme} : le verre est flouté au départ`);
    await photo('1-avant');
    const notes = await page.locator('#board [data-widget=notes]').boundingBox();
    await page.mouse.move(notes.x + 20, notes.y + 20);
    await page.mouse.down();
    await page.waitForSelector('.widget.lifted');
    await page.mouse.move(notes.x + 60, notes.y - 40, { steps: 4 });
    assert.deepEqual(await verre(), avant, `${theme} : même verre pendant le déplacement`);
    await page.mouse.up();
    await page.waitForTimeout(1300);
    assert.equal(await page.evaluate(() => document.body.classList.contains('pages-editing')), true);
    assert.deepEqual(await verre(), avant, `${theme} : même verre en mode Disposer`);
    await photo('2-disposer');
    await page.locator('.pg-bar button').click();
    assert.deepEqual(await verre(), avant, `${theme} : même verre en sortant`);
  }));
  console.log('disposer : le verre ne change pas');
  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
