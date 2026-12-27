// Le tableau en vrai anglais (dash/anglais.js) : plus de français à l'écran, les textes de la personne intacts, le choix de langue.
// NODE_PATH=~/pw/node_modules node tests/tableau-anglais.check.cjs [dossier-captures]
// En morceaux de moins d'une minute : PARTIE=a|b|c|d (widgets), PARTIE=reglages, PARTIE=langue, PARTIE=dessins.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const { openMe } = require('./menu.cjs');

const SHOTS = process.argv[2];
const IDS = ['minuteur', 'compte', 'vol', 'cahier', 'semaine', 'taches', 'revisions', 'cartes', 'habitudes', 'notes', 'quiz', 'raccourcis', 'heure', 'guide', 'schemas',
  'respiration', 'ambiance', 'playlist', 'lecture', 'pause', 'jardin', 'inspiration', 'cinq', 'fenetre', 'puzzle',
  'aujourdhui', 'agenda', 'courses', 'reste', 'depenses', 'abos', 'repas', 'dictee', 'ambiances', 'dessin', 'coloriage', 'tangram', 'objectif'];
// Les recettes viennent du Wikibooks français : leurs noms restent en français.
const RECETTES = require('../site/nutrition/recettes.json').recettes.map(r => r.t);
const LOTS = { a: IDS.slice(0, 9), b: IDS.slice(9, 18), c: IDS.slice(18, 27), d: IDS.slice(27) };
const FRANCAIS = /[éèêàùçôîû]|(^|[\s('’])(le|la|les|des|une|avec|pour|ton|tes|ta|mes|dans|sur|ou|par|et|du|de|au|un|jours|mois|heure|rien|cours|semaine|ce|pas|ajouter|ouvrir|reste|gratuit|ttc|réduire|replier)(?=[\s.,)’!?…]|$)/i;
// Des noms propres et des villes, pas des oublis.
const NOMS = /Léa( Martin)?|PAR ?→ ?\p{Lu}{3}|\bPAR\b|Provençal|Québec|Réunion|From Ardèche|From Franche-Comté/gu;

const lire = () => {
  const vus = new Map(), ou = e => e.closest('[data-widget]')?.dataset.widget || e.closest('dialog,[id]')?.id || e.className;
  const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const e = w.currentNode.parentElement, t = w.currentNode.data.replace(/\s+/g, ' ').trim(); if (e && !e.closest('script,style,noscript,[translate=no]') && /\p{L}{2}/u.test(t)) vus.set(t, ou(e)); }
  for (const e of document.querySelectorAll('[aria-label],[placeholder],[title],[alt]')) if (!e.closest('[translate=no]'))
    for (const a of ['aria-label', 'placeholder', 'title', 'alt']) { const t = e.getAttribute(a)?.replace(/\s+/g, ' ').trim(); if (t) vus.set(t, `${ou(e)} (${a})`); }
  return [...vus];
};
const fermer = page => page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
const pret = page => page.waitForFunction(n => document.querySelectorAll('#board .widget').length >= n, 1);
const chaines = v => typeof v === 'string' ? v.split('\n') : v && typeof v === 'object' ? Object.values(v).flatMap(chaines) : [];

(async () => {
  const srv = await start(), browser = await chromium.launch(), erreurs = [];
  const P = process.env.PARTIE, fait = p => !P || P === p;
  const ouvrir = async (nom, ids, { langue = 'en-US', modele = 'minimal', perso = {}, vide = false } = {}) => {
    const b = srv.bac('plein', nom), donnees = [...chaines({ ...b.rows, ecran: null, ...perso }), ...RECETTES].filter(x => x.length > 3).sort((x, y) => y.length - x.length);
    b.rows = { ...(vide ? {} : b.rows), ...perso, ecran: { done: true, look: { modele, theme: 'dark' }, pages: [{ id: 'study', name: 'Study', wall: 'noir' }], widgets: ids, where: Object.fromEntries(ids.map(i => [i, 'study'])) } };
    b.abonnement = { plan: 'worker', statut: 'actif', fin: '2027-12-24T00:00:00Z' };
    const page = await browser.newPage({ viewport: { width: 1440, height: 800 }, locale: langue });
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => erreurs.push(`${nom} : ${e.message}`));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${nom}&labo=1&pages=1&langue=auto`, { waitUntil: 'commit' });
    await pret(page);
    await page.waitForTimeout(900);
    const oublis = new Map();
    const net = t => { let r = t; for (const d of donnees) r = r.split(d).join(''); r = r.replace(/[^\s].{2,}?…/gu, m => donnees.some(d => d.toLowerCase().startsWith(m.slice(0, -1).trim().toLowerCase())) ? '' : m); return r.replace(NOMS, ''); };
    const noter = async () => { for (const [t, ou] of await page.evaluate(lire)) if (FRANCAIS.test(net(t)) && !donnees.some(d => t.length > 3 && d.includes(t))) oublis.set(t, ou); };
    await noter();
    return { page, noter, oublis: () => [...oublis].map(([t, ou]) => `${ou} : ${t.slice(0, 160)}`) };
  };
  try {
    // Chaque widget, fermé dans les quatre styles, puis ouvert, ses boutons visibles essayés un à un.
    for (const [lot, ids] of Object.entries(LOTS)) if (fait(lot)) {
      for (const [modele, vide] of [['pixel', false], ['glow', true], ['glass', false]]) {
        const t = await ouvrir(`en${lot}${modele}`, ids, { modele, vide });
        assert.deepEqual(t.oublis(), [], `lot ${lot}, ${modele} : aucun français`);
        if (SHOTS) await t.page.waitForTimeout(2500); // la vague de pixels est passée
        if (SHOTS) await t.page.screenshot({ path: `${SHOTS}/en-${lot}-${modele}.png` });
        await t.page.close();
      }
      const t = await ouvrir(`en${lot}`, ids), { page } = t;
      for (const id of ids) {
        const n = await page.evaluate(async i => {
          const w = document.querySelector(`[data-widget=${i}]`);
          w.querySelector('.zoom')?.click();
          await new Promise(r => setTimeout(r, 450));
          return w.querySelectorAll('.body button').length;
        }, id);
        await t.noter();
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/en-ouvert-${id}.png` });
        for (let k = 0; k < Math.min(n, 16); k++) {
          await page.evaluate(([i, j]) => {
            const b = document.querySelector(`[data-widget=${i}]`)?.querySelectorAll('.body button:not([disabled])')[j];
            if (b?.getClientRects().length && !(i === 'vol' && j > 3)) b.click();
          }, [id, k]);
          await page.waitForTimeout(80);
          await t.noter();
          await fermer(page);
        }
        await page.evaluate(() => document.querySelector('.widget.zoomed .zoom')?.click());
        await page.waitForTimeout(80);
      }
      assert.deepEqual(t.oublis(), [], `lot ${lot}, ouvert : aucun français`);
      await page.close();
    }

    // Catalogue, Personnaliser, modes, compte.
    if (fait('reglages')) {
      const t = await ouvrir('enreglages', ['taches', 'heure']), { page } = t;
      await page.evaluate(() => document.querySelector('#open-add').click());
      await page.locator('#catalog .cat-item').first().waitFor();
      const n = await page.locator('#catalog .cat-item').count();
      for (let k = 0; k < n; k++) {
        await page.evaluate(j => { const c = document.querySelectorAll('#catalog .cat-item')[j]; (c.matches('button') ? c : c.querySelector('button'))?.click(); }, k);
        await page.waitForTimeout(90);
        await t.noter();
      }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/en-catalogue.png` });
      await fermer(page);
      for (const q of ['#open-custom', '#open-modes', '#page-new', '#layout-reset', '#open-favs', '#open-courrier']) {
        await page.evaluate(s => document.querySelector(s)?.click(), q);
        await page.waitForTimeout(450);
        await t.noter();
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/en-${q.slice(1)}.png` });
        await fermer(page);
      }
      await page.evaluate(() => document.querySelector('#me').click());
      await page.waitForTimeout(400);
      for (let i = 0; i < await page.locator('#menu [data-go]').count(); i++) {
        await page.evaluate(j => document.querySelectorAll('#menu [data-go]')[j].click(), i);
        await page.waitForTimeout(450);
        await t.noter();
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/en-compte-${i}.png` });
        await page.evaluate(() => [...document.querySelectorAll('#menu [data-back]')].find(b => b.offsetParent)?.click());
        await page.waitForTimeout(350);
      }
      // Les offres, et Zvi.
      await page.evaluate(() => document.querySelector('#plan-plans').click());
      await page.locator('#paywall[open]').waitFor();
      await page.waitForTimeout(400);
      await t.noter();
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/en-offres.png` });
      await fermer(page);
      await page.locator('.chat-ia-launch').click({ force: true });
      await page.waitForTimeout(900);
      await t.noter();
      assert.deepEqual(t.oublis(), [], 'réglages : aucun français');
      await page.close();
    }

    // Les textes dessinés (canvas), que dash/anglais.js ne voit pas : la vague d'ouverture et la carte de nuit du Vol de focus.
    if (fait('dessins')) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
      page.setDefaultTimeout(20000);
      page.on('pageerror', e => erreurs.push(`dessins : ${e.message}`));
      await page.addInitScript(() => {
        window.dessine = new Set();
        const f = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { dessine.add(String(t)); return f.call(this, t, ...a); };
      });
      await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=endessins&labo=1&pages=1&langue=auto`, { waitUntil: 'commit' });
      await pret(page);
      await page.waitForFunction(() => dessine.size > 20);
      const vague = await page.evaluate(() => [...dessine]);
      for (const [en, fr] of [['My dashboard', 'Mon tableau de bord'], ['Tasks', 'Tâches'], ['Classes', 'Cours']]) assert.ok(vague.includes(en) && !vague.includes(fr), `vague d’ouverture : « ${en} », pas « ${fr} »`);
      assert.match(await page.locator('[data-widget=compte] .body').innerText(), /12 days/, 'compte à rebours : pas de « J-12 »');
      await page.evaluate(async () => {
        const { Nuit } = await import('./dash/vol-nuit.js'), boite = document.createElement('div');
        boite.style.cssText = 'position:fixed;inset:0'; document.body.append(boite); dessine.clear();
        window.carte = new Nuit(boite, { route: { city: 'Athènes', at: [23.73, 37.98] }, total: 1500, endAt: Date.now() + 75e4, signal: new AbortController().signal, zNow: () => 0 });
      });
      await page.waitForFunction(() => dessine.has('Athens') && dessine.has('Italy') && [...dessine].some(t => t.endsWith(' Sea')));
      const noms = await page.evaluate(() => [...dessine]);
      for (const fr of ['Athènes', 'Italie', 'Londres', 'Grèce', 'Mer Méditerranée']) assert.ok(!noms.includes(fr), `${fr} : en anglais sur la carte`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/en-carte-vol.png` });
      await page.close();
    }

    if (fait('langue')) {
      // Ce que la personne écrit reste tel quel, même quand ses mots sont ceux du site.
      const mots = ['Cours', 'Matin', 'Courses', 'Ouvrir', 'Aujourd’hui'];
      const { page } = await ouvrir('enlangue', ['taches', 'habitudes', 'heure', 'cahier'], { perso: {
        taches: { items: mots.map((text, i) => ({ id: `t${i}`, text, done: false })) }, habitudes: { items: [{ id: 'h', name: 'Lire', days: [] }] } } });
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
      const taches = () => page.locator('[data-widget=taches] .body').evaluate(e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), t = []; while (w.nextNode()) t.push(w.currentNode.data); return t; });
      for (const m of mots) assert.ok((await taches()).includes(m), `tâche « ${m} » intacte`);
      assert.equal(await page.locator('[data-widget=cahier] > .head h2, [data-widget=cahier] > .head h3').first().evaluate(e => e.firstChild.data), 'Classes', 'le titre de la carte, lui, est traduit');
      // Écrit à l'instant, avant même l'enregistrement.
      await page.evaluate(() => document.querySelector('[data-widget=taches] .zoom').click());
      await page.locator('[data-widget=taches] .body form input[type=text], [data-widget=taches] .body form input:not([type])').first().fill('Réviser');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      assert.ok((await taches()).includes('Réviser'), 'une tâche tout juste écrite reste intacte');
      // Un enregistrement de l'écran ne fige pas les mots du site (« heure » est aussi le nom d'un widget).
      assert.deepEqual(await page.evaluate(() => { folvaPerso({ widget: 'ecran', data: { widgets: ['heure', 'notes', 'lecture'], pages: [{ name: 'Travail' }] } }); return [folvaT('HEURE'), folvaT('Travail')]; }), ['CLOCK', 'Travail']);
      // Dates et heures en anglais.
      assert.match(await page.locator('[data-widget=heure]').innerText(), /Mon|Tue|Wed|Thu|Fri|Sat|Sun/i);
      await page.close();

      // Changer de langue dans le compte, dans les deux sens, même sans traducteur du navigateur.
      const f = await ouvrir('frlangue', ['taches', 'heure'], { langue: 'fr-FR' });
      assert.equal(await f.page.evaluate(() => document.documentElement.lang), 'en', 'anglais par défaut, même avec un navigateur français');
      await f.page.evaluate(() => localStorage.setItem('renzvi:language', 'fr'));
      await f.page.reload();
      await f.page.waitForSelector('#board .widget');
      assert.equal(await f.page.evaluate(() => document.documentElement.lang), 'fr');
      assert.equal(await f.page.evaluate(() => typeof window.folvaAnglais), 'undefined', 'en français, le dictionnaire n’est pas chargé');
      assert.match(await f.page.locator('[data-widget=taches] > .head').innerText(), /Tâches/i);
      for (const [choix, section, titre] of [['en', 'Langue', /Tasks/i], ['fr', 'Language', /Tâches/i]]) {
        await openMe(f.page);
        await f.page.locator('#menu [data-go]', { hasText: section }).click();
        const choisir = f.page.locator('#menu [data-language-picker]');
        if (!await choisir.locator('select').isVisible()) await choisir.locator('summary').click();
        await choisir.locator('select').selectOption(choix);
        await Promise.all([f.page.waitForEvent('load'), choisir.locator('button').click()]);
        await pret(f.page);
        await f.page.waitForTimeout(600);
        assert.equal(await f.page.evaluate(() => document.documentElement.lang), choix);
        assert.match(await f.page.locator('[data-widget=taches] > .head').innerText(), titre);
      }
      await f.page.close();
    }
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log(`tableau-anglais : ${P ?? 'tout'} OK`);
  } finally {
    await browser.close();
    await srv.close();
  }
})().catch(e => { console.error(e.message.slice(0, 5000)); process.exitCode = 1; });
