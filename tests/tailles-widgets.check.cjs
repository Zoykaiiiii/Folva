// Toutes les cartes dessinées, dans les quatre styles et à toutes les tailles de la grille : rien ne dépasse, rien ne se chevauche.
// NODE_PATH=~/pw/node_modules node tests/tailles-widgets.check.cjs [dossier-captures]      Plus court : STYLE=glass   En anglais : LANGUE=en
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./brut.cjs');

const SHOTS = process.argv[2];
const IDS = ['minuteur', 'compte', 'vol', 'cahier', 'semaine', 'taches', 'revisions', 'cartes', 'habitudes', 'notes', 'quiz', 'raccourcis', 'heure', 'guide', 'schemas',
  'respiration', 'ambiance', 'playlist', 'lecture', 'pause', 'jardin', 'inspiration', 'cinq', 'fenetre', 'puzzle',
  'aujourdhui', 'agenda', 'courses', 'reste', 'depenses', 'abos', 'voix', 'jours', 'cagnotte', 'dettes', 'repas', 'dictee', 'ambiances', 'dessin', 'coloriage', 'tangram', 'objectif', 'banniere'].filter(id => !process.env.WIDGETS || process.env.WIDGETS.split(',').includes(id)); // WIDGETS=reste,depenses : seulement ceux-là
// Tailles réelles d'une carte, du petit portable (rangées de 32 px) au grand écran : carrés, larges, hautes, géantes.
const TAILLES = [[112, 128], [171, 128], [171, 195], [171, 400], [265, 128], [265, 270], [358, 128], [358, 195], [358, 400], [545, 128], [545, 270], [730, 195], [730, 560], [1110, 270]].filter((_, i) => !process.env.LOT || i % 7 === Number(process.env.LOT)); // LOT=0 à 6 : deux tailles à la fois
const PLANCHES = [[171, 128], [265, 128], [358, 128], [358, 270], [358, 400]];
const STYLES = [['glass', 'light'], ['glass', 'dark'], ['minimal', 'dark'], ['pixel', 'light'], ['glow', 'dark']].filter(([s]) => !process.env.STYLE || s === process.env.STYLE);

// Une cagnotte et des dettes aux noms longs, des deux côtés.
const FINANCE = { budget: 80000, cagnotte: { nom: 'Voyage à Lisbonne avec Inès', but: 125000, mis: 84050, semaine: 4000 }, dettes: [['Léa', 2400], ['Hugo Montfort-Delacroix', -1850], ['Inès', 1200], ['Karim', -600]].map(([nom, cents], i) => ({ id: `d${i}`, nom, cents })) };
// Deux mois de dépenses, six catégories dont des noms longs : l'anneau, la liste et la comparaison sont pleins.
const depensesDuMois = () => { const d = new Date(), jour = (m, j) => new Date(d.getFullYear(), d.getMonth() + m, j, 12).toLocaleDateString('sv'), cats = ['Abonnements', 'Restaurant', 'Courses', 'Transport', 'Cadeaux', 'Cafés']; return [0, -1].flatMap(m => Array.from({ length: m ? 28 : d.getDate() }, (_, i) => ({ id: `aaaaaaaa-0000-4000-80${m ? 1 : 0}0-0000000000${String(i).padStart(2, '0')}`, montant_centimes: 700 + i * 137 % 3100 + (m ? 300 : 0), devise: 'EUR', jour: jour(m, i + 1), categorie: cats[i * 5 % 6], libelle: 'Essai', created_at: d.toISOString() }))); };

const ABOS = { items: [['Musique', 1099, 4, 'mois'], ['Salle de sport du quartier', 2990, 11, 'mois'], ['Stockage', 299, 13, 'mois'], ['Films', 1349, 19, 'mois'], ['Assurance', 24000, 60, 'an']].map(([nom, cents, n, periode], i) => { const d = new Date(); d.setDate(d.getDate() + n); return { id: `s${i}`, nom, cents, devise: 'EUR', periode, next: d.toLocaleDateString('sv'), actif: true, payes: {} }; }) };
const mesurer = ids => ids.flatMap(id => {
  const f = document.querySelector(id === 'bonjour' ? '#bonjour-banner > .t-face' : `[data-widget=${id}] > .t-face`);
  if (!f || f.hidden || f.querySelector('.t-fiche')) return f?.hidden ? [`${id} : pas de dessin`] : [];
  const r = f.parentElement.getBoundingClientRect(), k = f.getBoundingClientRect().width / f.offsetWidth || 1;
  const visible = n => { const s = getComputedStyle(n); return s.visibility !== 'hidden' && +s.opacity > .2; };
  const l = [];
  const marche = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
  for (let t; (t = marche.nextNode());) {
    const p = t.parentElement;
    if (!t.data.trim() || p.closest('.q-brut,svg,.q-date') || !visible(p)) continue;
    const zone = document.createRange(); zone.selectNodeContents(t);
    let b = zone.getBoundingClientRect();
    // Un texte coupé par « … » ou par sa boîte ne compte que pour ce qu'on en voit.
    let [x0, y0, x1, y1] = [b.left, b.top, b.right, b.bottom];
    for (let q = p; q !== f; q = q.parentElement) if (getComputedStyle(q).overflow !== 'visible') { const c = q.getBoundingClientRect(); x0 = Math.max(x0, c.left); y0 = Math.max(y0, c.top); x1 = Math.min(x1, c.right); y1 = Math.min(y1, c.bottom); }
    // La hauteur de ligne n'est pas l'encre : on resserre.
    const m = (y1 - y0) * .16;
    if (x1 - x0 > 1 && y1 - y0 > 1) l.push({ n: p, nom: `« ${t.data.trim().slice(0, 18)} »`, x0, y0: y0 + m, x1, y1: y1 - m });
  }
  for (const n of f.querySelectorAll('button:not(.t-tache,.q-nu),.t-bubble,.q-orbe')) { const b = n.getBoundingClientRect(); if (b.width && visible(n)) l.push({ n, nom: `[${n.ariaLabel || n.textContent.trim().slice(0, 14) || n.className}]`, x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }); }
  const out = [];
  for (const a of l) if (a.x0 < r.left - 1 || a.x1 > r.right + 1 || a.y0 < r.top - 1 || a.y1 > r.bottom + 1) if (!(id === 'bonjour' && a.n.closest('.t-bubble'))) out.push(`${id} : ${a.nom} dépasse`);
  l.forEach((a, i) => l.slice(i + 1).forEach(b => {
    if (a.n === b.n || a.n.contains(b.n) || b.n.contains(a.n)) return;
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 * k && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2 * k) out.push(`${id} : ${a.nom} sur ${b.nom}`);
  }));
  return out;
});

