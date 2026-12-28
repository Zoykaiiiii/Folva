// Photos des cartes Classic pour l'accueil (prototype/components/landing/Tour.tsx), tirées du vrai tableau.
// NODE_PATH=~/pw/node_modules node maquette/classic/photos-accueil.cjs   → site/landing/tour/nuita-*.webp, s-nuit-notes.webp
const { chromium } = require('playwright'), path = require('node:path'), sharp = require('../../prototype/node_modules/sharp');
const { start } = require('../../tests/demo.cjs'), { card } = require('../../tests/etude-harness.cjs');
const CARTES = { notes: ['s-nuit-notes', 263, 364], objectif: ['nuita-objectif', 542, 237], revisions: ['nuita-revisions', 263, 237], compte: ['nuita-compte', 263, 237] }; // la première capture de chaque carte est jetée : la couverture des Notes n'y est pas encore peinte
(async () => {
  const srv = await start(), b = await chromium.launch();
  const { rows } = srv.bac('fiches', 'tourclassic');
  rows.objectif = { v: 1, cle: 'courses', N: 100, n: 71, debut: new Date(Date.now() - 119 * 864e5).toLocaleDateString('sv'), jours: Array.from({ length: 119 }, (_, i) => i).filter(i => i % 5 !== 1 && i % 5 !== 3), peu: [] };
  Object.assign(rows.ecran, { look: { modele: 'glass', theme: 'light' }, widgets: Object.keys(CARTES), where: Object.fromEntries(Object.keys(CARTES).map(k => [k, 'study'])), vues: undefined });
  const page = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2.4, locale: 'fr-FR', reducedMotion: 'reduce' })).newPage();
  page.on('pageerror', e => console.log('erreur', e.message));
  const huit = Array.from({ length: 8 }, (_, i) => card('Droit des contrats', `Question ${i + 1}`, '2026-01-01T08:00:00.000Z'));
  await page.route(/\/rest\/v1\/(study_)?(flash)?cards/, r => r.fulfill({ json: huit, headers: { 'content-range': '0-7/8' } }));
  await page.goto(`${srv.url}/dashboard.html?profil=fiches&bac=tourclassic`);
  await page.locator('#board [data-widget=compte] > .t-face').waitFor();
  console.log('style ouvert :', await page.evaluate(() => document.documentElement.dataset.modele));
  for (const [id, [nom, w, h]] of Object.entries(CARTES)) {
    const c = page.locator(`#board [data-widget=${id}]`), avant = await c.evaluate(e => e.style.cssText);
    await c.evaluate((e, [w, h]) => { for (const n of document.querySelectorAll('#board > *')) n.style.visibility = n === e ? 'visible' : 'hidden'; e.style.cssText += `;position:fixed!important;left:300px!important;top:200px!important;z-index:99;width:${w}px!important;height:${h}px!important;min-height:0!important;transform:none!important`; }, [w, h]);
    await page.waitForTimeout(id === 'notes' ? 5000 : 1500); // la couverture de la fiche arrive après
    await page.screenshot(); await page.waitForTimeout(800);
    await sharp(await page.screenshot({ clip: { x: 300, y: 200, width: w, height: h } })).webp({ quality: 88 }).toFile(path.join(__dirname, '../../site/landing/tour', `${nom}.webp`));
    await c.evaluate((e, s) => { e.style.cssText = s; }, avant);
  }
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
