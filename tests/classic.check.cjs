// Famille Classic (dash/classic.js) : chaque carte, dans les trois styles, en sombre et en clair, à toutes les tailles.
// Rien ne dépasse, rien ne se chevauche, chaque bouton se touche. Une seule page ouverte : le test change de style et de taille sur place.
// NODE_PATH=~/pw/node_modules node tests/classic.check.cjs [dossier-captures]      Plus court : STYLE=nuit,trait THEME=dark ETAT=plein TAILLE=171x195
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

const SHOTS = process.argv[2], env = (n, d) => (process.env[n] ? process.env[n].split(',') : d);
const IDS = ['minuteur', 'compte', 'vol', 'cahier', 'semaine', 'taches', 'revisions', 'cartes', 'habitudes', 'notes', 'quiz', 'raccourcis', 'heure', 'guide', 'schemas',
  'respiration', 'ambiance', 'playlist', 'lecture', 'pause', 'jardin', 'inspiration', 'cinq', 'fenetre', 'puzzle',
  'aujourdhui', 'agenda', 'courses', 'reste', 'depenses', 'abos', 'voix', 'jours', 'cagnotte', 'dettes', 'repas', 'dictee', 'ambiances', 'dessin', 'coloriage', 'tangram', 'objectif', 'banniere'].filter(id => !process.env.WIDGETS || process.env.WIDGETS.split(',').includes(id)); // WIDGETS=voix,jours : seulement ceux-là
const TAILLES = env('TAILLE', ['112x128', '171x128', '165x165', '171x195', '171x400', '249x180', '265x128', '265x270', '330x190', '358x128', '358x195', '358x400', '545x128', '545x270', '730x195', '730x560', '1110x270', '1200x800']).map(t => t.split('x').map(Number));
const STYLES = env('STYLE', ['nuit', 'trait', 'masse']), THEMES = env('THEME', ['dark', 'light']), ETATS = env('ETAT', ['plein', 'vide']).filter(e => e !== 'non');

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
    if (!t.data.trim() || p.closest('.q-brut,svg,.q-date,.c-aplat') || !visible(p)) continue;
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
  await page.locator('#mur-test').screenshot({ timeout: 120000, path: `${SHOTS}/${nom}-${w}x${h}.png` });
  await page.evaluate(() => document.getElementById('mur-test').remove());
  return haut;
};

