// Zvi en pixels (prototype/chat/zvi.tsx) : formes, poses, choix gardé sur le compte, messages spontanés.
// Lancement : NODE_PATH=~/pw/node_modules node tests/zvi-idle.check.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const { build } = require('../prototype/node_modules/esbuild');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
(async () => {
  const srv = await start();
  const browser = await chromium.launch();
  const errors = [];
  const open = async (bac, zvi, opts = {}, prepare) => {
    const db = srv.bac('plein', bac);
    if (zvi !== undefined) db.rows.ecran.zvi = zvi;
    prepare?.(db);
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}&labo=1`);
    await page.waitForSelector('.chat-ia-launch .zvi');
    return page;
  };
  const etat = page => page.locator('.chat-ia-launch .zvi').evaluate(z => ({ ...z.dataset }));
  const bulle = page => page.locator('.chat-ia-rappel');

  // Dessins : chaque forme a ses cinq poses, toutes différentes, et tient dans la place du bouton (21 cases de 4 px).
  const dessins = async () => {
    const js = await build({ stdin: { contents: 'export * from "./chat/zvi-dessins"; export { lirePerso } from "./chat/zvi";', resolveDir: path.join(__dirname, '../prototype'), loader: 'ts' },
      bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic' });
    const m = { exports: {} };
    new Function('module', 'exports', 'require', js.outputFiles[0].text)(m, m.exports, require);
    const images = new Map([...m.exports.DESSINS.matchAll(/# (\S+ \S+)\n([^#]+)/g)].map(([, k, d]) => [k, d.trimEnd()]));
    for (const forme of ['original', 'chat', 'chien', 'dauphin']) {
      const poses = ['calme', 'content', 'pense', 'alerte', 'dort'].map(p => images.get(`${forme} ${p}`));
      assert.ok(poses.every(Boolean), forme);
      assert.equal(new Set(poses).size, 5);
    }
    for (const [k, d] of images) {
      assert.match(d, /^[.xswknptvbg\n]+$/, k);
      assert.ok(Math.max(...d.split('\n').map(l => l.length)) <= 21, `${k} trop large`);
    }
    assert.deepEqual(m.exports.lirePerso({ forme: 'licorne', couleur: 'constructor', nom: '   ', muet: 'oui' }), { forme: 'original', couleur: 'menthe', nom: 'Zvi', muet: false });
    assert.equal(m.exports.lirePerso({ nom: 'x'.repeat(50) }).nom.length, 16);
  };

  // Choix : enregistré sur le compte et retrouvé au rechargement ; une couleur choisie survit au changement de forme.
  const choix = async () => {
    const page = await open('choix');
    assert.equal((await etat(page)).forme, 'original');
    await page.click('.chat-ia-launch');
    const b = name => page.locator('#renzvi-chat-perso').getByRole('button', { name, exact: true });
    await page.getByRole('button', { name: 'Personnaliser le chat' }).click();
    await b('Chat').click();
    assert.equal(await b('Pêche').getAttribute('aria-pressed'), 'true', 'la couleur suit la forme');
    await b('Rose').click();
    await b('Dauphin').click();
    assert.equal(await b('Rose').getAttribute('aria-pressed'), 'true', 'la couleur choisie reste');
    await page.getByLabel('Son nom').fill('Flipper');
    await page.keyboard.press('Enter');
    await b('Non').click();
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.deepEqual(srv.bac('plein', 'choix').rows.ecran.zvi, { forme: 'dauphin', couleur: 'rose', nom: 'Flipper', muet: true });
    await page.reload();
    await page.getByRole('button', { name: 'Ouvrir Flipper' }).waitFor();
    assert.equal((await etat(page)).forme, 'dauphin');
    await page.waitForTimeout(9500);
    assert.equal(await bulle(page).count(), 0, 'muet : aucun message');
  };

  // Messages : un seul, une action qui lance le minuteur, et Zvi dort pendant la session.
  const message = async () => {
    const page = await open('message', { forme: 'chien' });
    const avant = await page.locator('.chat-ia-launch').boundingBox();
    await bulle(page).waitFor({ timeout: 15000 });
    const petite = await bulle(page).evaluate(n => n.offsetWidth * n.offsetHeight);
    await page.locator('.chat-ia-rappel[data-etat=parle]').waitFor();
    await page.locator('.chat-ia-launch .zvi[data-expression=speaking] .zvi-bouche').waitFor({ state: 'attached' });
    const reste = () => page.evaluate(() => [...(CSS.highlights.get('zvi-a-venir') ?? [])][0]?.toString().length ?? 0);
    const r1 = await reste();
    await page.waitForFunction(r => ([...(CSS.highlights.get('zvi-a-venir') ?? [])][0]?.toString().length ?? 0) < r - 5, r1);
    await page.locator('.chat-ia-rappel[data-etat=fini]').waitFor();
    assert.equal(await reste(), 0, 'toute la phrase est écrite');
    assert.equal(await page.locator('.chat-ia-launch .zvi-bouche').count(), 0, 'il se tait à la fin');
    assert.ok(await bulle(page).evaluate(n => n.offsetWidth * n.offsetHeight) > petite * 3, 'la bulle grandit avec la phrase');
    assert.match(await bulle(page).textContent(), /« Partiel de droit civil », c’est dans 12 jours/);
    await bulle(page).getByRole('button', { name: 'Lancer 25 min' }).click();
    await page.waitForFunction(() => window.renzviMinuteurLive().state === 'run');
    await page.locator('.chat-ia-launch .zvi[data-pose=dort]').waitFor();
    await bulle(page).waitFor({ state: 'detached' });
    assert.deepEqual(await page.locator('.chat-ia-launch').boundingBox(), avant, 'le bouton ne bouge pas');
    const svg = await page.locator('.chat-ia-launch svg').boundingBox();
    assert.ok(svg.x + svg.width <= 1440, 'la pose la plus large reste à l’écran');
    await page.evaluate(() => window.renzviMinuteurLive().reset());
    await page.locator('.chat-ia-launch .zvi[data-pose=calme]').waitFor();
    assert.equal(await page.evaluate(() => window.renzviZviRappel()), null, 'pas de deuxième message dans l’heure');
  };

  // Téléphone, données abîmées : Zvi d'origine, bulle entière à l'écran, au-dessus de lui.
  const telephone = async () => {
    const page = await open('tel', 'abime', { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });
    assert.equal((await etat(page)).forme, 'original');
    await bulle(page).waitFor({ timeout: 15000 });
    await page.locator('.chat-ia-rappel[data-etat=fini]').waitFor();
    await page.waitForTimeout(400);
    const r = await bulle(page).boundingBox(), z = await page.locator('.chat-ia-launch').boundingBox();
    assert.ok(r.x >= 0 && r.x + r.width <= 320 && r.y + r.height <= z.y, JSON.stringify({ r, z }));
    await bulle(page).getByRole('button', { name: 'Plus tard' }).tap();
    await bulle(page).waitFor({ state: 'detached' });
  };

  // Mouvement réduit : la phrase entière et les boutons tout de suite.
  const reduit = async () => {
    const page = await open('reduit', { forme: 'dauphin' }, { reducedMotion: 'reduce' });
    await bulle(page).waitFor({ timeout: 15000 });
    assert.equal(await bulle(page).getAttribute('data-etat'), 'fini');
    await bulle(page).getByRole('button', { name: 'Plus tard' }).click();
    assert.equal(await bulle(page).count(), 0);
  };

  await Promise.all([dessins(), choix(), message(), telephone(), reduit()]);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('zvi-idle OK');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
