// Un fond par écran (site/dashboard.html) dans un vrai Chromium, sur le serveur de démo : pareil partout, puis ordinateur et téléphone,
// photos à soi, cadrage, rotation, rechargement, retour à un seul fond. Lancement : NODE_PATH=~/pw/node_modules node tests/fond-ecran.check.cjs [dossier de captures]
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const OU = process.argv[2];
const PC = { width: 1440, height: 900 }, TEL = { width: 390, height: 844 };
const image = nom => path.join(__dirname, '../site/assets', nom);

(async () => {
  const srv = await start(), browser = await chromium.launch(), erreurs = [];
  const ouvrir = async (nom, { viewport = PC, pages, ecran = {}, avant } = {}) => {
    const db = srv.bac('plein', nom);
    db.abonnement = { plan: 'pro', statut: 'actif', fin: null };
    db.rows.ecran = { ...db.rows.ecran, wallpaper: 'lagune', pages: pages ?? [{ id: 'study', name: 'Study', wall: 'lagune' }], ...ecran };
    avant?.(db);
    const ctx = await browser.newContext({ viewport }), page = await ctx.newPage(), lus = [];
    page.on('pageerror', e => erreurs.push(`${nom} : ${e.message}`));
    page.on('request', r => { const m = r.method() === 'GET' && r.url().match(/fond(-telephone)?\.jpg/); if (m) lus.push(m[0]); });
    const charger = async () => { await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${nom}&pages=1`, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#app:not([hidden])'); };
    await charger();
    const fond = () => page.evaluate(() => { const l = [...document.querySelectorAll('#wall i')].at(-1); return { src: l?.dataset.src ?? '', pos: l ? getComputedStyle(l).backgroundPosition : '' }; });
    const attendre = async (test, quoi) => { let v; for (let i = 0; i < 80; i++) { if (test(v = await fond(), db.rows.ecran)) return v; await page.waitForTimeout(100); } assert.fail(`${nom}, ${quoi} — ${JSON.stringify([v, db.rows.ecran.pages, db.rows.ecran.look])}`); };
    const regler = async () => { await page.evaluate(() => document.getElementById('open-custom').click()); await page.waitForSelector('#wall-slot .ecrans'); };
    const clic = texte => page.locator('#wall-slot .ecrans button', { hasText: texte }).click();
    return { page, db, lus, charger, fond, attendre, regler, clic, fermer: () => ctx.close() };
  };
  const capture = (t, nom) => OU && t.page.screenshot({ path: `${OU}/fond-${nom}.png` });
  const cle = (nom, f) => `fonds/demo-plein-${nom}/${f}`;
  try {
    await Promise.all([
      (async () => { // sans réglage : un seul fond, comme avant, même choisi sur téléphone
        const t = await ouvrir('fondseul', { viewport: TEL });
        await t.regler();
        assert.equal(await t.page.locator('#wall-slot .ecran-apercu').isVisible(), false);
        await t.page.click('#wall-slot .tile[data-wall=aube]');
        await t.attendre((f, e) => f.src.includes('aube') && e.pages[0].wall === 'aube' && !e.pages[0].wallTel, 'un seul fond');
        await t.fermer();
      })(),
      (async () => { // un par écran : deux photos, cadrage, rotation, rechargement, retour
        const t = await ouvrir('fonddeux'), { page, db } = t;
        await t.regler();
        await t.clic('Un par écran');
        await t.attendre((f, e) => e.pages[0].wallTel === 'lagune', 'le téléphone part du même fond');
        await page.setInputFiles('#wall-slot input[accept="image/*"]', image('banniere-cosmos-2.jpg'));
        await t.attendre((f, e) => f.src.startsWith('blob:') && e.pages[0].wall === 'perso' && e.pages[0].wallTel === 'lagune', 'photo ordinateur');
        const avant = (await t.fond()).src;
        await t.clic('Téléphone');
        assert.equal(await page.locator('#wall-slot .tile[data-wall=video]').isVisible(), false);
        await page.setInputFiles('#wall-slot input[accept="image/*"]', image('banniere-cosmos-1.jpg'));
        await t.attendre((f, e) => e.pages[0].wallTel === 'perso-tel', 'photo téléphone');
        assert.equal((await t.fond()).src, avant, "l'ordinateur ne bouge pas");
        assert.ok(db.files.has(cle('fonddeux', 'fond.jpg')) && db.files.has(cle('fonddeux', 'fond-telephone.jpg')));
        const curseur = page.locator('#wall-slot .ecrans [role=slider]');
        await curseur.focus();
        for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
        await t.attendre((f, e) => e.look.cadreTel > 50 && (e.look.cadre ?? 50) === 50, 'cadrage du téléphone seul');
        await capture(t, 'reglage');
        const cadreTel = db.rows.ecran.look.cadreTel;
        await page.setViewportSize(TEL);
        const tourne = await t.attendre(f => f.src !== avant && f.src.startsWith('blob:'), 'écran en hauteur');
        assert.equal(tourne.pos.split(' ')[0], `${cadreTel}%`);
        await t.charger();
        await t.attendre(f => f.src.startsWith('blob:') && f.pos.startsWith(`${cadreTel}%`), 'gardé après rechargement');
        await page.setViewportSize(PC);
        await t.attendre(f => f.src.startsWith('blob:') && f.pos.startsWith('50%'), 'retour en largeur');
        await t.regler();
        await t.clic('Pareil partout');
        await t.attendre((f, e) => e.pages[0].wall === 'perso' && !e.pages[0].wallTel, 'pareil partout');
        for (let i = 0; i < 30 && db.files.has(cle('fonddeux', 'fond-telephone.jpg')); i++) await page.waitForTimeout(100);
        assert.ok(!db.files.has(cle('fonddeux', 'fond-telephone.jpg')) && db.files.has(cle('fonddeux', 'fond.jpg')), 'seule la photo du téléphone est effacée');
        await t.fermer();
      })(),
      (async () => { // un téléphone ne charge que sa photo ; chaque mode garde son réglage
        const photo = { type: 'image/jpeg', data: fs.readFileSync(image('banniere-cosmos-1.jpg')) };
        const t = await ouvrir('fondmodes', { viewport: TEL, pages: [{ id: 'study', name: 'Study', wall: 'perso', wallTel: 'perso-tel' }, { id: 'chill', name: 'Chill', wall: 'braise' }],
          avant: db => { db.files.set(cle('fondmodes', 'fond.jpg'), photo); db.files.set(cle('fondmodes', 'fond-telephone.jpg'), photo); } });
        await t.attendre(f => f.src.startsWith('blob:'), 'photo du téléphone');
        assert.deepEqual(t.lus, ['fond-telephone.jpg']);
        await t.regler();
        await capture(t, 'reglage-tel');
        await t.fermer();
      })(),
      (async () => { // donnée abîmée : ignorée
        const t = await ouvrir('fondabime', { viewport: TEL, pages: [{ id: 'study', name: 'Study', wall: 'lagune', wallTel: 'x"><' }], ecran: { look: { cadre: 900, cadreTel: 'a' } } });
        await t.attendre(f => f.src.includes('lagune'), 'repli sur le fond commun');
        await t.fermer();
      })(),
    ]);
    assert.deepEqual(erreurs, []);
    console.log('fond-ecran : ok');
  } finally { await browser.close(); await srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
