// Cours et Flashcards refaits (23 déc. 2026) : l'étagère, la page qu'on annote, les cartes faites par l'IA, la séance.
// Usage : NODE_PATH=<playwright> node tests/cours-flashcards.check.cjs [page|etagere|cartes]… (sans argument : tout)
const assert = require('node:assert');
const { chromium } = require('playwright');
const { server, makeDb, openBoard, card } = require('./etude-harness.cjs');

const T = ['La membrane\nLa membrane entoure la cellule. Elle choisit ce qui entre et ce qui sort.', 'Le noyau\nUne double membrane percée de pores entoure le noyau. Les pores laissent sortir l’ARN messager.\n\nIl contient l’ADN, enroulé autour de protéines appelées histones, et rangé en chromosomes. L’humain en possède 46.'];
function base(widgets) {
  const db = makeDb('plein'), c = db.courses[0];
  Object.assign(c, { chapters: T.map((t, i) => ({ id: `c${i}`, title: t.split('\n')[0], page: i, offset: 0 })), page_count: 2 });
  db.files[`cours/u1/${c.id}/texte.json`] = JSON.stringify({ v: 1, pages: T });
  db.rows.ecran = { wallpaper: 'lagune', done: true, bonjour: false, widgets: [...widgets, 'minuteur'], look: { modele: 'glass' } };
  db.rows.cahier = { course: c.id, at: { [c.id]: { chapter: 'c1', y: 0 } } };
  db.cards = []; db.marks = [];
  return { db, c };
}
const ouvrir = page => page.evaluate(() => document.querySelector('.widget[data-widget=cahier] .cahier-livre-open').click());
const attendre = async (page, dit, fn) => { for (let i = 0; i < 40; i++) { if (await fn()) return; await page.waitForTimeout(80); } assert.fail(dit); };
// Passe le feutre en main sur un mot du cours, à la souris.
async function passer(page, mot) {
  const lire = () => page.evaluate(m => { const n = [...document.querySelectorAll('.cahier-block')].find(b => b.textContent.includes(m)).firstChild, i = n.data.indexOf(m), q = document.createRange(); q.setStart(n, i); q.setEnd(n, i + m.length); const z = q.getClientRects()[0]; return [z.left, z.top + z.height / 2, z.right]; }, mot);
  // La page glisse encore à l'ouverture : on attend que le mot ne bouge plus.
  let r = await lire();
  for (let i = 0, calme = 0; i < 40 && calme < 3; i++) { await page.waitForTimeout(100); const n = await lire(); calme = String(n) === String(r) ? calme + 1 : 0; r = n; }
  await page.mouse.move(r[0] + 2, r[1]); await page.mouse.down(); await page.mouse.move(r[2] - 2, r[1], { steps: 4 }); await page.mouse.up();
}
const peints = page => page.evaluate(() => Object.fromEntries([...CSS.highlights].filter(([k]) => k.startsWith('carnet-')).map(([k, h]) => [k, [...h].map(String)])));

