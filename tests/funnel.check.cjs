// Funnel des nouveaux comptes (site/dash/funnel.js) sur le serveur de démo (Supabase simulé, profil « nouveau ») :
// parcours étudiant avec date d'exam (widgets cochés et posés, compte à rebours rempli, thème, réponses gardées), branche Créatif
// (autres questions, page « Travail »), « Passer » (tableau par défaut), et ça ne revient pas au rechargement.
// Lancement : NODE_PATH=~/pw/node_modules node tests/funnel.check.cjs [dossier-captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

(async () => {
  const srv = await start();
  const browser = await chromium.launch();
  const shots = process.argv[2];
  const errors = [];
  const open = async (bac, viewport = { width: 390, height: 844 }) => {
    const page = await (await browser.newContext({ locale: 'fr-FR', viewport })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${srv.url}/dashboard.html?profil=nouveau&bac=${bac}`);
    await page.waitForSelector('.funnel h1');
    return page;
  };
  const shot = async (page, name) => { if (shots) { await page.waitForTimeout(900); await page.screenshot({ path: `${shots}/${name}.png` }); } };
  const titre = page => page.locator('.funnel h1').textContent();
  const choisir = (page, name) => page.locator('.funnel').getByRole('button', { name, exact: false }).first().click();
  const suite = (page, name = 'Continuer') => page.locator('.funnel').getByRole('button', { name, exact: true }).click();
  // Rôle et source : une touche suffit, l'écran suivant arrive tout seul.
  const toucher = async (page, name) => { const avant = await titre(page); await choisir(page, name); await page.waitForFunction(t => document.querySelector('.funnel h1').textContent !== t, avant); };
  // Le calendrier : jusqu'au bon mois, puis le jour.
  const jour = async (page, n) => {
    const j = page.locator(`.fn-jour[data-date="${iso(n)}"]`);
    const avant = page.getByRole('button', { name: 'Mois précédent' });
    while (!await j.count() && await avant.isEnabled()) await avant.click();
    for (let i = 0; i < 3 && !await j.count(); i++) await page.getByRole('button', { name: 'Mois suivant' }).click();
    await j.click();
    assert.equal(await j.getAttribute('aria-pressed'), 'true');
  };
  // Les offres, juste après « Voilà ton tableau » ; la vente est fermée : seul Gratuit se choisit.
  const offresPuisGratuit = async page => {
    await suite(page);
    assert.match(await titre(page), /quelle offre/);
    assert.equal(await page.locator('.of-carte').count(), 3);
    await suite(page, 'Continuer en gratuit');
    assert.match(await page.locator('.of-noyade h1').textContent(), /^Bienvenue/);
  };
  const enregistre = page => page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
  // Ses widgets : cocher, ce qui est coché, les cartes posées dans l'aperçu, et des cartes à leur taille : sans chevauchement, dans la page, bloc au milieu.
  const tuile = (page, type) => page.locator(`.fn-tuiles [data-type=${type}]`).click();
  const coches = async page => (await page.locator('.fn-tuiles [aria-pressed=true]').evaluateAll(l => l.map(b => b.dataset.type))).sort();
  const posees = async page => (await page.locator('.fv-tableau > .widget').evaluateAll(l => l.map(c => c.dataset.widget))).sort();
  const rangee = d => {
    const cases = Array(144).fill(0), l = Object.values(d), dit = JSON.stringify(d);
    for (const { c, r, w, h } of l) {
      assert.ok(w <= 4 && (h === 4 || h === 8) && c >= 0 && r >= 0 && c + w <= 12 && r + h <= 12, `taille et place : ${dit}`);
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) cases[y * 12 + x]++;
    }
    assert.ok(cases.every(n => n <= 1), `chevauchement : ${dit}`);
    // Le bloc est au milieu, chaque rangée aussi : jamais de trou d'un seul côté ni entre deux cartes.
    assert.equal(Math.min(...l.map(q => q.r)), 12 - Math.max(...l.map(q => q.r + q.h)), `milieu en hauteur : ${dit}`);
    for (let y = 0; y < 12; y++) assert.match(cases.slice(y * 12, y * 12 + 12).join(''), /^(0*)1*\1$/, `rangée ${y} : ${dit}`);
  };
  const iso = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv');

  // Les 511 choix possibles : toujours bien rangés, avec exactement ce qui est coché.
  {
    const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'site', 'dashboard.html'), 'utf8');
    const { rangerPage, melanger, ORDRE } = new Function(`${html.slice(html.indexOf('  const ORDRE = ['), html.indexOf('  const CONSEIL = {'))}; return { rangerPage, melanger, ORDRE };`)();
    for (let m = 1; m < 512; m++) {
      const choix = ORDRE.filter((_, i) => m >> i & 1), vus = new Set();
      for (let essai = 0; essai < 40; essai++) {
        const ordre = melanger(), d = rangerPage(choix, ordre);
        assert.deepEqual([...ordre].sort(), [...ORDRE].sort());
        assert.deepEqual(d, rangerPage(choix, ordre), 'même ordre, même tableau');
        assert.deepEqual(Object.keys(d).sort(), [...choix].sort());
        rangee(Object.fromEntries(Object.entries(d).map(([k, [c, r, w, h]]) => [k, { c, r, w, h }])));
        if (d.bonjour) for (const [c, r] of Object.values(d)) assert.ok(d.bonjour[0] <= c && d.bonjour[1] <= r, `Bonjour en haut à gauche : ${JSON.stringify(d)}`);
        vus.add(JSON.stringify(Object.entries(d).sort()));
      }
      if (choix.length > 3) assert.ok(vus.size > 1, `plusieurs rangements : ${choix}`);
    }
  }

  // PARTIE=parcours ou PARTIE=offres : une moitié seulement, pour les lancer côte à côte.
  const partie = process.env.PARTIE;
  if (partie !== 'offres') {
  // Étudiant, objectifs exams + concentration, exam dans 12 jours, Pixel, TikTok.
  {
    const page = await open('etudiant');
    assert.match(await titre(page), /Bienvenue/);
    assert.equal((await posees(page)).length, 7, 'le tableau se voit dès l’accueil, sur téléphone aussi');
    await shot(page, '1-bienvenue');
    await suite(page, 'Commencer');
    assert.equal(await titre(page), 'Tu es plutôt…');
    assert.equal(await page.getByRole('button', { name: 'Continuer', exact: true }).count(), 0, 'une touche suffit');
    await shot(page, '2-role');
    // Le choix se voit tout de suite ; revenir en arrière pendant l'attente annule le passage à la suite.
    assert.equal(await page.evaluate(() => { const b = document.querySelector('.fn-case'); b.click(); const vu = b.getAttribute('aria-pressed'); document.querySelector('.fn-haut .fn-retour').click(); return vu; }), 'true');
    await page.waitForTimeout(900);
    assert.match(await titre(page), /Bienvenue/);
    await suite(page, 'Commencer');
    await toucher(page, 'Étudiant');
    assert.match(await titre(page), /gagner quoi/);
    await choisir(page, 'Réussir mes exams');
    await choisir(page, 'Me concentrer');
    await shot(page, '3-buts');
    await suite(page);
    assert.match(await titre(page), /prochain exam/);
    await page.getByLabel('Nom de l’exam').fill('Partiel de droit civil');
    assert.equal(await page.getByRole('button', { name: 'Continuer', exact: true }).isDisabled(), true, 'il faut un jour');
    assert.equal(await page.getByRole('button', { name: 'Mois précédent' }).isDisabled(), true, 'jamais dans le passé');
    if (iso(0).slice(8) !== '01') assert.equal(await page.locator(`.fn-jour[data-date="${iso(0).slice(0, 8)}01"]`).isDisabled(), true, 'un jour passé ne se choisit pas');
    await jour(page, 12);
    assert.equal(await page.locator('.fn-dans').textContent(), 'Partiel de droit civil, dans 12 jours');
    // Au clavier : une semaine plus loin, change de mois au besoin.
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.date), iso(19));
    await jour(page, 0); assert.match(await page.locator('.fn-dans').textContent(), /aujourd’hui$/);
    await jour(page, 1); assert.match(await page.locator('.fn-dans').textContent(), /demain$/);
    await jour(page, 12);
    await shot(page, '4-examen');
    await suite(page);
    assert.match(await titre(page), /Ton style/);
    assert.equal(await page.getByRole('button', { name: 'Minimal Dark' }).getAttribute('aria-pressed'), 'true', 'Minimal Dark proposé par défaut');
    assert.equal(await page.locator('.fn-styles .fn-vignette').count(), 7);
    assert.deepEqual(await page.locator('.fn-styles span').evaluateAll(l => Promise.all(l.map(async n => { const i = new Image(); i.src = n.style.backgroundImage.slice(5, -2); await i.decode().catch(() => {}); return i.naturalWidth > 0; }))), Array(7).fill(true), 'chaque style a son image');
    await choisir(page, 'Pixel');
    await shot(page, '5-style');
    await suite(page);
    assert.match(await titre(page), /Ton fond/);
    assert.equal(await page.getByRole('button', { name: 'Lagune' }).getAttribute('aria-pressed'), 'true', 'Lagune proposé par défaut');
    await choisir(page, 'Noir');
    assert.equal(await page.getByRole('button', { name: 'Noir' }).getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('.fn-vue').evaluate(n => n.style.backgroundImage), /fond-noir/);
    await shot(page, '5b-fond');
    await suite(page);
    // Ses widgets : l'exam donné a déjà sa carte, chaque case cochée pose une vraie carte en haut, « Passer » coche ceux du profil.
    assert.match(await titre(page), /Tes widgets/);
    assert.deepEqual(await coches(page), ['compte']);
    assert.match(await page.locator('.fv-tableau [data-widget=compte]').textContent(), /12j.*Partiel de droit civil/s);
    await tuile(page, 'compte');
    assert.equal(await page.locator('.fv-vide').isVisible(), true);
    assert.equal(await page.getByRole('button', { name: 'Continuer', exact: true }).isDisabled(), true, 'au moins un widget');
    await tuile(page, 'notes');
    assert.deepEqual(await posees(page), ['notes']);
    assert.equal(await page.locator('.fv-vide').isVisible(), false);
    assert.equal(await page.getByRole('button', { name: 'Mélanger' }).isVisible(), false, 'rien à mélanger avec une carte');
    await suite(page, 'Choisis pour moi');
    const place = () => page.locator('.fv-tableau > .widget').evaluateAll(l => l.map(c => `${c.dataset.widget} ${c.style.left} ${c.style.top}`).sort().join());
    for (let i = 0; i < 4; i++) {
      const avant = await place();
      await page.getByRole('button', { name: 'Mélanger' }).click();
      assert.notEqual(await place(), avant, 'Mélanger change toujours le rangement');
    }
    assert.deepEqual(await coches(page), ['bonjour', 'cahier', 'cartes', 'compte', 'minuteur', 'taches', 'vol']);
    await tuile(page, 'heure');
    await tuile(page, 'heure');
    assert.deepEqual(await posees(page), await coches(page));
    assert.ok(await page.locator('.fv-tableau').evaluate(t => t.closest('[inert]') && [...t.children].every(c => c.querySelector('.t-face')?.childElementCount)), 'de vraies cartes dessinées, qui ne répondent pas');
    await shot(page, '5c-widgets');
    await suite(page);
    assert.match(await titre(page), /connu Folva/);
    await shot(page, '6-source');
    await toucher(page, 'TikTok');
    assert.equal(await titre(page), 'Voilà ton tableau.');
    assert.equal(await page.locator('.fn-sous').textContent(), 'Partiel de droit civil, c’est dans 12 jours. Ton compte à rebours tourne déjà.');
    assert.equal((await posees(page)).length, 7, 'l’écran final montre le tableau choisi');
    const apercuFin = await page.locator('.fv-tableau').evaluate(t => { const L = t.offsetWidth + 14, H = t.offsetHeight + 14;
      return Object.fromEntries([...t.querySelectorAll(':scope > .widget')].map(b => [b.dataset.widget, [b.offsetLeft / L, b.offsetTop / H, (b.offsetWidth + 14) / L, (b.offsetHeight + 14) / H].map(n => Math.round(n * 12))])); });
    await shot(page, '7-fin');
    await offresPuisGratuit(page);
    await page.waitForSelector('.funnel', { state: 'detached' });
    await page.waitForSelector('#board .widget:not([hidden])');
    await enregistre(page);
    const db = srv.bac('nouveau', 'etudiant');
    const ecran = db.ecran ?? db.rows?.ecran;
    assert.equal(ecran.look.modele, 'pixel');
    assert.deepEqual(ecran.profil, { role: 'etudiant', buts: ['exams', 'focus'], detail: null, source: 'TikTok' });
    const study = ecran.widgets.filter(id => ecran.where[id] === 'study');
    assert.ok(study.length <= 8, `8 widgets au plus : ${study}`);
    for (const id of ['compte', 'cahier', 'cartes', 'minuteur', 'vol', 'taches']) assert.ok(study.includes(id), `${id} dans Study : ${study}`);
    const compte = db.compte ?? db.rows?.compte;
    assert.equal(compte.items[0].title, 'Partiel de droit civil');
    assert.equal(compte.items[0].date, iso(12));
    assert.deepEqual(ecran.pages.map(p => p.name), ['Study'], 'Gratuit : un seul mode');
    assert.equal(ecran.wallpaper, 'noir');
    const places = ecran.vues.places.pages.study;
    assert.equal(places.g, 2);
    assert.deepEqual([places.d.bonjour.c, places.d.bonjour.r], [0, 2], 'Bonjour en haut à gauche');
    assert.deepEqual(Object.fromEntries(Object.entries(places.d).map(([id, q]) => [id.split(':')[0], [q.c, q.r, q.w, q.h]])), apercuFin, 'le vrai tableau est rangé comme l’aperçu');
    rangee(places.d);
    assert.deepEqual((db.taches ?? db.rows?.taches).items.map(x => x.text), ['Importer un cours', 'Créer mes cartes', '25 min de focus']);
    await shot(page, '8-tableau');
    // Au rechargement, le funnel ne revient pas.
    await page.reload();
    await page.waitForSelector('#board .widget:not([hidden])');
    assert.equal(await page.locator('.funnel').count(), 0);
    await page.context().close();
  }

  // « Prendre ce tableau » sur la page étudiante : pas de questions, le tableau de la photo dans le style choisi. Un style inconnu est ignoré.
  for (const [style, fond, theme] of [['pixel', 'aube', 'light'], ['glow', 'lavande', 'dark'], ['constructor', null]]) {
    const context = await browser.newContext({ locale: 'fr-FR', viewport: { width: 1440, height: 900 } }), page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(s => { if (!sessionStorage.vu) { sessionStorage.vu = 1; localStorage.setItem('renzvi:tableau', `etudiant:${s}`); } }, style);
    await page.goto(`${srv.url}/dashboard.html?profil=nouveau&bac=pris${style}&pages`);
    await page.waitForSelector('.funnel h1');
    if (!fond) { assert.match(await titre(page), /Bienvenue/); await context.close(); continue; }
    assert.equal(await titre(page), 'Voilà ton tableau.');
    assert.match(await page.locator('.fn-sous').textContent(), /que tu as pris/);
    assert.equal((await posees(page)).length, 9, 'huit widgets et Bonjour');
    await shot(page, `9-pris${style}`);
    await offresPuisGratuit(page);
    await page.waitForSelector('.funnel', { state: 'detached' });
    await page.waitForSelector('#board .widget:not([hidden])');
    await enregistre(page);
    const db = srv.bac('nouveau', `pris${style}`), ecran = db.ecran ?? db.rows?.ecran;
    assert.deepEqual([ecran.look.modele, ecran.look.theme, ecran.wallpaper], [style, theme, fond]);
    assert.deepEqual(ecran.widgets.filter(id => ecran.where[id] === 'study').sort(), ['cahier', 'cartes', 'compte', 'heure', 'minuteur', 'notes', 'taches', 'vol']);
    assert.deepEqual(ecran.vues.places.pages.study.d.heure, { p: 0, c: 10, r: 0, w: 2, h: 3 });
    assert.equal(await page.evaluate(() => localStorage.getItem('renzvi:tableau')), null, 'le choix ne sert qu’une fois');
    await shot(page, `10-pris-${style}-tableau`);
    await context.close();
  }

  // Créatif : d'autres objectifs et une autre question ; pas de date d'exam ; la page s'appelle « Travail ».
  {
    const page = await open('creatif');
    await suite(page, 'Commencer');
    await toucher(page, 'Créatif');
    assert.ok(await page.getByRole('button', { name: /Trouver l’inspiration/ }).isVisible());
    assert.equal(await page.getByRole('button', { name: /Réussir mes exams/ }).count(), 0);
    await choisir(page, 'Finir mes projets');
    await suite(page);
    assert.match(await titre(page), /Ton style/, 'pas de question d’exam pour un créatif');
    // Retour arrière : la réponse précédente est gardée.
    await page.getByRole('button', { name: 'Question précédente' }).click();
    assert.equal(await page.getByRole('button', { name: /Finir mes projets/ }).getAttribute('aria-pressed'), 'true');
    await suite(page);
    await suite(page);
    // Fond : sa propre photo, envoyée comme dans Personnaliser.
    assert.match(await titre(page), /Ton fond/);
    await page.locator('.funnel input[type=file]').setInputFiles(require('node:path').join(__dirname, '..', 'site', 'assets', 'peint-aube.jpg'));
    await page.waitForFunction(() => document.querySelector('.fn-vignette.perso')?.getAttribute('aria-pressed') === 'true');
    assert.match(await page.locator('.fn-vue').evaluate(n => n.style.backgroundImage), /blob:/);
    await suite(page);
    for (const w of ['notes', 'taches', 'heure']) await tuile(page, w);
    await suite(page);
    await suite(page, 'Passer cette question');
    assert.deepEqual(await posees(page), ['heure', 'notes', 'taches']);
    await offresPuisGratuit(page);
    await page.waitForSelector('#board .widget:not([hidden])');
    await enregistre(page);
    const db = srv.bac('nouveau', 'creatif');
    const ecran = db.ecran ?? db.rows?.ecran;
    assert.equal(ecran.pages[0].name, 'Travail');
    assert.equal(ecran.profil.source, null, 'la source est facultative');
    assert.equal(ecran.wallpaper, 'perso');
    assert.ok([...db.files.keys()].some(k => k.startsWith('fonds/')), 'photo envoyée dans le stockage');
    assert.ok(await page.evaluate(() => document.body.classList.contains('has-wall')));
    assert.deepEqual(ecran.widgets.filter(id => ecran.where[id] === 'study').sort(), ['heure', 'notes', 'taches'], 'seulement ce qui est coché');
    assert.equal(ecran.bonjour, false, 'Bonjour pas coché');
    rangee(ecran.vues.places.pages.study.d);
    assert.equal((db.notes ?? db.rows?.notes).text, 'Idée\nÀ qui ça parle\nLa première version');
    await page.context().close();
  }

  // PC : le tableau de droite suit les réponses en direct (disposition, exam, thème, fond), sans rien enregistrer ni déborder.
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1024, height: 768 }]) {
    const page = await open(`pc${viewport.width}`, viewport), nom = `${viewport.width}`;
    const cartes = () => posees(page);
    const tient = async etape => {
      await page.waitForFunction(() => { // l'arrivée des cartes est finie et elles sont dessinées
        const v = document.querySelector('.fn-vue');
        return !v.getAnimations({ subtree: true }).some(x => x.effect.getTiming().iterations !== Infinity && x.playState === 'running') && [...v.querySelectorAll('.fv-tableau > .widget')].every(c => c.querySelector('.t-face')?.childElementCount);
      }, null, { timeout: 8000 });
      assert.deepEqual(await page.evaluate(() => {
        const f = document.querySelector('.funnel'), v = document.querySelector('.fn-vue').getBoundingClientRect(), bouton = document.querySelector('.fn-btn').getBoundingClientRect();
        const pb = [...document.querySelectorAll('.fv-tableau > .widget')].filter(c => { const r = c.getBoundingClientRect(); return r.left < v.left || r.right > v.right || r.top < v.top || r.bottom > v.bottom || !c.querySelector('.t-face')?.childElementCount; }).map(c => c.dataset.widget);
        if (f.scrollWidth > f.clientWidth) pb.push('déborde en largeur');
        if (bouton.right > v.left) pb.push('bouton sous le tableau');
        if (bouton.bottom > document.querySelector('.fn-pix').getBoundingClientRect().top + 60 || f.scrollHeight > f.clientHeight + 1) pb.push(`bouton hors de vue ou dans la vague ${bouton.bottom} ${f.scrollHeight}`);
        return pb;
      }), [], `${nom} ${etape}`);
    };
    assert.deepEqual(await page.evaluate(() => { // la vague reste sous la question, jamais sous le tableau
      const p = document.querySelector('.fn-pix'), r = p.getBoundingClientRect(), v = document.querySelector('.fn-vue').getBoundingClientRect();
      return [r.height > 0, r.right <= v.left + 1, p.querySelector('canvas').width > 0];
    }), [true, true, true]);
    await tient('bienvenue');
    await suite(page, 'Commencer');
    assert.ok(!(await cartes()).includes('cartes'));
    await toucher(page, 'Étudiant');
    await choisir(page, 'Réussir mes exams');
    assert.ok((await cartes()).includes('cartes'), 'le tableau change avec l’objectif');
    await tient('buts');
    await suite(page);
    await page.getByLabel('Nom de l’exam').fill('Partiel de droit civil');
    await jour(page, 20);
    await tient('examen');
    assert.match(await page.locator('.fn-vue').textContent(), /Partiel de droit civil/, 'compte à rebours en direct');
    await suite(page);
    for (const theme of ['Pixel', 'Glow', 'Classic', 'Pleine masse']) { await choisir(page, theme); await tient(theme); }
    await suite(page);
    await choisir(page, 'Braise');
    assert.match(await page.locator('.fn-vue').evaluate(n => n.style.backgroundImage), /braise/);
    await tient('fond');
    await shot(page, `pc-${nom}-fond`);
    assert.equal(srv.bac('nouveau', `pc${viewport.width}`).ecran?.profil, undefined, 'rien d’enregistré avant la fin');
    await suite(page);
    for (const w of ['taches', 'cahier', 'vol', 'notes', 'heure', 'minuteur', 'cartes', 'bonjour']) { await tuile(page, w); await tient(`+ ${w}`); }
    assert.equal((await posees(page)).length, 9);
    await suite(page);
    await shot(page, `pc-${nom}-source`);
    await toucher(page, 'Google');
    await tient('fin');
    await page.context().close();
  }

  }

  // Les offres : mêmes limites et prix que PLANS, annuel d'abord, vagues qui bougent, rien ne déborde ; vente fermée puis ouverte, et compte déjà abonné.
  const jusquaFin = async page => {
    await suite(page, 'Commencer');
    await toucher(page, 'Créatif');
    await choisir(page, 'Finir mes projets'); await suite(page);
    await suite(page); await suite(page);
    await suite(page, 'Choisis pour moi'); await suite(page);
    await suite(page, 'Passer cette question');
  };
  const net = t => t.replace(/\s+/g, ' ').trim();
  const essayer = async (nom, viewport, ouvert) => {
    const context = await browser.newContext({ locale: 'fr-FR', viewport }), page = await context.newPage(), envois = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/paiement?*', r => { envois.push(new URL(r.request().url()).search); return r.fulfill({ contentType: 'text/html', body: 'Page de paiement' }); });
    await page.goto(`${srv.url}/dashboard.html?profil=nouveau&bac=${nom}${ouvert ? '&whop-test' : ''}`);
    await page.waitForSelector('.funnel h1');
    await jusquaFin(page);
    await suite(page);
    const grand = viewport.width >= 1024, carte = id => page.locator(`.of-carte[data-offre=${id}]`);
    const tient = () => page.evaluate(() => {
      const f = document.querySelector('.funnel');
      return [f.scrollWidth <= f.clientWidth, [...document.querySelectorAll('.of-carte')].filter(c => c.scrollWidth > c.clientWidth + 12).map(c => c.dataset.offre)];
    });
    const prix = async () => (await page.locator('.of-prix').evaluateAll(l => l.map(x => x.firstChild.textContent))).map(net);
    assert.deepEqual(await prix(), ['0 €', '6,39 €', '11,99 €'], 'annuel d’abord');
    assert.ok(await page.locator('.of h1').evaluate(h => { const f = h.closest('.funnel'); f.scrollTop = 0; return h.getBoundingClientRect().top >= 0; }), `${nom} : le titre n’est pas coupé`);
    assert.equal(net(await page.locator('.of-rythme [aria-pressed=true]').textContent()), 'Annuel −20 %');
    await page.waitForTimeout(1600);
    if (shots) await page.screenshot({ path: `${shots}/offres-${nom}.png` });
    const textes = {}, dit = {};
    for (const id of ['gratuit', 'pro', 'worker']) {
      if (!grand) { await carte(id).click(); await page.waitForTimeout(1300); if (shots) await page.screenshot({ path: `${shots}/offres-${nom}-${id}.png` }); }
      textes[id] = await carte(id).textContent();
      if (viewport.height < 700) { await carte(id).locator('.of-mer').scrollIntoViewIfNeeded(); await page.waitForTimeout(1300); }
      const peinte = () => carte(id).locator('canvas:not(.of-zvi)').evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, s = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { n++; s = (s * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) % 1e9; } return [n / (c.width * c.height), s]; });
      const a = await peinte(); await page.waitForTimeout(300); const b = await peinte();
      assert.ok(a[0] > .15 && a[0] < .98, `${nom} ${id} : vague ${a[0]}`);
      assert.notEqual(a[1], b[1], `${nom} ${id} : la vague bouge`);
      assert.deepEqual(await tient(), [true, []], `${nom} ${id} : rien ne déborde`);
    }
    // Les limites écrites ici sont celles des offres du tableau.
    const plans = await page.evaluate(() => Object.fromEntries(Object.entries(PLANS).map(([id, p]) => [id, p.inclus.join(' | ')])));
    for (const [id, base, ecrit] of [
      ['gratuit', '1 chapitre de cours, 10 pages', '1 chapitre de cours, 10 pages'], ['gratuit', '1 page de widgets', '1 page de widgets'], ['gratuit', '3 cartes', '3 cartes écrites par l’IA'], ['gratuit', '9 widgets de base', '9 widgets de base'], ['gratuit', '1 mode', '1 mode'],
      ['pro', '5 chapitres de cours, 60 pages', '5 chapitres'], ['pro', '42 widgets', '42 widgets'], ['pro', '4 pages de widgets', '4 pages par mode'], ['pro', '6 modes', '6 modes'],
      ['worker', 'Cours illimités', 'Autant de cours que tu veux'], ['worker', '4 fois plus que Pro', '4 fois plus d’IA que Pro'], ['worker', '300 pages', 'Chapitres jusqu’à 300 pages'],
    ]) { assert.ok(plans[id].includes(base), base); assert.ok(textes[id].includes(ecrit), ecrit); }
    assert.ok(!textes.pro.includes('Zvi'), 'Pro n’annonce pas Zvi');
    await page.locator('.of-rythme button').last().click();
    assert.deepEqual(await prix(), ['0 €', '7,99 €', '14,99 €']);
    if (!grand) await carte('pro').click();
    if (ouvert) {
      await page.getByRole('button', { name: /^Prendre Pro/ }).click();
      await page.waitForURL('**/paiement?*');
      assert.deepEqual(envois, ['?offre=pro&rythme=mois']);
      const b = srv.bac('nouveau', nom);
      assert.equal((b.ecran ?? b.rows?.ecran).done, true, 'tableau enregistré avant le paiement');
      return context.close(); // la page de paiement a remplacé le tableau
    } else {
      if (grand) assert.equal(await page.getByRole('button', { name: 'Bientôt disponible' }).first().isDisabled(), true);
      assert.equal(await page.getByRole('button', { name: /^Prendre/ }).count(), 0);
      assert.equal(envois.length, 0);
    }
    await suite(page, 'Continuer en gratuit');
    if (shots) { await page.waitForTimeout(1500); await page.screenshot({ path: `${shots}/offres-${nom}-fin.png` }); }
    await page.waitForSelector('.funnel', { state: 'detached' });
    await page.waitForSelector('#board .widget:not([hidden])');
    await context.close();
  };
  if (partie !== 'parcours') {
  // Chaque cas a son bac de données : trois files côte à côte, pour finir en une minute.
  const file = async (...cas) => { for (const c of cas) await c(); };
  await Promise.all([
    file(() => essayer('offrespc', { width: 1440, height: 900 }, false), () => essayer('offrestel', { width: 375, height: 667 }, false)),
    file(() => essayer('offresbas', { width: 1440, height: 640 }, false), () => essayer('offrestelouvert', { width: 390, height: 844 }, true)),
    file(() => essayer('offrespetit', { width: 1024, height: 768 }, true), async () => {
    srv.bac('nouveau', 'abonne').abonnement = { plan: 'pro', statut: 'actif', fin: null };
    const page = await open('abonne');
    await page.waitForFunction(() => planActuel === 'pro');
    await jusquaFin(page);
    await suite(page);
    // Déjà payé : son offre, rien à acheter.
    assert.equal(await page.locator('.of h1').textContent(), 'Tu as Pro.');
    assert.equal(await page.locator('.of-carte').count(), 1);
    assert.equal(await page.getByRole('button', { name: /^Prendre|Bientôt/ }).count(), 0);
    if (shots) { await page.waitForTimeout(1500); await page.screenshot({ path: `${shots}/offres-pro-pris.png` }); }
    await suite(page, 'Ouvrir mon Folva');
    await page.waitForSelector('.funnel', { state: 'detached' });
    await page.context().close();
  },
    async () => {
    // Retour de Whop avant la confirmation : on attend, puis l'offre s'affiche toute seule.
    const page = await (await browser.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${srv.url}/dashboard.html?profil=nouveau&bac=attente&whop-test&whop=retour`);
    await page.waitForSelector('.funnel h1');
    await jusquaFin(page); await suite(page);
    assert.equal(await page.locator('.of h1').textContent(), 'Ton paiement arrive.');
    assert.equal(await page.getByRole('button', { name: /^Prendre/ }).count(), 0, 'jamais payer deux fois');
    srv.bac('nouveau', 'attente').abonnement = { plan: 'worker', statut: 'actif', fin: null };
    await page.waitForFunction(() => document.querySelector('.of h1')?.textContent === 'Tu as Worker.');
    if (shots) { await page.waitForTimeout(1500); await page.screenshot({ path: `${shots}/offres-worker-pris.png` }); }
    await suite(page, 'Ouvrir mon Folva');
    await page.waitForSelector('.funnel', { state: 'detached' });
    await page.context().close();
  }),
  ]);
  }

  // « Passer » dès le début : le tableau montré à côté, sans profil.
  {
    const page = await open('passer');
    await page.getByRole('button', { name: 'Passer, je découvre seul' }).click();
    await page.waitForSelector('#board .widget:not([hidden])');
    await enregistre(page);
    const ecran = (b => b.ecran ?? b.rows?.ecran)(srv.bac('nouveau', 'passer'));
    assert.deepEqual(ecran.pages.map(p => p.name), ['Study'], 'Gratuit : un seul mode');
    assert.equal(ecran.profil, undefined);
    assert.deepEqual([ecran.look.modele, ecran.wallpaper], ['minimal', 'lagune']);
    rangee(ecran.vues.places.pages.study.d);
    assert.equal(await page.locator('.widget:visible').count() > 0, true);
    await page.context().close();
  }

  assert.deepEqual(errors, []);
  await browser.close();
  await srv.close();
  console.log('funnel : OK');
})().catch(e => { console.error(e); process.exit(1); });
