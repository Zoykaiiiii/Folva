// Widget Bannière (site/dash/banniere.js) dans un vrai Chromium, sur le serveur de démo : poser, plusieurs exemplaires, image, mots,
// lettres, cadrage, photo à soi, rechargement, suppression, tous les styles, téléphone. Lancement : NODE_PATH=~/pw/node_modules node tests/banniere.check.cjs [dossier de captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const { BANNIERE: B } = require('../site/dash/banniere.js');
const OU = process.argv[2];

assert.equal(B.lire(undefined, 1).image, B.IMAGES[1].id, 'chaque exemplaire commence avec une autre image');
assert.deepEqual(B.lire({ image: 'x', mots: 3, lettre: 'y', cadre: 400 }), { image: B.IMAGES[0].id, lettre: 'serif', cadre: 50 }, 'donnée abîmée : valeurs de départ');
assert.equal(B.lire({ mots: 'a'.repeat(190) }).mots.length, B.MOTS_MAX);

assert.equal(B.lire({ image: 'papier-creme' }).lettre, 'livre', 'sur papier, la lettre de livre');

(async () => {
  const srv = await start(), browser = await chromium.launch(), erreurs = [];
  const ouvrir = async (nom, mets, { look = { modele: 'glass', theme: 'dark' }, plan = 'pro', viewport = { width: 1440, height: 900 } } = {}) => {
    const db = srv.bac('plein', nom), ids = Object.keys(mets);
    db.abonnement = plan === 'gratuit' ? null : { plan, statut: 'actif', fin: null };
    for (const id of ids) if (mets[id][4]) db.rows[id] = mets[id][4];
    db.rows.ecran = { ...db.rows.ecran, look, bonjour: false, widgets: ids, where: Object.fromEntries(ids.map(i => [i, 'study'])), pages: [{ id: 'study', name: 'Study', wall: 'lagune' }],
      vues: { v: 1, page: {}, places: { pages: { study: { n: 1, g: 2, k: 'dessin2', d: Object.fromEntries(ids.map(i => [i, { p: 0, c: mets[i][0], r: mets[i][1], w: mets[i][2], h: mets[i][3] }])) } } } } };
    const ctx = await browser.newContext({ viewport }), page = await ctx.newPage();
    page.on('pageerror', e => erreurs.push(`${nom} : ${e.message}`));
    const charger = async () => { await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${nom}&pages=1`, { waitUntil: 'domcontentloaded' }); if (ids.length) await page.waitForSelector(`[data-instance="${ids[0]}"]`); await page.waitForTimeout(900); };
    await charger();
    const enBase = async (test, quoi, id = 'banniere') => { for (let i = 0; i < 60; i++) { if (test(db.rows[id])) return; await page.waitForTimeout(100); } assert.fail(`${quoi} — ${JSON.stringify(db.rows[id])}`); };
    return { page, db, charger, enBase, fermer: () => ctx.close() };
  };
  const capture = (page, nom) => OU && page.screenshot({ path: `${OU}/ban-${nom}.png` });
  const mur = { banniere: [0, 0, 8, 5], 'banniere--2': [8, 0, 4, 12], 'banniere--3': [0, 5, 4, 7], 'banniere--4': [4, 5, 2, 3], minuteur: [4, 8, 4, 4] };
  try {
    await Promise.all([
      (async () => { // poser depuis la galerie, puis une deuxième
        const { page, db, fermer } = await ouvrir('banpose', {});
        await page.click('#open-add');
        await page.waitForSelector('#add-dialog[open]');
        await page.fill('#cat-search', 'photo');
        const tuile = page.locator('.cat-tuile:has([data-widget=banniere])');
        await tuile.locator('.cat-item').click();
        await tuile.locator('.cat-encore').click();
        assert.equal(await page.locator('#board [data-widget=banniere]').count(), 2);
        const src = await page.locator('#board .ban-face img').evaluateAll(l => l.map(i => i.getAttribute('src')));
        assert.notEqual(src[0], src[1], 'deux bannières, deux images');
        for (let i = 0; i < 40 && !db.rows.ecran.widgets.includes('banniere--2'); i++) await page.waitForTimeout(100);
        assert.ok(db.rows.ecran.widgets.includes('banniere--2'));
        await fermer();
      })(),
      (async () => { // régler, recharger, photo à soi, la supprimer
        const { page, db, charger, enBase, fermer } = await ouvrir('banregle', mur);
        const carte = page.locator('[data-instance=banniere]'), face = carte.locator('.ban-face');
        await capture(page, 'pc');
        await face.click();
        await page.waitForSelector('[data-instance=banniere].zoomed');
        await carte.getByRole('button', { name: 'Ville la nuit' }).click();
        await carte.getByLabel('Tes mots').fill('Respire un peu');
        await carte.getByRole('button', { name: 'Pixel' }).click();
        await carte.getByLabel('Cadrage').fill('20');
        await enBase(d => d?.image === 'minuit-1' && d.mots === 'Respire un peu' && d.lettre === 'pixel' && d.cadre === 20, 'réglages enregistrés');
        await page.waitForTimeout(700);
        await capture(page, 'ouvert');
        const jpg = Buffer.from(await page.evaluate(async () => { const c = Object.assign(document.createElement('canvas'), { width: 2400, height: 1200 }), g = c.getContext('2d'); g.fillStyle = '#1c8f4d'; g.fillRect(0, 0, 2400, 1200); return [...new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer())]; }));
        await carte.locator('input[type=file]').setInputFiles({ name: 'moi.png', mimeType: 'image/png', buffer: jpg });
        await enBase(d => d?.image === 'perso', 'photo choisie');
        assert.equal(db.rows.banniere.mots, 'Respire un peu', 'les mots restent');
        const fichier = db.files.get('bannieres/demo-plein-banregle/banniere.jpg');
        assert.equal(fichier?.type, 'image/jpeg', 'photo réduite, rangée au nom de la carte');
        await charger();
        await page.waitForFunction(() => document.querySelector('[data-instance=banniere] .ban-face img')?.src.startsWith('blob:'));
        assert.equal(await face.locator('.ban-mots').textContent(), 'Respire un peu');
        await face.click();
        await carte.getByRole('button', { name: 'Supprimer ma photo' }).click();
        await enBase(d => d?.image !== 'perso', 'retour à une image');
        assert.equal(db.files.has('bannieres/demo-plein-banregle/banniere.jpg'), false, 'fichier effacé');
        await carte.getByLabel('Tes mots').fill('');
        await enBase(d => d?.mots === '', 'sans mots');
        assert.equal(await carte.locator('.ban-face .ban-mots').evaluate(n => n.hidden), true);
        // Une citation sur papier, sur deux lignes : encre sombre, rien ne sort de la carte.
        await carte.getByRole('button', { name: 'Papier crème' }).click();
        await carte.getByLabel('Tes mots').fill('Money is a tool,\nnot the goal.');
        await enBase(d => d?.image === 'papier-creme' && d.lettre === 'livre' && d.mots.includes('\n'), 'citation');
        assert.equal(await carte.locator('.ban-vue .ban-mots').evaluate(n => getComputedStyle(n).color), 'rgb(29, 27, 24)');
        await carte.getByLabel('Tes mots').fill('');
        assert.equal(await carte.locator('.ban-face .ban-mots').evaluate(n => n.hidden), true);
        await fermer();
      })(),
      (async () => { // téléphone : la carte et les réglages tiennent en largeur
        const { page, fermer } = await ouvrir('bantel', { banniere: [0, 0, 8, 5], minuteur: [4, 8, 4, 4] }, { viewport: { width: 390, height: 844 } });
        await capture(page, 'tel');
        await page.locator('[data-instance=banniere] .ban-face').click();
        await page.waitForTimeout(900);
        await capture(page, 'tel-ouvert');
        assert.ok(await page.locator('[data-instance=banniere] .body').evaluate(n => n.scrollWidth <= n.clientWidth + 1), 'rien ne dépasse');
        await fermer();
      })(),
      (async () => { // Gratuit : cadenas, pas d'image
        const { page, fermer } = await ouvrir('bangratuit', { banniere: [0, 0, 4, 6] }, { plan: 'gratuit' });
        await page.waitForSelector('[data-instance=banniere][data-verrou]');
        assert.ok(await page.getByRole('button', { name: 'Débloquer Bannière avec Pro' }).isVisible());
        await fermer();
      })(),
    ]);
    // L'image couvre toute la carte et les mots restent dedans, dans chaque style.
    const styles = ['pixel', 'glow', 'minimal', 'nuit', 'trait', 'masse'];
    for (let i = 0; i < styles.length; i += 4) await Promise.all(styles.slice(i, i + 4).map(async modele => {
      const { page, fermer } = await ouvrir(`ban${modele}`, mur, { look: { modele, theme: 'light' } });
      const pbs = await page.evaluate(() => [...document.querySelectorAll('#board [data-widget=banniere]')].flatMap(b => { const R = b.getBoundingClientRect(), t = b.querySelector('.ban-face .ban-toile')?.getBoundingClientRect(), m = b.querySelector('.ban-face .ban-mots'), s = m.hidden ? null : m.firstChild.getBoundingClientRect(), l = []; if (!t || R.width - t.width > 8 || R.height - t.height > 8) l.push(`${b.dataset.instance} image ${Math.round(t?.width)}×${Math.round(t?.height)} dans ${Math.round(R.width)}×${Math.round(R.height)}`); if (s && (s.top < R.top || s.right > R.right + 1)) l.push(`${b.dataset.instance} mots dehors`); return l; }));
      assert.deepEqual(pbs, [], modele);
      await capture(page, modele);
      await fermer();
    }));
    assert.deepEqual(erreurs, []);
    console.log('banniere : OK');
  } finally { await browser.close(); await srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
