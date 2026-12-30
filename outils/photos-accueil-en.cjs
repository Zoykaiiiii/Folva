// Les cartes de l'accueil en anglais (prototype/components/landing/Tour.tsx et ZviScene.tsx) : les vrais widgets, tableau en anglais.
// À refaire quand un widget ou un style change : NODE_PATH=~/pw/node_modules node outils/photos-accueil-en.cjs → site/landing/tour/en/*.webp
// Les photos françaises, au même nom, sont dans site/landing/tour/.
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path'), sharp = require('../prototype/node_modules/sharp');
const { start } = require('../tests/demo.cjs');
const { course, card } = require('../tests/etude-harness.cjs');
const SORTIE = path.join(__dirname, '../site/landing/tour/en');
const jour = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); };
const COURSES = [...Array(120).keys()].filter(i => [0, 2, 3].includes(i % 5) || i % 7 === 1); // 71 courses, comme sur les photos françaises
const objectif = n => ({ v: 1, cle: 'courses', N: 100, n, debut: jour(-120), jours: n > 71 ? [...COURSES, 120] : COURSES, peu: [] });
const lundi = (new Date().getDay() + 6) % 7; // jours écoulés depuis lundi
const semaine = total => ({ length: 25, day: jour(0), minutes: 0, log: Object.fromEntries([[jour(-lundi), 60], [jour(-lundi + 1), 75], [jour(-lundi + 2), total - 135]]) });
const COURS = course('Law', 'Contract law', ['The offer', 'Acceptance']);
const CARTES = ['When is a contract formed?', 'What is an offer?', 'Can an offer be withdrawn?', 'Is silence acceptance?', 'Who can contract?', 'Define duress', 'Define mistake', 'What is consideration?']
  .map(q => ({ ...card('Contract law', q, new Date(Date.now() - 36e5).toISOString()), course_id: COURS.row.id }));
const FICHE = { 'Droit civil : le contrat': 'Contract law', 'Partiel le 12 janvier, amphi B.': 'Midterm on January 12, room B.', 'À savoir par cœur': 'Learn by heart',
  'Un contrat se forme quand deux volontés se rencontrent : une offre, puis son acceptation.': 'A contract is formed when two parties agree: an offer, then its acceptance.',
  'Relire les vices du consentement': 'Reread mistake and duress', 'Faire le cas pratique n° 3': 'Do practice case 3', 'Apprendre l’article 1128': 'Learn the key cases',
  'Les trois conditions': 'Three conditions', 'Le consentement des parties': 'Agreement', 'Leur capacité de contracter': 'Capacity', 'Un contenu licite et certain': 'Lawful terms' };
