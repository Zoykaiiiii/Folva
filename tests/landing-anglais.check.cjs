// Accueil et page étudiante en anglais : les cartes et le film montrent le tableau anglais, toutes les images existent.
// Téléphone : la scène de Zvi garde sa taille quand la barre d'adresse se replie (elle tremblait), et suit une rotation.
// Lancement (landing sur :3210) : NODE_PATH=~/pw/node_modules node tests/landing-anglais.check.cjs
const assert = require('node:assert/strict'), { chromium } = require('playwright');
const BASE = process.env.URL_LP || 'http://localhost:3210';
(async () => {
  const b = await chromium.launch();
  await Promise.all([['en', ''], ['fr', ''], ['en', '/student-dashboard'], ['fr', '/tableau-de-bord-etudiant']].map(async ([lang, page]) => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(`${BASE}/${lang}${page}`, { timeout: 60000 });
    const adresses = await p.evaluate(() => [...document.querySelectorAll('img, .hv source')].map(x => x.getAttribute('src')).filter(s => /landing\/tour\/|hero-dynamique/.test(decodeURIComponent(s ?? ''))).map(s => decodeURIComponent(s)));
    assert.ok(adresses.length >= 6, `${lang}${page} : ${adresses.length} images`);
    for (const a of adresses) {
      assert.equal(/tour\/en\/|hero-dynamique-en/.test(a), lang === 'en', `${lang}${page} : ${a}`);
      if (!a.startsWith('/_next')) assert.equal((await p.request.fetch(BASE + a, { method: 'HEAD' })).status(), 200, a);
    }
    await p.context().close();
  }));
  const p = await b.newPage({ viewport: { width: 390, height: 664 } }); await p.goto(`${BASE}/en`);
  const taille = () => p.evaluate(() => ['.zs-scene', '.zs-piste'].map(s => document.querySelector(s).clientHeight));
  const redim = async (width, height) => { await p.setViewportSize({ width, height }); await p.waitForTimeout(250); };
  await p.waitForFunction(() => document.querySelector('.zs-scene').style.height);
  await redim(390, 700); assert.equal((await taille())[0], 700, 'loin de l’écran, la scène prend la hauteur du moment');
  await p.evaluate(() => scrollTo({ top: document.querySelector('.zs-piste').getBoundingClientRect().top + scrollY - 300, behavior: 'instant' })); await p.waitForTimeout(200);
  const avant = await taille(); for (const h of [716, 732, 748]) await redim(390, h);
  assert.deepEqual(await taille(), avant, 'la barre qui se replie ne change plus rien');
  await redim(748, 390); assert.equal((await taille())[0], 390, 'téléphone tourné');
  await redim(1200, 800); assert.equal((await taille())[0], 800, 'ordinateur : la feuille de style décide');
  console.log('landing-anglais : OK'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
