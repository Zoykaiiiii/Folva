// L'espace Cours refait (27 déc. 2026) : un cahier par matière, ses chapitres et leurs pages, l'ajout d'une page par photo ou
// par texte, la fiche de révision, les cartes et les notes de la page. L'IA est simulée par etude-harness.cjs.
// Usage : NODE_PATH=<playwright> [SHOTS=<dossier>] [STYLE=glass] [TEL=1] node tests/cours-matiere.check.cjs [rangement|photos|fiche|limites]…
const assert = require('node:assert');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { server, makeDb, openBoard, shot } = require('./etude-harness.cjs');
const STYLE = process.env.STYLE ?? 'glass', TEL = !!process.env.TEL, LANGUE = process.env.LANGUE ?? 'fr', nom = n => `${TEL ? 'tel' : 'pc'}-${STYLE}-${n}`;

const T = [
  '# La membrane\n\nLa membrane entoure la cellule. Elle choisit ce qui entre et ce qui sort.',
  '# Le noyau\n\nLe noyau contient l’ADN et commande l’activité de la cellule. Une double membrane percée de pores l’entoure : l’enveloppe nucléaire.\n\nL’ADN est enroulé autour de protéines appelées histones. L’ensemble forme la chromatine.\n\nAvant la division, la chromatine se condense en chromosomes. C’est le même ADN, sous une autre forme. Une cellule humaine compte 46 chromosomes.',
];
const SCHEMA = `data:image/jpeg;base64,${fs.readFileSync(`${__dirname}/../site/study/cahier-photo-fr-2.jpg`).toString('base64')}`;
const src = (t, s) => ({ citation: s, debut: t.indexOf(s), longueur: s.length });
const FICHE = {
  idee: { texte: 'Le noyau contient l’ADN et commande la cellule.', mots: ['contient l’ADN', 'commande la cellule'], source: src(T[1], 'contient l’ADN') },
  definitions: [{ mot: 'Chromatine', sens: 'L’ADN enroulé autour de protéines.' }, { mot: 'Histones', sens: 'Les protéines où l’ADN s’enroule.' }, { mot: 'Enveloppe nucléaire', sens: 'Une double membrane percée de pores.' }],
  chiffre: { valeur: '46', texte: 'chromosomes dans une cellule humaine' },
  piege: { texte: 'La chromatine et les chromosomes, c’est le même ADN.', mots: ['chromatine', 'le même ADN'] },
  passages: [['contient l’ADN', 'vert'], ['l’enveloppe nucléaire', 'jaune'], ['histones', 'jaune'], ['le même ADN', 'bleu'], ['46 chromosomes', 'rose']].map(([m, couleur]) => ({ debut: T[1].indexOf(m), longueur: m.length, couleur })),
};
const PHOTOS = [
  { titre: 'Les éruptions', texte: '# Les éruptions\n\nUne éruption est effusive ou explosive. La lave fluide coule, la lave visqueuse explose.', doutes: [{ lu: 'visqueuse', propositions: ['visqueuse', 'vigoureuse'] }], schemas: [{ cadre: [150, 60, 600, 940] }] },
  { titre: 'Les séismes', texte: 'Une faille est une cassure de la roche.', doutes: [], schemas: [] },
];
function base({ plan = 'pro' } = {}) {
  const db = makeDb('plein'), c = db.courses[0];
  Object.assign(c, { subject: 'SVT', title: 'L’ADN', kind: 'texte', chapters: T.map((t, i) => ({ id: `c${i}`, title: t.split('\n')[0].slice(2), page: i, offset: 0 })), page_count: 2, text_chars: T.join('').length });
  db.files[`cours/u1/${c.id}/texte.json`] = JSON.stringify({ v: 1, pages: T, images: [{ page: 1, offset: 12, src: SCHEMA, width: 540, height: 800 }] });
  db.rows.ecran = { wallpaper: 'lagune', done: true, bonjour: false, widgets: ['cahier', 'cartes', 'minuteur'], look: { modele: STYLE } };
  db.rows.cahier = { course: c.id, at: { [c.id]: { chapter: 'c1', y: 0 } } };
  db.cards = []; db.marks = []; db.plan = plan;
  db.iaResultats = { fiche: FICHE, photo: PHOTOS };
  return { db, c };
}
const texteDe = (db, c) => JSON.parse(String(db.files[`cours/u1/${c.id}/texte.json`]));
const attendre = async (page, dit, fn) => { for (let i = 0; i < 60; i++) { if (await fn()) return; await page.waitForTimeout(80); } assert.fail(dit); };
const etagere = async page => { await page.evaluate(() => document.querySelector('.widget[data-widget=cahier] .cahier-livre-open').click()); await page.locator('.etagere-livre').first().waitFor(); await page.waitForTimeout(700); };
const ouvert = p => p.locator('.carnet-page-btn').textContent();
const deborde = page => page.evaluate(() => { const b = document.querySelector('.cahier-open'), w = innerWidth; return [...b.querySelectorAll('.carnet-top *,.carnet-pane *,.carnet-pied *,.cahier-text *')].filter(n => { if (n.closest('.matiere-pages,.ajout-matieres,.ajout-exemple,svg,table')) return false; const r = n.getBoundingClientRect(); return r.width && (r.right > w + 1 || r.left < -1); }).map(n => n.className || n.tagName).slice(0, 5); });
const vue = async (page, n) => { await page.waitForTimeout(500); assert.deepEqual(await deborde(page), [], `${n} : rien ne sort de l’écran`); await shot(page, nom(n)); };
async function selectionner(page, mot) {
  await page.evaluate(m => { const n = [...document.querySelectorAll('.cahier-block')].find(b => b.textContent.includes(m)).firstChild, i = n.data.indexOf(m), r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + m.length); getSelection().removeAllRanges(); getSelection().addRange(r); }, mot);
  await page.locator('.carnet-bar').waitFor();
}