// [colonne, rangée, largeur, hauteur] : le premier tableau pour les panneaux Widgets et Personnalisation, le second pour Study et Zvi.
const A = { objectif: [0, 0, 6, 4], semaine: [6, 0, 6, 4], revisions: [0, 4, 3, 4], compte: [3, 4, 3, 4] };
const S = { cahier: [0, 0, 6, 6], notes: [6, 0, 3, 6], cartes: [9, 0, 3, 3], revisions: [9, 3, 3, 3], compte: [0, 6, 3, 3], taches: [3, 6, 6, 3], minuteur: [9, 6, 3, 3], vol: [0, 9, 6, 3] };
const PRISES = [
  ['glass', A, { a: ['objectif', 'revisions', 'compte'] }], ['minimal', A, { a: ['objectif', 'revisions', 'compte'] }], ['glow', A, { a: ['objectif', 'revisions', 'compte', 'semaine'] }], ['pixel', A, { a: ['objectif', 'revisions', 'compte'] }],
  ['minimal', A, { b: ['objectif'] }], ['glow', A, { b: ['semaine'] }],
  ['glow', S, { s: ['cahier', 'revisions', 'taches'] }], ['glass', S, { s: ['notes'] }], ['pixel', S, { s: ['cartes', 'minuteur', 'vol'] }], ['minimal', S, { s: ['compte'] }],
];
const nomDe = (style, prise, id) => prise === 's' ? `s-${style}-${id === 'vol' ? 'maree' : id}` : `${style}${prise}-${id}`;

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const srv = await start(), b = await chromium.launch(), restes = new Set();
  const poser = (image, nom, largeur) => sharp(image).resize({ width: largeur }).webp({ quality: 88 }).toFile(path.join(SORTIE, `${nom}.webp`));
  const ouvrir = async (bac, contexte) => {
    const c = await b.newContext({ locale: 'en-US', ...contexte }), p = await c.newPage();
    await c.addInitScript(() => localStorage.setItem('renzvi:language', 'en'));
    p.on('pageerror', e => restes.add(`erreur : ${e.message}`));
    await p.route('**/functions/v1/**', async r => { const rep = await r.fetch(); let t = await rep.text(); for (const [fr, en] of Object.entries(FICHE)) t = t.replaceAll(fr, en); await r.fulfill({ response: rep, body: t }); });
    for (const [table, lignes] of [['study_courses', [COURS.row]], ['study_cards', CARTES]]) await p.route(`**/rest/v1/${table}*`, r => r.request().method() === 'OPTIONS' ? r.fallback()
      : r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-range': `0-${lignes.length - 1}/${lignes.length}` }, contentType: 'application/json', body: JSON.stringify(lignes) }));
    await p.goto(`${srv.url}/dashboard.html?profil=plein&langue=auto&pages=1&bac=${bac}`, { waitUntil: 'domcontentloaded' });
    return p;
  };
  const carte = async ([style, grille, quoi]) => {
    const [prise, ids] = Object.entries(quoi)[0], bac = `en${style}${prise}`, db = srv.bac('plein', bac), tous = Object.keys(grille);
    Object.assign(db.rows, {
      objectif: objectif(prise === 'b' ? 72 : 71), minuteur: prise === 's' ? { length: 25, day: jour(0), minutes: 0, log: {} } : semaine(prise === 'b' ? 250 : 225),
      taches: { items: [['Reread chapter 4 of contract law', false], ['Send the internship form', true], ['Write civil procedure notes', false], ['Email my tutor', false]].map(([text, done], i) => ({ id: `t${i}`, text, done })) },
      cahier: { course: COURS.row.id, at: { [COURS.row.id]: { chapter: 'c0', y: 0 } } },
      compte: { items: [{ id: 'c1', title: 'Law midterm', date: jour(12) }] },
      notes: { text: '', pages: [{ p: 'demo-droit', nom: 'Contract law' }] },
      ecran: { ...db.rows.ecran, ...(style === 'pixel' ? {} : { accent: 'vert', accentV: 2 }), look: { modele: style }, bonjour: false, widgets: tous, where: Object.fromEntries(tous.map(i => [i, 'study'])), pages: [{ id: 'study', name: 'Study', wall: 'lagune' }],
        vues: { v: 1, page: {}, places: { pages: { study: { n: 1, g: 2, k: 'dessin2', d: Object.fromEntries(tous.map(i => [i, { p: 0, c: grille[i][0], r: grille[i][1], w: grille[i][2], h: grille[i][3] }])) } } } } },
    });
    const p = await ouvrir(bac, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 });
    await p.locator(`#board [data-instance=${ids[0]}] .t-face`).waitFor({ timeout: 20000 }); await p.waitForTimeout(3500);
    for (const id of ids) {
      const w = p.locator(`#board [data-instance=${id}]`), im = await w.screenshot({ animations: 'disabled' }), m = await sharp(im).metadata();
      await poser(await sharp(im).extract({ left: 3, top: 3, width: m.width - 6, height: m.height - 6 }).toBuffer(), nomDe(style, prise, id), grille[id][2] === 6 ? 1300 : 632);
      restes.add(`${nomDe(style, prise, id)} : ${(await w.locator('.t-face').innerText()).replace(/\s+/g, ' ').slice(0, 150)}`);
    }
    await p.context().close();
  };
  const maree = async () => {
    Object.assign(srv.bac('plein', 'enmaree').rows.ecran, { look: { modele: 'glass' }, wallpaper: 'aube' });
    const p = await ouvrir('enmaree', { viewport: { width: 823, height: 480 }, deviceScaleFactor: 2 });
    await p.evaluate(() => { delete Element.prototype.requestFullscreen; const v = Date.now.bind(Date); let s = 0; Date.now = () => v() + s; window.avancer = ms => { s += ms; }; });
    const go = p.locator('[data-widget=vol] .vol-go'); await go.waitFor({ state: 'attached' }); await go.evaluate(x => x.click()); await p.locator('#flight-view canvas').waitFor();
    for (const [nom, minutes] of [['maree-1', 5.5], ['maree-2', 8]]) { await p.evaluate(m => avancer(m * 6e4), minutes); await p.waitForTimeout(2600); await poser(await p.screenshot(), nom, 1646); }
  };
  const file = [...PRISES.map(x => () => carte(x)), maree];
  await Promise.all([0, 1, 2].map(async () => { while (file.length) await file.shift()(); }));
  console.log([...restes].sort().join('\n')); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
