// Les images des styles dans « Ton style ? » (site/dash/funnel.js) : la vraie carte Focus dans chaque style, en français et en anglais.
// À refaire quand un style ou la carte Focus change : NODE_PATH=~/pw/node_modules node outils/vignettes-styles.cjs
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { start } = require('../tests/demo.cjs');

(async () => {
  const srv = await start(), browser = await chromium.launch();
  await Promise.all(['fr', 'en'].map(async langue => {
    const context = await browser.newContext({ locale: 'fr-FR', viewport: { width: 1440, height: 900 } });
    await context.addInitScript(l => localStorage.setItem('renzvi:language', l), langue);
    const page = await context.newPage(), clic = (nom, exact = true) => page.locator('.funnel').getByRole('button', { name: nom, exact }).click();
    await page.goto(`${srv.url}/dashboard.html?profil=nouveau&langue=auto&bac=vignettes${langue}`);
    await page.waitForSelector('.funnel h1');
    const t = langue === 'en' ? ['Get started', 'Something else', 'Focus', 'Continue'] : ['Commencer', 'Autre chose', 'Me concentrer', 'Continuer'];
    await clic(t[0]); await clic(t[1]); await clic(t[2]); await clic(t[3]);
    for (const [id, nom] of await page.evaluate(() => window.FOLVA_THEMES)) {
      await clic(nom);
      await page.waitForTimeout(1200);
      // La carte à sa vraie taille, sur son fond : le cadre est agrandi le temps de la photo.
      const style = await page.addStyleTag({ content: '.fv-tableau{transform:none!important;transition:none!important}.funnel>.fn-vue{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;z-index:9}.fv-tableau>.widget:not([data-widget=minuteur]){visibility:hidden}.fv-tableau>[data-widget=minuteur]{left:40px!important;top:40px!important;width:357px!important;height:241px!important;border-radius:0!important}' });
      await page.waitForTimeout(900);
      const png = (await page.screenshot({ clip: { x: 40, y: 40, width: 357, height: 241 } })).toString('base64');
      const webp = await page.evaluate(async b => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .86).split(',')[1]; }, png);
      fs.writeFileSync(path.join(__dirname, `../site/assets/style-${id}-${langue}.webp`), Buffer.from(webp, 'base64'));
      await style.evaluate(n => n.remove());
    }
  }));
  await browser.close();
  await srv.close();
})().catch(e => { console.error(e); process.exit(1); });