// Une planche par taille : des copies de toutes les cartes, côte à côte, pour les regarder.
const planche = async (page, nom, w, h) => {
  const haut = await page.evaluate(() => {
    const mur = Object.assign(document.createElement('div'), { id: 'mur-test', className: 'board' });
    mur.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-wrap:wrap;align-content:flex-start;gap:14px;padding:14px;width:1440px;height:auto;margin:0;background:linear-gradient(120deg,#2d5a78,#7aa7b5 50%,#c98a5a);transform:none';
    for (const c of document.querySelectorAll('#bonjour-banner,.board > .widget')) {
      const n = c.cloneNode(true); n.style.cssText = 'position:relative;inset:auto;margin:0;transform:none;grid-area:auto';
      n.querySelectorAll('canvas').forEach((x, i) => { const o = c.querySelectorAll('canvas')[i]; if (o.width && o.height) x.getContext('2d')?.drawImage(o, 0, 0); });
      mur.append(n);
    }
    document.body.append(mur);
    return mur.scrollHeight;
  });
  await page.locator('#mur-test').screenshot({ path: `${SHOTS}/${nom}-${w}x${h}.png` });
  await page.evaluate(() => document.getElementById('mur-test').remove());
  return haut;
};

(async () => {
  const server = await start(), browser = await chromium.launch(), bilan = {};
  try {
    for (const [modele, theme] of STYLES) for (const plein of [true, false]) {
      const nom = `tailles${modele}${theme}${plein ? '' : 'vide'}`, page = await browser.newPage({ viewport: { width: 1440, height: 710 } }), b = server.bac('plein', nom);
      const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
      b.rows = { ...(plein ? b.rows : {}), ecran: { done: true, look: { modele, theme }, pages: [{ id: 'study', name: 'Study', wall: 'lagune' }], widgets: IDS, where: Object.fromEntries(IDS.map(i => [i, 'study'])) } };
      if (plein) { b.rows.depenses = FINANCE; b.rows.abos = ABOS; b.depenses = depensesDuMois(); }
      await page.goto(`${server.url}/dashboard.html?profil=plein&bac=${nom}&labo=1&pages=1${process.env.LANGUE === 'en' ? '&langue=auto' : ''}`);
      await page.waitForFunction(m => document.documentElement.dataset.modele === m, modele, { timeout: 60000 });
      await page.waitForFunction(ids => ids.every(id => document.querySelector(`[data-widget=${id}] .body`)?.childElementCount), IDS, { timeout: 60000 });
      await page.addStyleTag({ content: '*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important;transition:none!important}' });
      await page.waitForTimeout(1500);
      for (const [w, h] of [...TAILLES, ...(SHOTS && plein ? PLANCHES.filter(p => !TAILLES.some(t => `${t}` === `${p}`)) : [])]) {
        await page.evaluate(async ([w, h]) => {
          let s = document.getElementById('taille-test');
          if (!s) document.head.append(s = Object.assign(document.createElement('style'), { id: 'taille-test' }));
          s.textContent = `.board > .widget,#bonjour-banner{width:${w}px!important;height:${h}px!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;display:block!important;visibility:visible!important}`;
          for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
        }, [w, h]);
        if (SHOTS && plein && PLANCHES.some(([a, c]) => a === w && c === h)) await planche(page, nom, w, h);
        for (const d of await page.evaluate(mesurer, [...IDS, 'bonjour'])) (bilan[`${modele} ${theme}${plein ? '' : ' vide'} | ${d}`] ??= []).push(`${w}×${h}`);
      }
      assert.deepEqual(erreurs, [], nom);
      await page.close();
    }
  } finally { await browser.close(); await server.close(); }
  for (const [d, t] of Object.entries(bilan)) console.log(`${d}  (${t.length}) ${t.slice(0, 5).join(' ')}`);
  assert.equal(Object.keys(bilan).length, 0, `${Object.keys(bilan).length} défauts d'affichage`);
  console.log('ok - toutes les cartes tiennent à toutes les tailles');
  process.exit(0);
})().catch(e => { console.error(e.stack); process.exit(1); });
