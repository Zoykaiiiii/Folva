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
  const open = async (bac, zvi, opts = {}, prepare, horloge, avant) => {
    const db = srv.bac('plein', bac);
    if (zvi !== undefined) db.rows.ecran.zvi = zvi;
    prepare?.(db);
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    // Le bonjour du jour est déjà dit, sauf pour le test qui le regarde.
    if (bac !== 'accueil') await page.addInitScript(cle => {
      const j = new Date(Date.now() - 5 * 36e5).toLocaleDateString('sv');
      localStorage.setItem(cle, JSON.stringify({ accueil: j, rien: j, dernier: j }));
    }, `flowzvi:zvi-phrases:demo-plein-${bac}`);
    await avant?.(page);
    if (horloge) await page.clock.install();
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}&labo=1`);
    await page.waitForSelector('.chat-ia-launch .zvi');
    return page;
  };
  const etat = page => page.locator('.chat-ia-launch .zvi').evaluate(z => ({ ...z.dataset }));
  const bulle = page => page.locator('.chat-ia-rappel');
  // La bulle a fini de sortir et de se déplier (les points d'attente, eux, bougent sans fin).
  const posee = page => bulle(page).evaluate(async n => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await Promise.allSettled(n.getAnimations({ subtree: true }).filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished));
  });

  // Dessins : chaque forme a ses cinq poses, toutes différentes, et tient dans la place du bouton (21 cases de 4 px).
  const dessins = async () => {
    const js = await build({ stdin: { contents: 'export * from "./chat/zvi-dessins"; export { lirePerso, VIE } from "./chat/zvi";', resolveDir: path.join(__dirname, '../prototype'), loader: 'ts' },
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
    for (const [forme, plan] of Object.entries(m.exports.VIE)) for (const [image] of plan) assert.ok(images.has(`${forme} ${image}`), `${forme} ${image}`);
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

  // Au repos sur le tableau, chaque forme joue des images à elle, sans déplacer le bouton.
  const vie = async forme => {
    const page = await open(`vie${forme}`, { forme, muet: true });
    const avant = await page.locator('.chat-ia-launch').boundingBox();
    const attendues = { original: ['gauche', 'saut', 'salue'], chat: ['queue', 'leche', 'content'], chien: ['remue', 'langue', 'bond'], dauphin: ['nage', 'plouf', 'saut'] }[forme];
    // Un observateur note chaque image : certaines durent un dixième de seconde.
    await page.evaluate(attendues => new Promise((ok, non) => {
      const zvi = document.querySelector('.chat-ia-launch .zvi'), vues = new Set();
      new MutationObserver(() => { vues.add(zvi.dataset.image); if (attendues.every(i => vues.has(i))) ok(); }).observe(zvi, { attributeFilter: ['data-image'] });
      setTimeout(() => non(new Error(`images vues : ${[...vues]}`)), 25000);
    }), attendues);
    assert.deepEqual(await page.locator('.chat-ia-launch').boundingBox(), avant);
  };

  // Personne depuis deux minutes : il dort et garde ses messages ; un geste le réveille.
  const sommeil = async forme => {
    const page = await open(`dodo${forme}`, { forme, muet: true }, {}, undefined, true);
    await page.mouse.move(200, 200);
    await page.clock.runFor(110000);
    assert.equal((await etat(page)).pose, 'calme', 'pas trop tôt');
    await page.clock.runFor(15000);
    assert.equal((await etat(page)).pose, 'dort', forme);
    await page.mouse.move(300, 300);
    await page.locator('.chat-ia-launch .zvi[data-pose=calme]').waitFor();
  };

  // Messages : un seul, une action qui lance le minuteur, et Zvi dort pendant la session.
  const message = async () => {
    const page = await open('message', { forme: 'chien' });
    const avant = await page.locator('.chat-ia-launch').boundingBox();
    // La plus petite taille est relevée dans la page, dès l'apparition : mesurée d'ici, elle arriverait trop tard sur une machine chargée.
    await page.evaluate(() => new MutationObserver((_, o) => {
      const n = document.querySelector('.chat-ia-rappel');
      if (n) { window.petite = n.offsetWidth * n.offsetHeight; o.disconnect(); }
    }).observe(document.querySelector('.chat-ia-rappel-zone'), { childList: true, subtree: true }));
    await bulle(page).waitFor({ timeout: 15000 });
    const petite = await page.evaluate(() => window.petite);
    assert.ok(petite > 0, 'la bulle est vue dès sa sortie');
    await page.locator('.chat-ia-rappel[data-etat=parle]').waitFor();
    await page.locator('.chat-ia-launch .zvi[data-expression=speaking] .zvi-bouche').waitFor({ state: 'attached' });
    const reste = () => page.evaluate(() => [...(CSS.highlights.get('zvi-a-venir') ?? [])][0]?.toString().length ?? 0);
    const r1 = await reste();
    await page.waitForFunction(r => ([...(CSS.highlights.get('zvi-a-venir') ?? [])][0]?.toString().length ?? 0) < r - 5, r1);
    await page.locator('.chat-ia-rappel[data-etat=fini]').waitFor();
    assert.equal(await reste(), 0, 'toute la phrase est écrite');
    assert.equal(await page.locator('.chat-ia-launch .zvi-bouche').count(), 0, 'il se tait à la fin');
    await posee(page);
    const grande = await bulle(page).evaluate(n => n.offsetWidth * n.offsetHeight);
    assert.ok(grande > petite * 3, `la bulle grandit avec la phrase : ${petite} puis ${grande}`);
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

  // Révisions : les vraies cartes de la base arrivent jusqu'à la bulle ; répondre à une carte met le compte à jour.
  const revisions = async () => {
    const hier = new Date(Date.now() - 864e5).toISOString();
    const page = await open('revisions', { forme: 'chat' }, {}, db => { db.rows.taches = { items: [] }; db.rows.compte = { items: [] }; }, false, p =>
      p.route('**/rest/v1/study_cards*', r => r.fulfill({ json: ['a', 'b'].map(id => ({ id, deck: 'Droit', kind: 'qa', front: id, back: id, holes: [], version: 1, created_at: hier, fsrs: null, due: hier, last_reviewed_at: hier })) })));
    await bulle(page).waitFor({ timeout: 15000 });
    assert.match(await bulle(page).textContent(), /2 cartes à revoir aujourd’hui/);
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('flowzvi:zvi-rappels')) localStorage.removeItem(k);
      document.dispatchEvent(new CustomEvent('renzvi:reponse', { detail: { id: 'a', fields: { due: new Date(Date.now() + 9e8).toISOString(), last_reviewed_at: new Date().toISOString() } } }));
    });
    assert.match(await page.evaluate(() => window.renzviZviRappel().texte), /^1 carte à revoir/);
  };

  // Accueil : une phrase du personnage choisi, avant les rappels, une seule fois.
  const accueil = async () => {
    const { PHRASES_ZVI } = require('../site/dash/zvi-phrases.js');
    const page = await open('accueil', { forme: 'dauphin' });
    await bulle(page).waitFor({ timeout: 15000 });
    const texte = await bulle(page).locator('p').textContent();
    assert.ok(Object.values(PHRASES_ZVI.dauphin).flat().includes(texte), texte);
    assert.equal(await page.evaluate(() => window.renzviZviRappel()), null, 'il attend avant de parler des tâches');
  };

  // Téléphone, données abîmées : Zvi d'origine, bulle entière à l'écran, au-dessus de lui.
  const telephone = async () => {
    const page = await open('tel', 'abime', { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });
    assert.equal((await etat(page)).forme, 'original');
    await bulle(page).waitFor({ timeout: 15000 });
    await page.locator('.chat-ia-rappel[data-etat=fini]').waitFor();
    await posee(page);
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
    await page.waitForTimeout(1500);
    assert.equal((await etat(page)).image, 'calme', 'il reste immobile');
  };

  await Promise.all([dessins(), choix(), message(), telephone(), reduit()]);
  // À part : trop de pages à la fois fausse la mesure de la bulle.
  await Promise.all(['original', 'chat', 'chien', 'dauphin'].map(vie));
  await Promise.all(['original', 'chat', 'chien', 'dauphin'].map(sommeil));
  await Promise.all([revisions(), accueil()]);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('zvi-idle OK');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