(async () => {
  const server = await start(), browser = await chromium.launch(), bilan = {}, erreurs = [];
  try {
    for (const etat of ETATS) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 710 } }), b = server.bac('plein', `classic${etat}`), plein = etat === 'plein';
      page.on('pageerror', e => { const m = e.stack.split('\n').slice(0, 3).join(' '); if (!erreurs.includes(m)) erreurs.push(m); });
      b.rows = { ...(plein ? b.rows : {}), ecran: { done: true, look: { modele: STYLES[0], theme: THEMES[0] }, pages: [{ id: 'study', name: 'Study', wall: 'lagune' }], widgets: IDS, where: Object.fromEntries(IDS.map(i => [i, 'study'])) } };
      if (plein) { b.rows.depenses = FINANCE; b.rows.abos = ABOS; b.depenses = depensesDuMois(); }
      await page.goto(`${server.url}/dashboard.html?profil=plein&bac=classic${etat}&labo=1&pages=1`, { timeout: 120000 });
      await page.waitForFunction(m => document.documentElement.dataset.modele === m, STYLES[0], { timeout: 120000 });
      await page.waitForFunction(ids => ids.every(id => document.querySelector(`[data-widget=${id}] .body`)?.childElementCount), IDS, { timeout: 120000 });
      await page.addStyleTag({ content: '*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important;transition:none!important;box-shadow:none!important;filter:none!important}body{background:#7d8a92!important}.board:has(>.zoomed)>:not(.zoomed){display:none!important}' });
      await page.waitForTimeout(1500);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#look-modele .theme-btn')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.dataset.value)), ['pixel', 'glow', 'minimal', 'glass', 'nuit', 'trait', 'masse'], 'sept styles proposés');
      for (const modele of STYLES) for (const theme of THEMES) {
        await page.evaluate(([m, t]) => { document.querySelector(`#look-modele [data-value=${m}]`).click(); document.querySelector(`#themes [data-value=${t}]`).click(); }, [modele, theme]);
        assert.deepEqual(await page.evaluate(() => [document.documentElement.dataset.modele, document.documentElement.dataset.theme]), [modele, theme]);
        for (const [w, h] of TAILLES) {
          await page.evaluate(async ([w, h]) => {
            let s = document.getElementById('taille-test');
            if (!s) document.head.append(s = Object.assign(document.createElement('style'), { id: 'taille-test' }));
            s.textContent = `.board > .widget,#bonjour-banner{width:${w}px!important;height:${h}px!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;display:block!important;visibility:visible!important}`;
            for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
          }, [w, h]);
          if (process.env.SUIVI) console.error(modele, theme, etat, w, h);
          if (SHOTS) await planche(page, `${modele}-${theme}-${etat}`, w, h);
          for (const d of await page.evaluate(mesurer, [...IDS, 'bonjour'])) (bilan[`${modele} ${etat} | ${d}`] ??= []).push(`${theme[0]}${w}×${h}`);
        }
      }
      await page.close();
    }
    // La vue agrandie, sur ordinateur et sur téléphone : le papier est celui du thème, chaque texte se lit, rien ne sort de l'écran.
    for (const [w, h] of env('AGRANDI', ['1440x900', '390x780']).filter(t => t !== 'non').map(t => t.split('x').map(Number))) {
      const nom = `classicgrand${w}`, page = await browser.newPage({ viewport: { width: w, height: h } }), b = server.bac('plein', nom);
      page.on('pageerror', e => { const m = e.stack.split('\n').slice(0, 3).join(' '); if (!erreurs.includes(m)) erreurs.push(m); });
      b.rows = { ...b.rows, depenses: FINANCE, abos: ABOS, ecran: { done: true, look: { modele: STYLES[0], theme: THEMES[0] }, pages: [{ id: 'study', name: 'Study', wall: 'lagune' }], widgets: IDS, where: Object.fromEntries(IDS.map(i => [i, 'study'])) } };
      b.depenses = depensesDuMois();
      await page.goto(`${server.url}/dashboard.html?profil=plein&bac=${nom}&labo=1&pages=1`, { timeout: 120000 });
      await page.waitForFunction(ids => ids.every(id => document.querySelector(`[data-widget=${id}] .body`)?.childElementCount), IDS, { timeout: 120000 });
      await page.addStyleTag({ content: '*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important;transition:none!important;box-shadow:none!important;filter:none!important}body{background:#7d8a92!important}.board:has(>.zoomed)>:not(.zoomed){display:none!important}' });
      await page.waitForTimeout(1500);
      for (const theme of THEMES) for (const id of IDS.filter(i => !['cahier', 'semaine', 'dessin', 'coloriage'].includes(i))) { // ceux-là ouvrent leur propre fenêtre
        const modele = STYLES[(THEMES.indexOf(theme) + (w < 700)) % STYLES.length]; // les trois styles partagent les mêmes couleurs
        const l = await page.evaluate(async ([m, t, id]) => {
          const d = document.documentElement.dataset, attendre = async n => { for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame); };
          if (d.modele !== m) document.querySelector(`#look-modele [data-value=${m}]`).click();
          if (d.theme !== t) document.querySelector(`#themes [data-value=${t}]`).click();
          const c = document.querySelector(`.widget[data-widget=${id}]`), z = c.querySelector(':scope > .head > .zoom');
          if (!z) return []; // ce widget a sa propre vue agrandie
          z.click(); await attendre(3);
          if (!c.classList.contains('zoomed')) return ['ne s’agrandit pas'];
          const lire = v => { const x = v.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0]; const k = v.startsWith('color(') ? 255 : 1; return [x[0] * k, x[1] * k, x[2] * k, x[3] ?? 1]; };
          const lum = q => { const [r, g, b] = q.map(v => ((v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
          const fond = n => { const p = []; for (let a = n; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.backgroundImage !== 'none') return null; const q = lire(s.backgroundColor); p.push(q); if (q[3] >= 1) break; } return p.reverse().reduce((o, [r, g, b, k]) => [r, g, b].map((v, i) => v * k + o[i] * (1 - k)), [0, 0, 0]); };
          const out = [], r = c.getBoundingClientRect(), papier = fond(c);
          if (!papier || (t === 'dark') !== lum(papier) < .2) out.push(`papier ${papier}`);
          const marche = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
          for (let x; (x = marche.nextNode());) {
            const p = x.parentElement; if (!x.data.trim() || p.closest('.t-face,svg,option,canvas,[hidden],:disabled')) continue;
            const s = getComputedStyle(p), g = document.createRange(); g.selectNodeContents(x); const q = g.getBoundingClientRect();
            if (!q.width || !q.height || s.visibility === 'hidden' || !p.checkVisibility({ opacityProperty: true })) continue;
            const f = fond(p); if (f) { const e = lire(s.color), v = e.slice(0, 3).map((y, i) => y * e[3] + f[i] * (1 - e[3])), [a, b] = [lum(v), lum(f)].sort((y, z) => z - y); if ((a + .05) / (b + .05) < 3) out.push(`« ${x.data.trim().slice(0, 24)} » ${((a + .05) / (b + .05)).toFixed(1)}`); }
            if (q.left < r.left - 1 || q.right > r.right + 1) { let coupe = false; for (let a = p; a !== c; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') coupe = true; if (!coupe) out.push(`« ${x.data.trim().slice(0, 24)} » sort de la carte`); }
          }
          return [...new Set(out)];
        }, [modele, theme, id]);
        if (process.env.SUIVI) console.error(id, theme, w, l.join(" / "));
        for (const d of l) (bilan[`agrandi ${id} | ${d}`] ??= []).push(`${modele} ${theme} ${w}`);
        if (SHOTS && l.length) await page.screenshot({ timeout: 120000, path: `${SHOTS}/grand-${id}-${theme}-${w}.png` });
        await page.evaluate(async () => { document.querySelector('.widget.zoomed .zoom-back')?.click(); for (let i = 0; i < 1; i++) await new Promise(requestAnimationFrame); });
      }
      await page.close();
    }
  } finally { await browser.close(); await server.close(); }
  for (const e of erreurs) console.log(`ERREUR ${e}`);
  for (const [d, t] of Object.entries(bilan)) console.log(`${d}  (${t.length}) ${t.slice(0, 6).join(' ')}`);
  assert.equal(Object.keys(bilan).length + erreurs.length, 0, `${Object.keys(bilan).length} défauts d'affichage, ${erreurs.length} erreurs`);
  console.log('ok - la famille Classic tient à toutes les tailles, en sombre et en clair');
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