const PARTIES = {
  async rangement(open) {
    const { db, c } = base(), page = await open(db);
    db.courses[1].subject = 'SVT'; db.courses[1].title = 'Les volcans';
    await page.reload(); await page.waitForTimeout(1500);
    await etagere(page);
    assert.equal(await page.locator('.etagere-livre').count(), 2, 'un cahier par matière');
    assert.match(await page.locator('.etagere-livre').first().textContent(), /SVT.*2 chapitres/);
    await shot(page, nom('1-etagere'));
    await page.locator('.etagere-livre').first().click();
    assert.deepEqual(await page.locator('.matiere-chapitre h3').allTextContents(), ['L’ADN', 'Les volcans']);
    await attendre(page, 'les premiers mots', async () => /La membrane entoure/.test(await page.locator('.matiere-extrait').first().textContent()));
    await vue(page, '2-matiere');
    // Une page collée dans L'ADN : elle arrive au bout, rien d'autre ne bouge.
    const avant = texteDe(db, c);
    await page.getByRole('button', { name: 'Ajouter une page à L’ADN' }).click();
    assert.match(await page.locator('.page-sous').textContent(), /Dans SVT, L’ADN/);
    await vue(page, '3-ajout');
    await page.getByRole('button', { name: 'Coller un texte' }).click();
    await page.locator('.ajout-texte').fill('La mitose\nLa mitose donne deux cellules identiques.');
    await vue(page, '3b-texte');
    db.failCourses = true;
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.locator('.ajout-statut.mal').waitFor();
    assert.deepEqual(texteDe(db, c), avant, 'une panne remet le texte d’avant');
    db.failCourses = false;
    await page.getByRole('button', { name: 'Continuer' }).click();
    await attendre(page, 'la page ajoutée s’ouvre', async () => /mitose/i.test(await page.locator('.cahier-text').textContent().catch(() => '')));
    const apres = texteDe(db, c);
    assert.deepEqual([apres.pages.length, c.page_count, c.chapters.length], [3, 3, 3]);
    assert.deepEqual(apres.pages.slice(0, 2), T);
    assert.deepEqual(apres.images, avant.images);
    // La liste des pages, sous le nom de la page.
    await page.locator('.carnet-page-btn').click();
    assert.equal(await page.locator('.carnet-page').count(), 4);
    await vue(page, '4-pages');
    assert.equal(await ouvert(page), 'La mitose', 'la première ligne donne le nom de la page');
    await page.locator('.carnet-page', { hasText: 'Le noyau' }).click();
    await attendre(page, 'Le noyau s’ouvre', async () => await ouvert(page) === 'Le noyau');
    await page.locator('.carnet-back').click();
    // Nouveau chapitre : son nom d'abord, puis d'où il vient.
    await page.getByRole('button', { name: 'Nouveau chapitre' }).click();
    await page.locator('.ajout-champ').fill('Les séismes');
    await vue(page, '5-nouveau');
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByRole('button', { name: 'Coller un texte' }).click();
    await page.locator('.ajout-texte').fill('Une faille est une cassure de la roche.');
    await page.getByRole('button', { name: 'Continuer' }).click();
    await attendre(page, 'le chapitre est créé', () => db.courses.some(x => x.title === 'Les séismes' && x.subject === 'SVT'));
    await attendre(page, 'et ouvert', async () => await ouvert(page) === 'Les séismes');
    // Échap remonte : page, matière, étagère, tableau.
    await page.keyboard.press('Escape'); await page.locator('.matiere-chapitre').first().waitFor();
    assert.equal(await page.locator('.matiere-chapitre').count(), 3);
    await page.keyboard.press('Escape'); await page.locator('.etagere-livre').first().waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.body.classList.contains('cahier-lock')), false);
  },
  async photos(open) {
    const { db } = base(), page = await open(db);
    const image = n => `${__dirname}/../site/study/cahier-photo-fr-${n}.jpg`;
    await etagere(page);
    await page.getByRole('button', { name: 'Ajouter un cours' }).click();
    await page.locator('.ajout-rang input[type=file][multiple]').first().setInputFiles([image(1), image(2)]);
    await page.getByText('Tes 2 photos').waitFor();
    await attendre(page, 'le prix est annoncé', async () => /2 crédits/.test(await page.locator('.page-prix').textContent()));
    await vue(page, '6-photos');
    // La seconde lecture est refusée : la première n'est pas repayée.
    let n = 0;
    db.iaRefus = undefined;
    await page.route('**/functions/v1/ia', async r => { if (r.request().method() === 'POST' && ++n === 2) return r.fulfill({ status: 422, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: false, raison: 'photo_illisible' }) }); return r.fallback(); });
    await page.getByRole('button', { name: 'Lire mes photos' }).click();
    await page.getByText('Photo 2 : L’IA n’a pas réussi').waitFor();
    assert.equal(db.iaCalls.length, 1);
    await page.getByRole('button', { name: 'Lire mes photos' }).click();
    await page.getByText('Relis vite').waitFor();
    assert.equal(db.iaCalls.length, 2);
    assert.ok(db.iaCalls.every(x => x.type === 'photo' && /^data:image\/jpeg/.test(x.image) && x.texte === 'photo'));
    assert.equal(await page.locator('.ajout-mot').textContent(), 'visqueuse');
    await vue(page, '7-verif');
    // Quitter avec des photos payées demande deux appuis.
    await page.locator('.carnet-close').click();
    await page.getByText('Tes photos déjà lues seront perdues').waitFor();
    await page.locator('.ajout-doute').getByRole('button', { name: 'visqueuse' }).click();
    assert.equal(await page.locator('.ajout-doute').isVisible(), false);
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.locator('.page-prix', { hasText: 'Page 2 sur 2' }).waitFor();
    await page.locator('.ajout-corps').fill('Une faille est une cassure nette de la roche.');
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByText('Dans quel chapitre').waitFor();
    await page.locator('.ajout-matieres').getByRole('button', { name: 'SVT' }).click();
    await page.locator('input.ajout-chapitre').fill('Les volcans');
    await vue(page, '8-ranger');
    await page.getByRole('button', { name: 'Créer le chapitre' }).click();
    await attendre(page, 'le chapitre lu s’ouvre', async () => await ouvert(page) === 'Les éruptions');
    const c = db.courses.at(-1), t = texteDe(db, c);
    assert.deepEqual([c.subject, c.title, c.kind, c.page_count, c.chapters.map(x => x.title)], ['SVT', 'Les volcans', 'texte', 2, ['Les éruptions', 'Les séismes']]);
    assert.match(t.pages[1], /cassure nette/);
    assert.equal(t.images.length, 1); assert.match(t.images[0].src, /^data:image\/jpeg/);
    await page.locator('.cahier-figure img').waitFor();
    await vue(page, '9-cours-lu');
    // Une photo gardée sans lecture : une page image, sans rien payer.
    await page.locator('.carnet-page-btn').click();
    await page.locator('.carnet-page', { hasText: 'Ajouter une page' }).click();
    await page.locator('.ajout-rang input[type=file][multiple]').first().setInputFiles([image(1)]);
    await page.getByRole('button', { name: 'Garder les photos sans les lire' }).click();
    await page.getByText('Cette page est une image').waitFor();
    assert.equal(db.iaCalls.length, 2); assert.equal(texteDe(db, c).pages.length, 3); assert.equal(await ouvert(page), 'Page 3');
    await vue(page, '9b-image');
  },
  async fiche(open) {
    const { db, c } = base(), page = await open(db);
    await etagere(page);
    await page.locator('.etagere-livre', { hasText: 'SVT' }).click();
    await page.locator('.matiere-page', { hasText: 'Le noyau' }).click();
    await page.locator('.cahier-block').first().waitFor();
    // La barre noire : quatre couleurs, Note, Expliquer.
    await page.waitForTimeout(600);
    await selectionner(page, 'histones');
    assert.deepEqual((await page.locator('.carnet-bar .carnet-tool:visible').allTextContents()).filter(Boolean), ['Note', 'Expliquer']);
    await vue(page, 'a-barre');
    await page.getByRole('button', { name: 'Surligner en rose' }).click();
    await attendre(page, 'le surlignage est gardé', () => db.marks[0]?.color === 'rose');
    // « Faire ma fiche » surligne le cours sans toucher à ce qui y est déjà, puis ouvre la fiche.
    await attendre(page, 'le prix', async () => /1 crédit/.test(await page.locator('.carnet-pied').textContent()));
    await vue(page, 'b-cours');
    await page.getByRole('button', { name: 'Faire ma fiche' }).click();
    await page.locator('.fiche').waitFor({ timeout: 15000 });
    assert.equal(db.marks.length, 5); assert.equal(db.marks.filter(m => m.quote === 'histones')[0].color, 'rose');
    for (const m of db.marks) assert.equal(T[m.page].slice(m.pos, m.pos + m.length), m.quote);
    await page.locator('.fiche-schema').waitFor();
    await page.waitForTimeout(2500);
    await vue(page, 'c-fiche');
    await page.getByRole('button', { name: 'Me tester' }).click();
    const caches = await page.locator('.fiche .pap-cache').count();
    assert.equal(caches, 8);
    await vue(page, 'd-tester');
    await page.locator('.fiche .pap-cache').first().click();
    assert.equal(await page.locator('.fiche .pap-cache').count(), caches - 1);
    await page.getByRole('button', { name: 'Tout montrer' }).click();
    assert.equal(await page.locator('.fiche .pap-cache').count(), 0);
    // Rouverte : la fiche gardée revient sans nouvelle demande.
    await page.locator('.carnet-onglet', { hasText: 'Cours' }).click();
    await page.locator('.carnet-onglet', { hasText: 'Fiche' }).click();
    await page.locator('.fiche').waitFor();
    assert.equal(db.iaCalls.length, 1);
    // Les cartes de la page.
    await page.locator('.carnet-onglet', { hasText: 'Cartes' }).click();
    await vue(page, 'e-cartes-vide');
    await page.getByRole('button', { name: 'Faire mes cartes' }).click();
    await page.locator('.page-question').waitFor();
    const total = db.cards.length;
    assert.ok(total >= 3 && db.cards.every(k => k.course_id === c.id && k.src_page === 1));
    await page.getByRole('button', { name: 'Voir la réponse' }).click();
    await vue(page, 'f-carte');
    await page.getByRole('button', { name: 'Je savais' }).click();
    await attendre(page, 'la réponse compte dans Révisions', () => db.reviews.length === 1);
    await attendre(page, 'la carte suivante arrive', async () => await page.locator('.page-rang').textContent() === `2 sur ${total}`);
    // Les notes.
    await page.locator('.carnet-onglet', { hasText: 'Cours' }).click();
    await page.waitForTimeout(500);
    await selectionner(page, 'le même ADN');
    await page.locator('.carnet-bar').getByRole('button', { name: 'Ajouter une note' }).click();
    await page.locator('.carnet-note textarea').fill('J’ai perdu un point là-dessus.');
    await vue(page, 'g-note');
    await page.getByRole('button', { name: 'Enregistrer la note' }).click();
    await attendre(page, 'la note est gardée', () => db.marks.some(m => m.note === 'J’ai perdu un point là-dessus.'));
    await page.locator('.carnet-onglet', { hasText: 'Notes' }).click();
    await page.getByRole('button', { name: 'Écrire une note' }).click();
    await page.locator('.carnet-note textarea').fill('Contrôle jeudi.');
    await page.getByRole('button', { name: 'Enregistrer la note' }).click();
    await attendre(page, 'la note de page', () => db.notes[0]?.body === 'Contrôle jeudi.');
    assert.equal(await page.locator('.page-note').count(), 2);
    await vue(page, 'h-notes');
    await page.locator('.carnet-back').click();
    await attendre(page, 'le passage surligné sur la page', async () => await page.locator('.matiere-extrait .pap-trait').count() === 1);
    await vue(page, 'i-matiere-apres');
  },
  // En anglais : aucun mot français hors du contenu de l'élève, sur chaque écran.
  async anglais(open) {
    const { db } = base(), page = await open(db);
    await page.evaluate(() => localStorage.setItem('renzvi:language', 'en'));
    await page.reload(); await page.waitForTimeout(1500);
    const oublis = [];
    const lire = async n => {
      await page.waitForTimeout(400);
      const restes = await page.evaluate(() => {
        const b = document.querySelector('.cahier-open'), vus = [], w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
        const note = brut => { const t = brut.replace(/Mathématiques|Le noyau|L’ADN/g, ''); if (/[éèàçêùœ]|\b(le|la|les|une?|des|ton|ta|tes|mes|ma|page suivante|dans|sur|du|chapitre|cours|fiche|cartes|ajoute|sans)\b/i.test(t)) vus.push(t.trim()); };
        while (w.nextNode()) { const e = w.currentNode.parentElement; if (e.checkVisibility?.() && !e.closest('[translate=no]')) note(w.currentNode.data); }
        for (const e of b.querySelectorAll('[aria-label],[placeholder]')) if (e.checkVisibility() && !e.closest('[translate=no]')) { note(e.getAttribute('aria-label') ?? ''); note(e.placeholder ?? ''); }
        return vus;
      });
      if (restes.length) oublis.push(`${n} : ${[...new Set(restes)].join(" | ").slice(0, 300)}`);
      await shot(page, nom(`en-${n}`));
    };
    await etagere(page); await lire('etagere');
    await page.locator('.etagere-livre', { hasText: 'SVT' }).click(); await lire('matiere');
    await page.locator('.matiere-plus').first().click(); await lire('ajout');
    await page.locator('.ajout-rang input[type=file][multiple]').first().setInputFiles([1, 2].map(n => `${__dirname}/../site/study/cahier-photo-en-${n}.jpg`));
    await page.locator('.ajout-photos img').nth(1).waitFor(); await page.waitForTimeout(400); await lire('photos');
    await page.getByRole('button', { name: 'Read my photos' }).click();
    await page.locator('.ajout-corps').waitFor(); await lire('verif');
    await page.locator('.carnet-back').click(); await page.locator('.carnet-back').click();
    for (let i = 0; i < 4 && !await page.locator('.matiere-page').count(); i++) await page.locator('.carnet-back').click();
    await page.locator('.matiere-page', { hasText: 'Le noyau' }).click();
    await page.locator('.cahier-block').first().waitFor(); await lire('cours');
    for (const [i, n] of [[1, 'fiche-vide'], [2, 'cartes-vide'], [3, 'notes-vide']]) { await page.locator('.carnet-onglet').nth(i).click(); await lire(n); }
    await page.locator('.carnet-more-btn').click(); await lire('menu'); await page.keyboard.press('Escape');
    await page.locator('.carnet-onglet').nth(1).click();
    await page.locator('.carnet-pied .page-go').click();
    await page.locator('.fiche').waitFor({ timeout: 15000 }); await page.waitForTimeout(2000); await lire('fiche');
    await page.locator('.carnet-onglet').nth(2).click(); await page.locator('.carnet-pied .page-go').click();
    await page.locator('.page-question').waitFor(); await lire('carte');
    assert.ok(!oublis.length, `reste du français\n${oublis.join("\n")}`);
  },
  async limites(open) {
    // Gratuit : un chapitre, l'IA fermée ; ajouter une page reste possible jusqu'à dix.
    const { db, c } = base({ plan: 'gratuit' });
    db.courses = [c];
    let page = await open(db);
    await etagere(page);
    await page.locator('.etagere-livre').first().click();
    await page.getByRole('button', { name: 'Nouveau chapitre' }).click();
    await page.locator('.ajout-champ').fill('Les volcans');
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByText(/Nombre de chapitres atteint avec ton offre : 1/).waitFor();
    await vue(page, 'j-limite');
    await page.locator('.carnet-back').click();
    c.page_count = 10; db.files[`cours/u1/${c.id}/texte.json`] = JSON.stringify({ v: 1, pages: [...T, ...Array(8).fill('Une page de plus.')] });
    await page.getByRole('button', { name: 'Ajouter une page à L’ADN' }).click();
    await page.getByRole('button', { name: 'Coller un texte' }).click();
    await page.locator('.ajout-texte').fill('Une onzième page.');
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByText('Un chapitre garde 10 pages au plus').waitFor();
    assert.equal(texteDe(db, c).pages.length, 10);
    // Une vieille copie du texte (moins de pages que la base) n'est jamais écrasée.
    db.files[`cours/u1/${c.id}/texte.json`] = JSON.stringify({ v: 1, pages: T }); c.page_count = 5;
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByText('a changé sur un autre appareil').waitFor();
    assert.equal(texteDe(db, c).pages.length, 2);
    await page.close();
  },
};

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`, browser = await chromium.launch(), noms = process.argv.slice(2).filter(n => PARTIES[n]);
  let rate = 0;
  for (const n of noms.length ? noms : Object.keys(PARTIES)) {
    const erreurs = [];
    let derniere;
    try {
      await PARTIES[n](async db => {
        const { page } = await openBoard(browser, url, db, { labo: false, grid: false, ...(TEL && { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }) });
        derniere = page;
        page.setDefaultTimeout(8000);
        page.on('pageerror', e => erreurs.push(e.message));
        await page.waitForTimeout(900);
        return page;
      });
      assert.deepEqual(erreurs, []);
      console.log(`ok ${n}`);
    } catch (e) { rate = 1; console.log(`ÉCHEC ${n} :`, String(e.stack).split('\n').slice(0, 24).join('\n'), erreurs); await derniere?.screenshot({ path: `${process.env.SHOTS ?? '.'}/echec-${n}.png` }).catch(() => {}); }
  }
  await browser.close(); server.close();
  process.exitCode = rate;
})();
