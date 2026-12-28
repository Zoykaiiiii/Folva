// Objectif de l'année (site/dash/objectif.js) dans un vrai Chromium, sur le serveur de démo (Supabase simulé) :
// choisir, avancer, annuler, « Autre nombre », « Changer », « J'ai lu », atteint, limites Gratuit et Pro, relance de Zvi,
// tous les thèmes, téléphone, mouvement réduit. Lancement : NODE_PATH=~/pw/node_modules node tests/objectif.check.cjs [groupe…]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

const jour = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); };
const but = (cle, N, n, plus = {}) => ({ v: 1, cle, N, n, debut: jour(-100), jours: [3, 20, 41, 42, 60, 77, 98].slice(0, Math.min(n, 7)), peu: [], ...plus });
const COURSES = but('courses', 100, 47), LIVRES = but('livres', 12, 5, { peu: [5, 9, 55, 99] }), SUCRE = but('autre', 100, 38, { titre: 'Jours sans sucre' }), FINI = but('courses', 100, 100, { fini: jour() });
// Aucune pièce de la carte n'en touche une autre ni ne sort. Renvoie ce qui cloche.
const chevauchements = boites => boites.flatMap(boite => {
  const R = boite.getBoundingClientRect(), l = [], pbs = [], nom = `${boite.dataset.instance} ${Math.round(R.width)}×${Math.round(R.height)}`;
  for (const n of boite.querySelectorAll('.obj-carte :is(.obj-nom-texte,.obj-n,.obj-plus,.obj-peu,.obj-fin,.obj-choisir,.obj-an,.obj-de),.obj-idees button')) {
    let { left, top, right, bottom, width } = n.getBoundingClientRect();
    if (!width || !n.checkVisibility()) continue;
    const c = (n.className.baseVal ?? n.className).split(' ').pop() || 'idée', f = parseFloat(getComputedStyle(n).fontSize);
    if (c === 'obj-n') { top += f * .13; bottom -= f * .14; } // le vide au-dessus et au-dessous des chiffres
    if (c === 'obj-nom-texte' || c === 'obj-fin') { top += 3; bottom -= 5; }
    if (Math.min(left - R.left, top - R.top, R.right - right, R.bottom - bottom) < 3 && c !== 'idée') pbs.push(`${nom} : ${c} dehors`);
    for (const b of l) if (Math.min(right, b.right) - Math.max(left, b.left) > 1.5 && Math.min(bottom, b.bottom) - Math.max(top, b.top) > 1.5) pbs.push(`${nom} : ${c} sur ${b.c}`);
    l.push({ c, left, top, right, bottom });
  }
  return pbs;
});

// La rangée de boutons de la vue ouverte s'arrête à la marge. Renvoie les boutons visibles, et de combien le dernier dépasse.
const rangee = r => {
  const l = [...r.children].filter(n => n.checkVisibility()), bout = n => n.getBoundingClientRect().right - (n.matches('.obj-annuler') ? parseFloat(getComputedStyle(n).paddingRight) : 0);
  return { boutons: l.map(n => n.textContent), depasse: Math.max(0, ...l.map(n => Math.round(bout(n) - r.getBoundingClientRect().right))) };
};