const PARTIES = {
  async page(open) {
    const { db, c } = base(['cahier', 'cartes']);
    db.cards.push(Object.assign(card('La cellule', 'Où est l’ADN ?'), { course_id: c.id }));
    const page = await open(db);
    await ouvrir(page);
    await page.locator('.etagere-livre').first().click();
    await page.locator('.cahier-block').first().waitFor();
    await page.waitForTimeout(1200); // la page finit d'arriver
    // Sans feutre en main : sélectionner propose tout le menu.
    const barre = page.locator('.carnet-bar');
    await passer(page, 'histones');
    await barre.waitFor();
    assert.equal(db.marks.length, 0, 'sélectionner n’enregistre rien');
    assert.deepEqual(await barre.locator('.carnet-tool:visible').allTextContents(), ['Gras', 'Souligner', 'Note', 'Copier', 'Expliquer']);
    await barre.getByRole('button', { name: 'Gras' }).click();
    await attendre(page, 'le gras est enregistré', () => db.marks[0]?.gras === true && !db.marks[0].surligne);
    await attendre(page, 'le gras est peint', async () => String((await peints(page))['carnet-gras']) === 'histones');
    await passer(page, 'histones');
    await barre.getByRole('button', { name: 'Surligner en jaune' }).click();
    await attendre(page, 'le jaune s’ajoute au gras', () => db.marks.length === 1 && db.marks[0].surligne && db.marks[0].gras && db.marks[0].color === 'jaune');
    await passer(page, 'histones');
    await barre.getByRole('button', { name: 'Gras' }).click();
    await attendre(page, 'le gras se retire', () => db.marks[0].gras === false && db.marks[0].surligne);
    // Un passage plus large d'une autre couleur remplace celui de dessous.
    await page.locator('.pap-stylo[data-stylo=rose]').click();
    await passer(page, 'appelées histones');
    await attendre(page, 'le rose remplace le jaune', () => db.marks.length === 1 && db.marks[0].color === 'rose' && db.marks[0].quote === 'appelées histones');
    // Caché, puis dévoilé d'un appui.
    await page.locator('.carnet-oeil').click();
    assert.deepEqual((await peints(page))['carnet-cache-rose'], ['appelées histones']);
    await page.waitForTimeout(200);
    const p = await page.evaluate(() => { const z = [...CSS.highlights.get('carnet-cache-rose')][0].getClientRects()[0]; return [z.left + 12, z.top + z.height / 2]; });
    await page.mouse.click(...p);
    await attendre(page, 'un appui dévoile', async () => (await peints(page))['carnet-rose']?.length === 1);
    await page.locator('.carnet-oeil').click();
    // Panne : rien n'est montré comme enregistré.
    db.failMarks = true;
    await page.locator('.pap-stylo[data-stylo=bleu]').click();
    await passer(page, 'chromosomes');
    await attendre(page, 'la panne est dite', async () => /Pas enregistré/.test(await page.locator('.carnet-status').textContent()));
    assert.equal((await peints(page))['carnet-bleu'], undefined);
    db.failMarks = false;
    await page.locator('.pap-stylo[data-stylo=gomme]').click();
    await passer(page, 'histones');
    await attendre(page, 'la gomme retire', () => db.marks.length === 0);
    // Feutre reposé : la sélection propose copier, noter…
    await page.locator('.pap-stylo[data-stylo=gomme]').click();
    await passer(page, 'chromosomes');
    await page.locator('.carnet-bar').waitFor();
    await page.locator('.carnet-bar').getByRole('button', { name: 'Ajouter une note' }).click();
    await page.locator('.carnet-draft textarea').fill('À apprendre');
    await page.getByRole('button', { name: 'Enregistrer la note' }).click();
    await attendre(page, 'la note est gardée', () => db.marks[0]?.note === 'À apprendre');
    await page.keyboard.press('Escape');
    // L'onglet Notes, puis un autre cours dans la colonne de gauche.
    await page.getByRole('button', { name: 'Notes (1)' }).click();
    assert.match(await page.locator('.carnet-pane').textContent(), /À apprendre/);
    await page.locator('.carnet-cours', { hasText: 'Fonctions' }).click();
    await attendre(page, 'l’autre cours, toujours dans Notes', async () => await page.locator('.carnet-name').textContent() === 'Fonctions' && /Aucune note/.test(await page.locator('.carnet-pane').textContent()));
    await page.locator('.carnet-cours', { hasText: 'La cellule' }).click();
    await page.locator('.carnet-onglet', { hasText: 'Texte' }).click();
    await page.locator('.carnet-chapter', { hasText: 'Le noyau' }).click();
    // Réviser : la vraie séance de Flashcards, puis retour au même endroit.
    await page.locator('.carnet-reviser').click();
    await page.locator('.carnet-sheet .fc-recto').waitFor();
    await page.keyboard.press('Escape');
    await attendre(page, 'la séance se ferme', async () => !await page.locator('.carnet-sheet').count());
    assert.equal(await page.locator('.carnet-chapter[aria-current]').textContent(), 'Le noyau');
    // Texte et page.
    await page.locator('.carnet-more-btn').click();
    await page.getByRole('button', { name: 'Texte et page' }).click();
    await page.getByRole('button', { name: 'Nuit' }).click();
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.cahier-view')).backgroundColor), 'rgb(27, 28, 31)');
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await page.locator('.etagere-livre').first().waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.body.classList.contains('cahier-lock')), false);
  },
  async etagere(open) {
    // « Mon espace Study » laisse sa place à Cours.
    const { db } = base(['etude', 'cartes']); db.rows.ecran.sizes = { etude: 'l' };
    let page = await open(db);
    assert.equal(await page.locator('.widget[data-widget=cahier]').count(), 1); assert.equal(await page.locator('.widget[data-widget=etude]').count(), 0);
    await ouvrir(page);
    await page.locator('.etagere-extrait').waitFor();
    assert.match(await page.locator('.etagere-extrait').textContent(), /^Une double membrane/);
    assert.equal(await page.locator('.etagere-livre').count(), 3);
    await page.locator('.etagere-cherche').fill('membr');
    assert.equal(await page.locator('.etagere-trouve').count(), 1);
    await page.locator('.etagere-trouve').click();
    await attendre(page, 'le chapitre trouvé s’ouvre', async () => await page.locator('.carnet-chapter[aria-current]').textContent() === 'La membrane');
    await page.close();
    // Aucun cours : l'étagère propose d'en poser un ; « Depuis un cours » y mène aussi.
    const vide = base(['cartes', 'cahier']); vide.db.courses = []; delete vide.db.rows.cahier;
    page = await open(vide.db);
    await page.evaluate(() => document.querySelector('.widget[data-widget=cartes] .zoom')?.click());
    await page.getByRole('button', { name: 'Ajouter un cours' }).click();
    await page.getByText('Pose ton premier cours ici').waitFor();
    await page.getByRole('button', { name: 'Coller un texte' }).click();
    await page.locator('.cahier-import-dialog input[type=text]').fill('Chimie');
    await page.locator('.cahier-paste').fill('Les atomes\nUn atome est fait d’un noyau et d’électrons.');
    await page.locator('.cahier-import-dialog button[type=submit]').click();
    await attendre(page, 'le cours importé s’ouvre', async () => await page.locator('.carnet-name').textContent() === 'Chimie');
    // Supprimer demande deux appuis, puis ramène à l'étagère.
    await page.locator('.carnet-more-btn').click();
    await page.locator('.carnet-menu .cahier-danger').click();
    assert.equal(vide.db.courses.length, 1);
    await page.locator('.carnet-menu .cahier-danger').click();
    await page.getByText('Pose ton premier cours ici').waitFor();
    assert.equal(vide.db.courses.length, 0);
  },
  async cartes(open) {
    // L'IA : on choisit un cours, elle fait les cartes, la séance démarre.
    const ia = base(['cartes', 'cahier']), zoom = p => p.evaluate(() => document.querySelector('.widget[data-widget=cartes] .zoom')?.click());
    let pia = await open(ia.db, true);
    await zoom(pia);
    assert.equal(await pia.getByRole('button', { name: /Nouvelle carte|^Importer$/ }).count(), 0, 'aucune création à la main');
    await pia.locator('.fc-tas-neuf', { hasText: 'La cellule' }).click();
    const creer = pia.locator('.fc-creer .pap-btn.fort');
    await attendre(pia, 'le coût est annoncé', async () => await creer.textContent() === 'Créer les cartes · 1 crédit');
    assert.deepEqual(await pia.locator('.fc-part').allTextContents(), ['Tout le cours', 'La membrane', 'Le noyau']);
    await pia.locator('.fc-part', { hasText: 'Le noyau' }).click();
    // Les cartes sont payées, mais pas rangées : la seconde fois ne coûte rien.
    ia.db.failCards = true;
    await creer.click();
    await pia.getByText('tu ne paieras pas deux fois').waitFor();
    ia.db.failCards = false;
    await creer.click();
    await pia.locator('.fc-recto').waitFor();
    assert.equal(ia.db.iaCalls.length, 1); assert.equal(ia.db.ia, 9);
    assert.ok(ia.db.cards.length >= 3 && ia.db.cards.every(k => k.kind === 'qa' && k.course_id === ia.c.id && k.src_page === 1 && k.back !== 'Inventée'), 'cartes liées au cours, aucune sans source');
    assert.equal(T[1].substr(ia.db.cards[0].src_offset, ia.db.cards[0].src_length), ia.db.cards[0].back);
    // Refus du serveur : dit clairement, rien n'est créé.
    const n = ia.db.cards.length;
    await pia.getByRole('button', { name: 'Gérer', exact: true }).click();
    await pia.getByRole('button', { name: 'Ajouter des cartes' }).click();
    ia.db.iaRefus = { ok: false, raison: 'solde_insuffisant', credits: 1, solde: 0 };
    await attendre(pia, 'prêt', async () => /crédit/.test(await creer.textContent()));
    await creer.click();
    await pia.getByText('Il te faut 1 crédit, tu en as 0.').waitFor();
    assert.equal(ia.db.cards.length, n);
    await pia.close();
    // Sans abonnement : la carte des plans, aucune demande envoyée.
    const libre = base(['cartes', 'cahier']);
    pia = await open(libre.db);
    await zoom(pia);
    await pia.locator('.fc-tas-neuf', { hasText: 'La cellule' }).click();
    await attendre(pia, 'prêt', async () => /crédit/.test(await pia.locator('.fc-creer .pap-btn.fort').textContent()));
    await pia.locator('.fc-creer .pap-btn.fort').click();
    await pia.locator('#paywall[open]').waitFor();
    assert.equal(libre.db.iaCalls, undefined);
    await pia.close();
    // Gratuit, essai pas encore utilisé : une création passe, sans la carte des plans.
    const essai = base(['cartes', 'cahier']);
    essai.db.iaEssai = true;
    pia = await open(essai.db);
    await zoom(pia);
    await pia.locator('.fc-tas-neuf', { hasText: 'La cellule' }).click();
    await pia.getByRole('button', { name: 'Créer 3 cartes pour essayer' }).click();
    await pia.locator('.fc-recto').waitFor();
    assert.equal(essai.db.iaCalls.length, 1);
    assert.equal(await pia.locator('#paywall[open]').count(), 0);
    // Une fois les cartes vues, la suite du cours est proposée avec Pro.
    while (await pia.locator('.fc-seance').count()) {
      const pile = await pia.locator('.fc-cote.su .fc-pile').innerHTML();
      await pia.locator('.fc-seance:not([data-dos]) .fc-voir').click();
      await pia.locator('.fc-seance[data-dos]').waitFor();
      await pia.getByRole('button', { name: 'Je savais' }).click();
      await attendre(pia, 'carte rangée', async () => !await pia.locator('.fc-cote.su .fc-pile').count() || await pia.locator('.fc-cote.su .fc-pile').innerHTML() !== pile);
    }
    if (process.env.PHOTO_FIN) await pia.screenshot({ path: process.env.PHOTO_FIN });
    await pia.getByRole('button', { name: 'Avoir toutes mes cartes' }).click();
    await pia.locator('#paywall[open]').waitFor();
    await pia.close();
    const { db, c } = base(['cartes', 'cahier']), hier = new Date(Date.now() - 864e5).toISOString();
    const k = Object.assign(card('Biologie', 'Où est l’ADN ?', hier), { back: 'Dans le noyau, enroulé en chromosomes.', course_id: c.id, src_page: 1, src_offset: T[1].indexOf('l’ADN'), src_length: 5 });
    db.cards.push(k);
    const page = await open(db);
    await page.evaluate(() => document.querySelector('.widget[data-widget=cartes] .zoom')?.click());
    await page.locator('.fc-tas').first().click();
    await page.locator('.fc-voir').click();
    await page.waitForTimeout(1500); // la carte finit de se retourner
    const m = page.locator('.fc-reponse .pap-mot', { hasText: 'noyau' }), b = await m.boundingBox(), avant = JSON.stringify([k.fsrs, k.due]);
    await page.mouse.move(b.x + 4, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width - 4, b.y + b.height / 2, { steps: 4 }); await page.mouse.up();
    await attendre(page, 'le trait est enregistré', () => k.holes.length === 1);
    assert.equal(k.back.slice(...k.holes[0]), 'noyau');
    await attendre(page, 'surligner ne remet pas le rythme à zéro', () => JSON.stringify([k.fsrs, k.due]) === avant);
    await page.locator('.fc-oeil').click();
    await page.locator('.fc-reponse .pap-cache').click();
    assert.equal(await page.locator('.fc-reponse .pap-cache').count(), 0, 'un appui dévoile');
    // De la carte à son passage dans le cours.
    await page.getByRole('button', { name: /Voir dans le cours|Revoir dans le cours/ }).click();
    await attendre(page, 'le cours s’ouvre au bon chapitre', async () => await page.locator('.carnet-chapter[aria-current]').textContent().catch(() => '') === 'Le noyau');
  },
};

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`, browser = await chromium.launch(), noms = process.argv.slice(2).filter(n => PARTIES[n]);
  let rate = 0;
  // L'une après l'autre : ensemble, le rendu sans carte graphique n'a plus assez d'images pour finir les animations.
  for (const nom of noms.length ? noms : Object.keys(PARTIES)) {
    const erreurs = [];
    try {
      await PARTIES[nom](async (db, labo = false) => {
        const { page } = await openBoard(browser, url, db, { labo, grid: false });
        page.setDefaultTimeout(6000);
        page.on('pageerror', e => erreurs.push(e.message));
        await page.waitForTimeout(900);
        return page;
      });
      assert.deepEqual(erreurs, []);
      console.log(`ok ${nom}`);
    } catch (e) { rate = 1; console.log(`ÉCHEC ${nom} :`, String(e.stack).split('\n').slice(0, 9).join('\n'), erreurs); }
  }
  await browser.close(); server.close();
  process.exitCode = rate;
})();
