// Photos du vrai tableau étudiant dans les 4 styles, avec un cours et des cartes d'exemple. Tout tient dans le plan Gratuit (1 page, 1 cours).
// Sortie : site/landing/etudiant/<langue>-<style>[-tel].webp. L'anglais passe par la vraie traduction du tableau (dash/language.js), avec un
// traducteur simulé (mots.json) : le navigateur des tests n'en a pas.
// NODE_PATH=~/pw/node_modules [LANGUE=en] [TEL=1] node maquette/page-etudiant/photos.cjs [style…]
const { chromium } = require('playwright'), path = require('node:path'), sharp = require('../../prototype/node_modules/sharp');
const EN = process.env.LANGUE === 'en', dire = (fr, en) => EN ? en : fr, MOTS = require('./mots.json');
const { server, makeDb, card, course, openBoard } = require('../../tests/etude-harness.cjs');
const T0 = new Date('2026-12-11T15:10:00'), jour = n => new Date(T0.getTime() + n * 864e5).toLocaleDateString('sv');
// Colonne, rangée, largeur, hauteur. Reprend DISPOS.exams (site/dashboard.html), avec Heure et Notes à la place du petit Vol de focus.
const D = { bonjour: [0, 0, 4, 3], compte: [4, 0, 4, 3], minuteur: [8, 0, 2, 3], heure: [10, 0, 2, 3], cahier: [0, 3, 4, 6], revisions: [4, 3, 4, 3], taches: [8, 3, 4, 3], cartes: [4, 6, 4, 3], notes: [8, 6, 4, 3] };
const STYLES = { glass: ['lagune', 'light'], minimal: ['braise', 'dark'], glow: ['lavande', 'dark'], pixel: ['aube', 'light'] };
(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), choix = process.argv.slice(2);
  const nav = { newContext: async o => { const c = await b.newContext({ ...o, reducedMotion: 'reduce', locale: dire('fr-FR', 'en-US') }); await c.clock.install({ time: T0 }); await c.route('**/functions/v1/**', r => r.abort());
    if (EN) await c.addInitScript(mots => {
      localStorage.setItem('renzvi:language', 'en');
      window.manque = new Set();
      const un = t => { const k = t.trim(); if (!(k in mots)) window.manque.add(k); return mots[k] ? t.replace(k, () => mots[k]) : t; };
      window.Translator = { availability: async () => 'available', create: async () => ({ translate: async t => un(t), destroy() {} }) };
    }, MOTS);
    return c; } };
  for (const s of choix.length ? choix : Object.keys(STYLES)) {
    const [fond, theme] = STYLES[s], db = makeDb('vide'), c = course(...dire(['Droit civil', 'Droit des contrats', ['L’offre', 'L’acceptation', 'Les vices du consentement', 'La capacité']], ['Law', 'Contract law', ['The offer', 'Acceptance', 'Mistake and duress', 'Capacity']]));
    db.courses = [c.row]; db.files[`cours/u1/${c.row.id}/texte.json`] = JSON.stringify({ v: 1, pages: [c.text] });
    db.cards = dire(['Quand le contrat est-il formé ?', 'Les trois vices du consentement ?', 'Qu’est-ce qu’une offre ?', 'Peut-on retirer une offre ?', 'Effet du silence ?', 'Qui peut contracter ?', 'Définis le dol', 'Que dit l’article 1128 ?'],
      ['When is a contract formed?', 'What is an offer?', 'Can an offer be withdrawn?', 'Is silence acceptance?', 'Who can contract?', 'Define duress', 'Define mistake', 'What is consideration?'])
      .map(q => ({ ...card(dire('Droit des contrats', 'Contract law'), q, '2026-12-11T08:00:00.000Z'), course_id: c.row.id }));
    db.rows = {
      taches: { items: dire([['Écrire mes notes', false], ['Fiches de procédure', false], ['Appeler la scolarité', false], ['Rendre le dossier', true], ['Imprimer le cours', true]], [['Write up my notes', false], ['Reread chapter 4', false], ['Email my tutor', false], ['Hand in the essay', true], ['Print the reading', true]]).map(([text, done], i) => ({ id: 't' + i, text, done })) },
      compte: { items: [{ id: 'c1', title: dire('Partiel civil', 'Law midterm'), date: jour(12) }] },
      notes: { text: dire('Droit des contrats, chapitre 4\n— offre et acceptation\n— erreur, dol, violence', 'Contract law, chapter 4\n— offer and acceptance\n— mistake, fraud, duress') },
      cahier: { course: c.row.id, at: { [c.row.id]: { chapter: 'c2', y: 0 } } },
      minuteur: { length: 25, day: jour(0), minutes: 50, log: Object.fromEntries([50, 100, 75, 50, 25, 75].map((m, i) => [jour(-i), m])) },
      ecran: { wallpaper: fond, done: true, look: { modele: s, theme }, pages: [{ id: 'study', name: 'Study', wall: fond }], widgets: Object.keys(D).filter(k => k !== 'bonjour'),
        where: Object.fromEntries(Object.keys(D).map(k => [k, 'study'])),
        vues: { v: 1, page: {}, places: { pages: { study: { g: 2, k: 'dessin2', n: 1, d: Object.fromEntries(Object.entries(D).map(([k, [c, r, w, h]]) => [k, { p: 0, c, r, w, h }])) } } } } },
    };
    const { page, context, errors } = await openBoard(nav, base, db, { labo: false, grid: false, ...(process.env.TEL ? { viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 840 }, deviceScaleFactor: 1.5 }) });
    await page.addStyleTag({ content: 'body>div:has(>.flowzvi-cookie-ui),#credit{visibility:hidden!important}' });
    await page.waitForTimeout(3500);
    await sharp(await page.screenshot()).webp({ quality: 84 }).toFile(path.join(__dirname, '../../site/landing/etudiant', `${EN ? 'en' : 'fr'}-${s}${process.env.TEL ? '-tel' : ''}.webp`));
    if (EN) console.log('à traduire :', JSON.stringify(await page.evaluate(() => [...window.manque].filter(t => t.length < 28 && !/^(Déplacer|Retirer|Taille|Options|Replier|Agrandir|Supprimer|Redim)/.test(t)))));
    console.log(s, 'ok', errors.slice(0, 2)); await context.close();
  }
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
