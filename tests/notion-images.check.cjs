// Notes, pages Notion pleines d'images : tout part en même temps, rien n'est retéléchargé, aucune adresse périmée n'est demandée.
// NODE_PATH=~/pw/node_modules node tests/notion-images.check.cjs   (CAPTURE=dossier pour garder des captures)
const assert = require('node:assert/strict'), { chromium } = require('playwright'), { start } = require('./brut.cjs');
const HOTE = 'https://prod-files-secure.s3.us-west-2.amazonaws.com', N = 12;
const svg = i => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600"><rect width="1200" height="600" fill="hsl(${i * 30} 60% 55%)"/><text x="60" y="330" font-size="120" fill="#fff">Image ${i}</text></svg>`;
let signature = 0, age = 0; // age : minutes depuis la signature
const signe = nom => `${HOTE}/${nom}?X-Amz-Date=${new Date(Date.now() - age * 60000).toISOString().replace(/[-:]|\.\d+/g, '')}&X-Amz-Expires=3600&X-Amz-Signature=s${signature}`;
const lire = () => { signature++; return { id: 'p1', nom: 'Moodboard', url: 'https://www.notion.so/p1', icone: null, couverture: signe('couv'), blocs: [
  { id: 't0', t: 'paragraph', r: [{ x: 'Mes images' }], m: 1 },
  ...Array.from({ length: N }, (_, i) => ({ id: `i${i}`, t: 'image', u: signe(`img${i}`), r: [] })),
  { id: 'ko', t: 'image', u: signe('illisible'), r: [] }, { id: 'faux', t: 'image', u: 'pas une adresse', r: [] }, { id: 't1', t: 'paragraph', r: [{ x: 'Fin' }], m: 1 }] }; };

(async () => {
  const srv = await start(), nav = await chromium.launch(), erreurs = [];
  try {
    const b = srv.bac('plein', 'notionimages');
    b.abonnement = { plan: 'worker', statut: 'actif', fin: null };
    b.rows.ecran = { ...b.rows.ecran, widgets: ['notes'], where: { notes: 'study' }, pages: [{ id: 'study', name: 'Study' }] };
    b.rows.notes = { text: '', pages: [{ p: 'p1', nom: 'Moodboard' }] };
    const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR' }), page = await ctx.newPage();
    page.on('pageerror', e => erreurs.push(e.message));
    let demandes = [], pause = 0;
    await page.route(`${HOTE}/**`, async r => {
      const u = new URL(r.request().url()), nom = u.pathname.slice(1);
      demandes.push({ nom, s: u.searchParams.get('X-Amz-Signature'), t: Date.now() });
      if (nom === 'illisible') return r.fulfill({ status: 404 });
      await new Promise(ok => setTimeout(ok, 150 + (parseInt(nom.slice(3)) || 0) * 60)); // chacune finit à son heure
      await r.fulfill({ contentType: 'image/svg+xml', headers: { 'cache-control': 'no-store' }, body: svg(parseInt(nom.slice(3)) || 0) });
    });
    await page.route('**/functions/v1/notion', async r => {
      const q = JSON.parse(r.request().postData());
      if (q.action === 'lire') await new Promise(ok => setTimeout(ok, pause));
      await r.fulfill({ json: q.action === 'lire' ? { status: 'ok', page: lire() } : { status: 'ok', id: 'neuf' } });
    });
    const w = page.locator('#board [data-widget=notes]'), vue = w.locator('.nn-page');
    const agrandir = () => w.getByRole('button', { name: 'Agrandir Notes' }).click();
    const visibles = () => page.evaluate(() => [...document.querySelectorAll('#board [data-widget=notes] .nn-main .nn-image img')].filter(i => !i.classList.contains('nn-attend')).length);
    const cadre = nom => process.env.CAPTURE && page.screenshot({ path: `${process.env.CAPTURE}/${nom}.png` });
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=notionimages`);
    await vue.getByText('Mes images').waitFor();
    await agrandir();

    // Toutes demandées sans défiler, puis montrées ensemble : jamais une partie seulement.
    const vus = new Set();
    for (let i = 0; i < 80 && !vus.has(N); i++) { vus.add(await visibles()); if (i === 3) await cadre('images-attente'); await page.waitForTimeout(40); }
    assert.ok(vus.has(N), `toutes visibles : ${[...vus]}`);
    assert.ok([...vus].every(n => n === N || n <= 2), `ensemble, pas une par une : ${[...vus]}`); // 1 ou 2 : déjà chargées dans la carte fermée
    await vue.getByRole('link', { name: /^Image/ }).waitFor(); // l'image illisible devient un lien
    await cadre('images-pretes');

    // Relire la page (adresses toutes neuves) et ajouter une ligne : aucune image redemandée.
    demandes = [];
    await vue.locator('.nn-t[data-bloc=t0]').click(); await page.keyboard.press('End'); await page.keyboard.press('Enter');
    await vue.locator('.nn-t[data-bloc=neuf]').waitFor();
    await page.waitForTimeout(1200); // la ligne est partie vers Notion
    await page.evaluate(() => { document.activeElement.blur(); const d = Date.now; Date.now = () => d() + 120000; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForFunction(() => !document.querySelector('.nn-attente')); await page.waitForTimeout(500);
    assert.ok(signature >= 2, 'la page a bien été relue');
    assert.deepEqual(demandes.filter(d => d.nom !== 'illisible'), []); assert.equal(await visibles(), N);

    // Rouvrir le lendemain : adresses gardées périmées. On ne les demande pas, la place est déjà prise, puis les neuves arrivent.
    await page.evaluate(() => { for (const k of Object.keys(localStorage).filter(k => k.startsWith('flowzvi:notes-page:'))) localStorage.setItem(k, localStorage.getItem(k).replace(/X-Amz-Date=\d+T/g, 'X-Amz-Date=20200101T').replace(/Signature=s\d+/g, 'Signature=vieille')); });
    demandes = []; pause = 1500;
    await page.reload(); await vue.getByText('Mes images').waitFor(); await agrandir();
    const hauteur = () => vue.locator('[data-b=i5] img').evaluate(i => i.offsetHeight);
    const avant = await hauteur(); assert.ok(avant > 200, `place réservée : ${avant}`);
    await page.waitForFunction(n => [...document.querySelectorAll('.nn-main .nn-image img')].filter(i => i.naturalWidth && !i.classList.contains('nn-attend')).length === n, N);
    assert.equal(await hauteur(), avant, 'le texte ne saute pas');
    assert.ok(!demandes.some(d => d.s === 'vieille'), 'aucune adresse périmée demandée');
    assert.deepEqual(erreurs, []);
    console.log('OK');
  } finally { await nav.close(); await srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