(async () => {
  const srv = await start(), browser = await chromium.launch(), erreurs = [];
  // mets : { exemplaire: [données ou null, colonne, rangée, largeur, hauteur] }, sur une page Study de 12 × 12.
  const ouvrir = async (nom, mets, { look = { modele: 'glow' }, plan, query = '', viewport = { width: 1440, height: 900 }, ...contexte } = {}) => {
    const db = srv.bac('plein', nom), ids = Object.keys(mets);
    if (plan) db.abonnement = plan === 'gratuit' ? null : { plan, statut: 'actif', fin: null };
    for (const id of ids) if (mets[id][0]) db.rows[id] = structuredClone(mets[id][0]);
    db.rows.ecran = { ...db.rows.ecran, look, bonjour: false, widgets: ids, where: Object.fromEntries(ids.map(i => [i, 'study'])), pages: [{ id: 'study', name: 'Study', wall: 'lagune' }],
      vues: { v: 1, page: {}, places: { pages: { study: { n: 1, g: 2, k: 'dessin2', d: Object.fromEntries(ids.map(i => [i, { p: 0, c: mets[i][1], r: mets[i][2], w: mets[i][3], h: mets[i][4] }])) } } } } };
    const ctx = await browser.newContext({ viewport, ...contexte }), page = await ctx.newPage();
    page.on('pageerror', e => erreurs.push(`${nom} : ${e.message}`));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${nom}&pages=1${query}`, { waitUntil: 'domcontentloaded' });
    if (ids.length) await page.waitForFunction(() => document.querySelector('.obj-carte[data-format]'));
    if (plan && plan !== 'gratuit') await page.waitForFunction(() => document.getElementById('plan-nom').textContent !== 'Gratuit');
    else if (plan) await page.waitForFunction(() => document.documentElement.dataset.modes === 'un');
    const w = page.locator('[data-instance=objectif]');
    // L'ouverture est animée : attend aussi que le panneau ne bouge plus.
    const zoome = async (id = 'objectif', oui = true) => {
      await page.waitForFunction(([i, o]) => document.querySelector(`[data-instance="${i}"]`).classList.contains('zoomed') === o, [id, oui]);
      await page.waitForFunction(i => !document.querySelector(`[data-instance="${i}"]`).getAnimations().some(a => a.pending || a.playState === 'running'), id);
    };
    // Enregistré : attend que la base simulée ait la valeur (l'app groupe ses enregistrements).
    const enBase = async (test, quoi, id = 'objectif') => { for (let i = 0; i < 60; i++) { if (test(db.rows[id])) return db.rows[id]; await page.waitForTimeout(100); } assert.fail(`${nom} : ${quoi} — ${JSON.stringify(db.rows[id])}`); };
    const chiffre = (v, ou = '.obj-scene') => page.waitForFunction(([v, ou]) => document.querySelector(`[data-instance=objectif] ${ou} .obj-n>span`).textContent === v, [v, ou]);
    return { page, db, w, zoome, enBase, chiffre, fermer: () => ctx.close() };
  };
  const catalogue = async page => { await page.click('#open-add'); await page.waitForSelector('#add-dialog[open]'); await page.click('#catalog [data-widget=objectif]'); return page.locator('#cat-view'); };

  const GROUPES = {
    // Une année entière de gestes sur un objectif « Autre », titre écrit par la personne.
    async gestes() {
      const { page, db, w, zoome, enBase, chiffre, fermer } = await ouvrir('gestes', { objectif: [null, 0, 0, 4, 3] });
      assert.equal(await w.locator('.obj-idees button').count(), 3);
      await w.locator('.obj-idees button', { hasText: 'courses' }).click();
      await zoome();
      assert.equal(await w.locator('.obj-choix :checked').inputValue(), 'courses', 'le dessin touché est déjà choisi');
      await w.getByRole('button', { name: 'Plus', exact: true }).click();
      assert.equal(await w.getByLabel('Nombre à atteindre').inputValue(), '110');
      await page.keyboard.press('Shift+Tab'); // du + au champ, puis au −, puis aux dessins : les flèches changent de type
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('ArrowRight');
      assert.equal(await w.locator('.obj-choix :checked').inputValue(), 'seances', 'flèches du clavier');
      await w.locator('.obj-choix label', { hasText: 'Autre' }).click();
      assert.ok(await w.getByLabel('Titre de ton objectif').evaluate(n => n === document.activeElement), 'on écrit le titre tout de suite');
      await page.keyboard.type('Jours <b>sans</b> sucre');
      await w.getByLabel('Nombre à atteindre').fill('40');
      assert.equal(db.rows.objectif, undefined, 'rien d’enregistré avant « Commencer »');
      await w.getByRole('button', { name: 'Commencer' }).click();
      const o = await enBase(d => d?.cle === 'autre', 'objectif choisi');
      assert.deepEqual([o.titre, o.N, o.n, o.debut, o.jours], ['Jours <b>sans</b> sucre', 40, 0, jour(), []]);
      const plus = w.locator('.obj-scene .obj-plus');
      await plus.waitFor();
      assert.equal(await w.locator('.obj-scene .obj-nom-texte').textContent(), 'Jours <b>sans</b> sucre', 'le titre reste du texte');
      assert.equal(await w.locator('b b, h2 b').count(), 0);
      assert.equal(await w.locator('.obj-scene .obj-sur').textContent(), '/40');
      // Trois clics rapides comptent tous ; une seule case s'allume.
      for (let i = 0; i < 3; i++) await plus.click();
      await enBase(d => d.n === 3, 'trois clics rapides');
      assert.deepEqual(db.rows.objectif.jours, [0]);
      await chiffre('3');
      await w.locator('.obj-scene .obj-annuler').click();
      await enBase(d => d.n === 2, 'annuler');
      await w.locator('.obj-scene .obj-annuler').waitFor({ state: 'hidden' });
      // Autre nombre : au clavier, puis en retirant.
      const autre = w.getByRole('button', { name: 'Autre nombre' });
      await autre.click();
      await page.keyboard.press('Escape');
      assert.ok(await w.evaluate(n => n.classList.contains('zoomed')), 'Échap ferme la saisie, pas le widget');
      await autre.click();
      await page.keyboard.type('5');
      await page.keyboard.press('Enter');
      await enBase(d => d.n === 7, '+5');
      await chiffre('7');
      await autre.click();
      await page.keyboard.type('-3');
      await w.getByRole('button', { name: 'Retirer' }).click();
      await enBase(d => d.n === 4, '−3');
      assert.deepEqual(db.rows.objectif.jours, [0]);
      // Changer le nombre garde l'avancée.
      await w.getByRole('button', { name: 'Changer' }).click();
      await w.getByLabel('Nombre à atteindre').fill('50');
      await w.getByRole('button', { name: 'Enregistrer' }).click();
      const p = await enBase(d => d.N === 50, 'nombre corrigé');
      assert.deepEqual([p.n, p.jours, p.titre], [4, [0], o.titre]);
      await page.keyboard.press('Escape');
      await zoome('objectif', false);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await chiffre('4', '.obj-carte');
      assert.equal(await w.locator('h2').textContent(), o.titre, 'le widget porte le nom de l’objectif');
      await fermer();
    },
    // La carte fermée : +1 sans l'ouvrir, « J'ai lu », le dernier pas et la fête.
    async carte() {
      const { page, db, w, zoome, enBase, chiffre, fermer } = await ouvrir('carte', { objectif: [but('courses', 100, 99), 0, 0, 4, 3], 'objectif--2': [LIVRES, 4, 0, 4, 3] }, { plan: 'pro' });
      const livres = page.locator('[data-instance="objectif--2"]'), peu = livres.locator('.obj-carte .obj-peu');
      await peu.click();
      await enBase(d => d.peu.includes(100), 'lecture notée', 'objectif--2');
      assert.equal(db.rows['objectif--2'].n, 5, 'une lecture ne compte pas un livre');
      await livres.locator('.obj-peu[aria-pressed=true]').first().waitFor();
      await peu.click();
      await enBase(d => !d.peu.includes(100), 'lecture retirée', 'objectif--2');
      await livres.locator('.obj-carte .obj-plus').click();
      const l = await enBase(d => d.n === 6, 'livre fini', 'objectif--2');
      assert.ok(l.jours.includes(100));
      await page.waitForFunction(() => document.querySelector('[data-instance="objectif--2"] .obj-carte .obj-peu').disabled);
      await w.locator('.obj-carte .obj-plus').click();
      await enBase(d => d.n === 100 && d.fini === jour(), 'objectif atteint');
      await chiffre('100', '.obj-carte');
      await w.locator('.obj-carte .obj-fin').waitFor();
      assert.match(await w.locator('.obj-carte .obj-fin').textContent(), /^Atteint le /);
      assert.equal(await w.locator('.obj-carte .obj-plus').isVisible(), false);
      assert.equal(await page.locator('.widget.zoomed').count(), 0, 'les boutons de la carte ne l’ouvrent pas');
      // Appui long sur la carte : on range le tableau, et un clic sur +1 ne compte plus.
      const r = await livres.locator('.obj-carte .obj-plus').boundingBox(), coin = await livres.boundingBox();
      await page.mouse.move(coin.x + 40, coin.y + coin.height - 12);
      await page.mouse.down();
      await page.waitForFunction(() => document.body.classList.contains('pages-editing'));
      await page.mouse.up();
      await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.body.classList.contains('pages-editing'));
      assert.equal(db.rows['objectif--2'].n, 6, 'ranger ne fait pas avancer');
      await livres.locator('.obj-carte .obj-plus').click();
      await enBase(d => d.n === 7, 'le bouton remarche ensuite', 'objectif--2');
      // Un nouvel objectif repart de zéro ; « Annuler » rend l'ancien.
      await w.locator('.t-face').click({ position: { x: 30, y: 30 } });
      await zoome();
      await w.getByRole('button', { name: 'Nouvel objectif' }).click();
      await w.getByRole('button', { name: 'Commencer' }).click();
      await enBase(d => d.n === 0 && d.debut === jour(), 'nouvelle année');
      await w.locator('.obj-scene .obj-annuler').click();
      await enBase(d => d.n === 100 && d.fini === jour(), 'l’ancien objectif revient');
      await fermer();
    },
    // Réservé à Pro, trois au plus ; ceux déjà posés restent derrière un cadenas après un retour en Gratuit.
    async limites() {
      const g = await ouvrir('gratuit', {}, { plan: 'gratuit' });
      const ferme = await catalogue(g.page);
      assert.equal(await ferme.getByRole('button', { name: 'Ajouter : Objectif de l’année' }).count(), 0);
      await ferme.getByRole('button', { name: 'Débloquer avec Pro' }).click();
      await g.page.waitForSelector('#paywall[open]');
      await g.fermer();
      const p = await ouvrir('pro', { objectif: [SUCRE, 0, 0, 2, 3] }, { plan: 'pro' });
      const vue = await catalogue(p.page);
      for (const n of [2, 3]) {
        await vue.getByRole('button', { name: 'Ajouter un objectif' }).click();
        await vue.getByRole('button', { name: 'Ajouter : Objectif de l’année' }).click();
        for (let i = 0; i < 50 && p.db.rows.ecran.widgets.length < n; i++) await p.page.waitForTimeout(100);
      }
      assert.deepEqual(p.db.rows.ecran.widgets, ['objectif', 'objectif--2', 'objectif--3']);
      assert.match(await vue.textContent(), /3 objectifs, c’est le maximum/);
      assert.equal(await vue.getByRole('button', { name: 'Ajouter un objectif' }).count(), 0);
      assert.match(await vue.textContent(), /Exemplaire 1 · Jours sans sucre.*Exemplaire 2 · à choisir/s);
      p.db.abonnement = null;
      await p.page.reload({ waitUntil: 'domcontentloaded' });
      await p.page.waitForFunction(() => document.querySelectorAll('.widget[data-verrou]').length === 3);
      assert.deepEqual(p.db.rows.ecran.widgets, ['objectif', 'objectif--2', 'objectif--3']);
      await p.fermer();
    },
    // Zvi, sept jours sans rien : une bulle pour les comptes sans le chat, le message du chat pour les autres.
    async zvi() {
      const vieux = { ...COURSES, jours: [3, 90] };
      const { page, db, enBase, fermer } = await ouvrir('zvi', { objectif: [vieux, 0, 0, 4, 3] });
      const bulle = page.locator('.obj-bulle');
      await bulle.waitFor({ timeout: 15000 });
      assert.equal(await bulle.locator('p').textContent(), 'On va courir, même dix minutes ?');
      assert.equal(await page.evaluate(() => window.renzviZviRappel(true)), null, 'il ne le redit pas');
      await bulle.getByRole('button', { name: 'C’est fait' }).click();
      await enBase(d => d.n === 48 && d.jours.includes(100), 'la réponse avance d’un cran');
      await page.waitForFunction(() => !document.querySelector('.obj-zvi'));
      await fermer();
      const c = await ouvrir('zvichat', { objectif: [{ ...LIVRES, jours: [3], peu: [] }, 0, 0, 4, 3] }, { query: '&labo=1' });
      await c.page.waitForFunction(() => window.renzviZviRappel);
      const dit = await c.page.evaluate(id => {
        // Son bonjour est déjà passé (avant 5 h, sa journée est celle de la veille) : c'est le tour du rappel.
        localStorage.setItem(`flowzvi:zvi-phrases:${id}`, JSON.stringify({ accueil: Q.plus(Q.aujourdhui(), new Date().getHours() < 5 ? -1 : 0), t: 0 }));
        const r = window.renzviZviRappel();
        r?.action?.faire();
        return r && { texte: r.texte, libelle: r.action?.libelle };
      }, 'demo-plein-zvichat');
      assert.deepEqual(dit, { texte: 'On lit quelques pages ce soir ?', libelle: 'J’ai lu' });
      await c.enBase(d => d.n === 5 && d.peu.includes(100), 'une lecture notée, pas un livre');
      assert.equal(await c.page.locator('.obj-zvi').count(), 0, 'pas deux Zvi à la fois');
      await c.fermer();
    },
    // Chaque thème : la carte remplace le contenu, rien ne se chevauche, la vue ouverte tient dans le panneau.
    async themes() {
      for (const [modele, theme] of [['pixel'], ['glow'], ['minimal'], ['glass', 'dark'], ['glass', 'light'], ['classique', 'light'], ['illustratif', 'dark']]) {
        const nom = `${modele}${theme ?? ''}`;
        const { page, w, zoome, fermer } = await ouvrir(nom, { objectif: [LIVRES, 0, 0, 4, 3], 'objectif--2': [COURSES, 4, 0, 2, 3], 'objectif--3': [SUCRE, 6, 0, 2, 3], 'objectif--4': [null, 8, 0, 4, 3], 'objectif--5': [FINI, 0, 3, 4, 3], 'objectif--6': [FINI, 4, 3, 2, 3], 'objectif--7': [null, 6, 3, 2, 3], 'objectif--8': [but('euros', 1000, 430), 8, 3, 4, 6] }, { look: { modele, theme } });
        await page.waitForTimeout(500);
        const etat = await w.evaluate(n => [getComputedStyle(n.querySelector('.t-face')).display, getComputedStyle(n.querySelector('.body')).display]);
        assert.deepEqual(etat, ['block', 'none'], `${nom} : la carte dessinée remplace le contenu`);
        assert.deepEqual(await page.locator('[data-widget=objectif]').evaluateAll(chevauchements), [], nom);
        const petits = await page.locator('.obj-carte button').evaluateAll(l => l.filter(b => b.checkVisibility()).map(b => b.getBoundingClientRect()).filter(r => r.height < 43.5 || r.width < 43.5).length);
        assert.equal(petits, 0, `${nom} : boutons d’au moins 44 px`);
        await w.locator('.t-face').click({ position: { x: 30, y: 60 } });
        await zoome();
        const place = await w.locator('.obj-scene').evaluate(n => { const B = n.parentElement, r = n.getBoundingClientRect(), b = B.getBoundingClientRect(); return [B.scrollHeight - B.clientHeight, Math.round(r.width - b.width), n.dataset.format]; });
        assert.deepEqual(place, [0, 0, 'pc'], `${nom} : la vue ouverte tient sans défiler`);
        for (const b of ['+1', 'Autre nombre', 'J’ai lu', 'Changer']) assert.ok(await w.locator('.body button', { hasText: b }).isVisible(), `${nom} : ${b}`);
        // Livre retiré : quatre boutons, « Annuler » réduit à sa flèche. Livre compté : « Annuler » en toutes lettres, à la place de « J'ai lu ».
        await w.getByRole('button', { name: 'Autre nombre' }).click();
        await page.keyboard.type('-1');
        await page.keyboard.press('Enter');
        const annuler = w.locator('.obj-scene').getByRole('button', { name: 'Annuler', exact: true });
        await annuler.waitFor();
        let r = await w.locator('.obj-rang').evaluate(rangee);
        assert.deepEqual(r.boutons, ['+1', 'Autre nombre', 'J’ai lu', 'Annuler'], nom);
        assert.ok(r.depasse <= 12, `${nom} : quatre boutons, ${r.depasse} px de trop`);
        await w.locator('.obj-scene .obj-plus').click();
        await w.locator('.obj-scene .obj-peu').waitFor({ state: 'hidden' });
        await annuler.waitFor();
        r = await w.locator('.obj-rang').evaluate(rangee);
        assert.deepEqual(r, { boutons: ['+1', 'Autre nombre', 'Annuler'], depasse: 0 }, nom);
        await fermer();
      }
    },
    // Petit portable, tablettes, téléphone couché : les autres tailles de carte.
    async tailles() {
      const { page, w, zoome, fermer } = await ouvrir('tailles', { objectif: [LIVRES, 0, 0, 4, 3], 'objectif--2': [COURSES, 4, 0, 2, 3], 'objectif--3': [but('euros', 1000, 430), 6, 0, 2, 3], 'objectif--4': [null, 8, 0, 4, 3], 'objectif--5': [FINI, 0, 3, 4, 3], 'objectif--6': [FINI, 4, 3, 2, 3], 'objectif--7': [null, 6, 3, 2, 3], 'objectif--8': [SUCRE, 8, 3, 4, 6] });
      for (const modele of ['glow', 'pixel', 'minimal']) {
        await page.evaluate(m => { document.documentElement.dataset.modele = m; }, modele);
        for (const [width, height] of [[1536, 730], [1920, 1080], [1024, 768], [820, 1180], [768, 1024], [390, 844], [320, 568]]) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(260);
          assert.deepEqual(await page.locator('[data-widget=objectif]').evaluateAll(chevauchements), [], `${modele} ${width}×${height}`);
        }
      }
      // La vue ouverte suit la fenêtre, et ne défile pas dans le vide quand elle est réduite.
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.locator('[data-instance=objectif] .t-face').click({ position: { x: 30, y: 30 } });
      await zoome();
      for (const [width, height] of [[1280, 620], [1024, 768], [768, 1024], [390, 844], [320, 568]]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(260);
        assert.ok(await w.locator('.body').evaluate(n => n.scrollHeight - n.clientHeight <= 1 && n.scrollWidth - n.clientWidth <= 1), `ouvert ${width}×${height} : rien à faire défiler`);
      }
      await fermer();
    },
    // Téléphone : plein écran, tout sous le pouce, rien ne déborde en largeur, même sur un très petit écran.
    async telephone() {
      for (const [modele, width, height] of [['pixel', 390, 844], ['minimal', 390, 664], ['glow', 320, 568], ['glass', 430, 932]]) {
        const nom = `tel${modele}`, { page, w, zoome, enBase, fermer } = await ouvrir(nom, { objectif: [LIVRES, 0, 0, 4, 3] }, { look: { modele, theme: 'dark' }, viewport: { width, height }, isMobile: true, hasTouch: true });
        await w.locator('.t-face').tap({ position: { x: 30, y: 60 } });
        await zoome();
        const verifie = async quoi => {
          const r = await w.evaluate(n => { const V = innerWidth, l = [...n.querySelectorAll('.obj-scene :is(button,input:not(.sr),label),.obj-changer,.zoom-back')].filter(b => b.checkVisibility()).map(b => ({ t: (b.ariaLabel || b.textContent || b.className).trim(), r: b.getBoundingClientRect() })); return { deborde: document.documentElement.scrollWidth - V, dehors: l.filter(({ r }) => r.left < 0 || r.right > V + .5).map(x => x.t), petits: l.filter(({ r }) => Math.min(r.width, r.height) < 36).map(({ t, r }) => `${t} ${Math.round(r.width)}×${Math.round(r.height)}`) }; });
          assert.deepEqual(r, { deborde: 0, dehors: [], petits: [] }, `${nom} : ${quoi}`);
        };
        await verifie('objectif');
        await w.getByRole('button', { name: 'Autre nombre' }).tap();
        await verifie('saisie');
        await w.getByRole('button', { name: 'Fermer la saisie' }).tap();
        await w.getByRole('button', { name: 'Changer' }).tap();
        await w.locator('.obj-choix label', { hasText: 'Autre' }).tap();
        await verifie('choix');
        await w.getByRole('button', { name: 'Retour', exact: true }).tap();
        await w.locator('.obj-scene .obj-plus').tap();
        await enBase(d => d.n === 6, '+1 au doigt');
        await w.locator('.obj-scene .obj-annuler').waitFor();
        assert.equal((await w.locator('.obj-rang').evaluate(rangee)).depasse, 0, `${nom} : « Annuler » dans la marge`);
        await w.getByRole('button', { name: 'Autre nombre' }).tap();
        await w.locator('.obj-rang .obj-champ').fill('-1');
        await w.getByRole('button', { name: 'Retirer' }).tap();
        await enBase(d => d.n === 5, 'un livre retiré');
        await verifie('après un retrait');
        await fermer();
      }
    },
    // Mouvement réduit : tout de suite l'état final, aucun pixel en vol, aucune animation qui tourne.
    async calme() {
      const { page, w, zoome, fermer } = await ouvrir('calme', { objectif: [but('courses', 100, 99), 0, 0, 4, 3] }, { look: { modele: 'pixel' }, reducedMotion: 'reduce' });
      await w.locator('.obj-carte .obj-plus').click();
      const e = await w.evaluate(n => ({ n: n.querySelector('.obj-carte .obj-n span').textContent, toile: n.querySelector('.obj-carte canvas').width, anims: n.querySelector('.obj-carte').getAnimations({ subtree: true }).length }));
      assert.deepEqual(e, { n: '100', toile: 0, anims: 0 });
      assert.match(await w.locator('.obj-carte [role=status]').textContent(), /^Objectif atteint : 100\s?courses$/);
      await w.locator('.t-face').click({ position: { x: 30, y: 60 } });
      await zoome();
      await w.getByRole('button', { name: 'Nouvel objectif' }).click();
      await w.getByRole('button', { name: 'Commencer' }).click();
      assert.equal(await w.locator('.obj-scene .obj-n span').first().textContent(), '0');
      await fermer();
    },
  };

  const demandes = process.argv.slice(2), file = Object.keys(GROUPES).filter(g => !demandes.length || demandes.includes(g)), rates = [];
  // Deux groupes à la fois : plus vite, sans surcharger l'ordinateur.
  await Promise.all([0, 1].map(async () => {
    for (let g; (g = file.shift());) {
      const t = Date.now();
      try { await GROUPES[g](); console.log(`✓ ${g} (${((Date.now() - t) / 1000).toFixed(0)} s)`); } catch (e) { rates.push(g); console.log(`✗ ${g} : ${String(e.message).slice(0, 900)}\n${String(e.stack).split('\n').filter(l => l.includes('objectif.check')).slice(0, 3).join('\n')}`); }
    }
  }));
  await browser.close();
  srv.close?.();
  assert.deepEqual(erreurs, [], 'aucune erreur dans la page');
  if (rates.length) { console.error(`objectif : ${rates.join(', ')}`); process.exit(1); }
  console.log('objectif.check OK');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
