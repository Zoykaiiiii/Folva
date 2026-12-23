// Funnel des nouveaux comptes (site/dash/funnel.js) sur le serveur de démo (Supabase simulé, profil « nouveau ») :
// parcours étudiant avec date d'exam (widgets posés, compte à rebours rempli, thème, réponses gardées), branche Créatif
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
    const page = await (await browser.newContext({ viewport })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${srv.url}/dashboard.html?profil=nouveau&bac=${bac}`);
    await page.waitForSelector('.funnel h1');
    return page;
  };
  const shot = async (page, name) => { if (shots) { await page.waitForTimeout(900); await page.screenshot({ path: `${shots}/${name}.png` }); } };
  const titre = page => page.locator('.funnel h1').textContent();
  const choisir = (page, name) => page.locator('.funnel').getByRole('button', { name, exact: false }).first().click();
  const suite = (page, name = 'Continuer') => page.locator('.funnel').getByRole('button', { name, exact: true }).click();
  const enregistre = page => page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
  const iso = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv');

  // Étudiant, objectifs exams + concentration, fac, exam dans 12 jours, Pixel, TikTok.
  {
    const page = await open('etudiant');
    assert.match(await titre(page), /Bienvenue/);
    assert.equal(await page.locator('.widget').count(), 0);
    await shot(page, '1-bienvenue');
    await suite(page, 'Commencer');
    assert.equal(await titre(page), 'Tu es plutôt…');
    assert.equal(await page.getByRole('button', { name: 'Continuer', exact: true }).isDisabled(), true);
    await choisir(page, 'Étudiant');
    assert.equal(await page.getByRole('button', { name: /Étudiant/ }).getAttribute('aria-pressed'), 'true');
    await shot(page, '2-role');
    await suite(page);
    assert.match(await titre(page), /gagner quoi/);
    await choisir(page, 'Réussir mes exams');
    await choisir(page, 'Me concentrer');
    await shot(page, '3-buts');
    await suite(page);
    assert.equal(await titre(page), 'Tu es en…');
    await choisir(page, 'Fac');
    await suite(page);
    assert.match(await titre(page), /prochain exam/);
    await page.getByLabel('Nom de l’exam').fill('Partiel de droit civil');
    await page.getByLabel('Date de l’exam').fill(iso(12));
    await shot(page, '4-examen');
    await suite(page);
    assert.match(await titre(page), /Ton style/);
    assert.equal(await page.getByRole('button', { name: 'Minimal Dark' }).getAttribute('aria-pressed'), 'true', 'Minimal Dark proposé par défaut');
    await choisir(page, 'Pixel');
    await shot(page, '5-style');
    await suite(page);
    assert.match(await titre(page), /Ton fond/);
    assert.match(await page.locator('.fn-sous').textContent(), /Pixel/, 'le thème choisi est rappelé');
    assert.equal(await page.getByRole('button', { name: 'Lagune' }).getAttribute('aria-pressed'), 'true', 'Lagune proposé par défaut');
    await choisir(page, 'Noir');
    assert.equal(await page.getByRole('button', { name: 'Noir' }).getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('.fn-apercu').evaluate(n => n.style.backgroundImage), /fond-noir/);
    await shot(page, '5b-fond');
    await suite(page);
    assert.match(await titre(page), /connu Folva/);
    await choisir(page, 'TikTok');
    await shot(page, '6-source');
    await suite(page, 'Voir mon Folva');
    assert.equal(await titre(page), 'Voilà ton tableau.');
    const ajouts = await page.locator('.fn-ajouts li').allTextContents();
    assert.ok(ajouts.some(t => t.includes('Compte à rebours') && t.includes('Partiel de droit civil')), ajouts.join(' | '));
    assert.ok(ajouts.some(t => t.includes('Minuteur') && t.includes('me concentrer')), ajouts.join(' | '));
    assert.equal(await page.locator('.fn-mini i').count(), 8, 'la mini grille montre les 7 widgets et Bonjour');
    await shot(page, '7-fin');
    await suite(page, 'Ouvrir mon Folva');
    await page.waitForSelector('.funnel', { state: 'detached' });
    await page.waitForSelector('#board .widget:not([hidden])');
    await enregistre(page);
    const db = srv.bac('nouveau', 'etudiant');
    const ecran = db.ecran ?? db.rows?.ecran;
    assert.equal(ecran.look.modele, 'pixel');
    assert.deepEqual(ecran.profil, { role: 'etudiant', buts: ['exams', 'focus'], detail: 'fac', source: 'TikTok' });
    const study = ecran.widgets.filter(id => ecran.where[id] === 'study');
    assert.ok(study.length <= 8, `8 widgets au plus : ${study}`);
    for (const id of ['compte', 'revisions', 'cartes', 'minuteur', 'vol', 'taches']) assert.ok(study.includes(id), `${id} dans Study : ${study}`);
    const compte = db.compte ?? db.rows?.compte;
    assert.equal(compte.items[0].title, 'Partiel de droit civil');
    assert.equal(compte.items[0].date, iso(12));
    assert.deepEqual(ecran.pages.map(p => p.name), ['Study', 'Chill']);
    assert.equal(ecran.wallpaper, 'noir');
    const places = ecran.vues.places.pages.study;
    assert.equal(places.g, 2);
    assert.deepEqual(places.d.cahier, { p: 0, c: 0, r: 3, w: 4, h: 6 }, 'disposition « exams » du canvas');
    assert.deepEqual(places.d.compte, { p: 0, c: 4, r: 0, w: 4, h: 3 });
    await shot(page, '8-tableau');
    // Au rechargement, le funnel ne revient pas.
    await page.reload();
    await page.waitForSelector('#board .widget:not([hidden])');
    assert.equal(await page.locator('.funnel').count(), 0);
    await page.context().close();
  }

  // « Prendre ce tableau » sur la page étudiante : pas de questions, le tableau de la photo dans le style choisi. Un style inconnu est ignoré.
  for (const [style, fond, theme] of [['pixel', 'aube', 'light'], ['glow', 'lavande', 'dark'], ['constructor', null]]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(s => { if (!sessionStorage.vu) { sessionStorage.vu = 1; localStorage.setItem('renzvi:tableau', `etudiant:${s}`); } }, style);
    await page.goto(`${srv.url}/dashboard.html?profil=nouveau&bac=pris${style}&pages`);
    await page.waitForSelector('.funnel h1');
    if (!fond) { assert.match(await titre(page), /Bienvenue/); await context.close(); continue; }
    assert.equal(await titre(page), 'Voilà ton tableau.');
    assert.match(await page.locator('.fn-sous').textContent(), /que tu as pris/);
    assert.equal(await page.locator('.fn-mini i').count(), 9, 'huit widgets et Bonjour');
    await shot(page, `9-pris${style}`);
    await suite(page, 'Ouvrir mon Folva');
    await page.waitForSelector('.funnel', { state: 'detached' });
    await page.waitForSelector('#board .widget:not([hidden])');
    await enregistre(page);
    const db = srv.bac('nouveau', `pris${style}`), ecran = db.ecran ?? db.rows?.ecran;
    assert.deepEqual([ecran.look.modele, ecran.look.theme, ecran.wallpaper], [style, theme, fond]);
    assert.deepEqual(ecran.widgets.filter(id => ecran.where[id] === 'study').sort(), ['cahier', 'cartes', 'compte', 'heure', 'minuteur', 'notes', 'revisions', 'taches']);
    assert.deepEqual(ecran.vues.places.pages.study.d.heure, { p: 0, c: 10, r: 0, w: 2, h: 3 });
    assert.equal(await page.evaluate(() => localStorage.getItem('renzvi:tableau')), null, 'le choix ne sert qu’une fois');
    await shot(page, `10-pris-${style}-tableau`);
    await context.close();
  }

  // Créatif : d'autres objectifs et une autre question ; pas de date d'exam ; la page s'appelle « Travail ».
  {
    const page = await open('creatif');
    await suite(page, 'Commencer');
    await choisir(page, 'Créatif');
    await suite(page);
    assert.ok(await page.getByRole('button', { name: /Trouver l’inspiration/ }).isVisible());
    assert.equal(await page.getByRole('button', { name: /Réussir mes exams/ }).count(), 0);
    await choisir(page, 'Finir mes projets');
    await suite(page);
    assert.match(await titre(page), /Tu crées quoi/);
    await choisir(page, 'Vidéo');
    await suite(page);
    assert.match(await titre(page), /Ton style/, 'pas de question d’exam pour un créatif');
    // Retour arrière : la réponse précédente est gardée.
    await page.getByRole('button', { name: 'Question précédente' }).click();
    assert.equal(await page.getByRole('button', { name: /Vidéo/ }).getAttribute('aria-pressed'), 'true');
    await suite(page);
    await suite(page);
    // Fond : sa propre photo, envoyée comme dans Personnaliser.
    assert.match(await titre(page), /Ton fond/);
    await page.locator('.funnel input[type=file]').setInputFiles(require('node:path').join(__dirname, '..', 'site', 'assets', 'peint-aube.jpg'));
    await page.waitForFunction(() => document.querySelector('.fn-vignette.perso')?.getAttribute('aria-pressed') === 'true');
    assert.match(await page.locator('.fn-apercu').evaluate(n => n.style.backgroundImage), /blob:/);
    await suite(page);
    await suite(page, 'Voir mon Folva');
    assert.ok(await page.locator('.fn-mini i').count() >= 5);
    await suite(page, 'Ouvrir mon Folva');
    await page.waitForSelector('#board .widget:not([hidden])');
    await enregistre(page);
    const db = srv.bac('nouveau', 'creatif');
    const ecran = db.ecran ?? db.rows?.ecran;
    assert.equal(ecran.pages[0].name, 'Travail');
    assert.equal(ecran.profil.source, null, 'la source est facultative');
    assert.equal(ecran.wallpaper, 'perso');
    assert.ok([...db.files.keys()].some(k => k.startsWith('fonds/')), 'photo envoyée dans le stockage');
    assert.ok(await page.evaluate(() => document.body.classList.contains('has-wall')));
    assert.equal(ecran.vues.places.pages.study.d.notes.h, 6, 'disposition « créatif » : Notes en grand');
    await page.context().close();
  }

  // PC : le tableau de droite suit les réponses en direct (disposition, exam, thème, fond), sans rien enregistrer ni déborder.
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1024, height: 768 }]) {
    const page = await open(`pc${viewport.width}`, viewport), nom = `${viewport.width}`;
    const cartes = () => page.locator('.fv-carte em').allTextContents();
    const tient = async etape => {
      await page.waitForTimeout(600);
      assert.deepEqual(await page.evaluate(() => {
        const f = document.querySelector('.funnel'), v = document.querySelector('.fn-vue').getBoundingClientRect(), bouton = document.querySelector('.fn-btn').getBoundingClientRect();
        const pb = [...document.querySelectorAll('.fv-carte')].filter(c => { const r = c.getBoundingClientRect(); return r.left < v.left || r.right > v.right || r.top < v.top || r.bottom > v.bottom || c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1; }).map(c => c.textContent);
        if (f.scrollWidth > f.clientWidth) pb.push('déborde en largeur');
        if (bouton.right > v.left) pb.push('bouton sous le tableau');
        return pb;
      }), [], `${nom} ${etape}`);
    };
    assert.equal(await page.locator('.fn-pix').isVisible(), false);
    await tient('bienvenue');
    await suite(page, 'Commencer');
    await choisir(page, 'Étudiant');
    assert.ok(!(await cartes()).includes('Flashcards'));
    await suite(page);
    await choisir(page, 'Réussir mes exams');
    assert.ok((await cartes()).includes('Flashcards'), 'le tableau change avec l’objectif');
    await tient('buts');
    await suite(page);
    await choisir(page, 'Fac');
    await suite(page);
    await page.getByLabel('Nom de l’exam').fill('Partiel de droit civil');
    await page.getByLabel('Date de l’exam').fill(iso(20));
    assert.match(await page.locator('.fn-vue').textContent(), /20 jPartiel de droit civil/, 'compte à rebours en direct');
    await suite(page);
    for (const theme of ['Pixel', 'Glow', 'Glass']) { await choisir(page, theme); await tient(theme); }
    await suite(page);
    await choisir(page, 'Braise');
    assert.match(await page.locator('.fn-vue').evaluate(n => n.style.backgroundImage), /braise/);
    await tient('fond');
    await shot(page, `pc-${nom}-fond`);
    assert.equal(srv.bac('nouveau', `pc${viewport.width}`).ecran?.profil, undefined, 'rien d’enregistré avant la fin');
    await suite(page);
    await suite(page, 'Voir mon Folva');
    await tient('fin');
    await page.context().close();
  }

  // « Passer » dès le début : le tableau par défaut (Study et Chill), sans profil.
  {
    const page = await open('passer');
    await page.getByRole('button', { name: 'Passer, je découvre seul' }).click();
    await page.waitForSelector('#board .widget:not([hidden])');
    await enregistre(page);
    const ecran = (b => b.ecran ?? b.rows?.ecran)(srv.bac('nouveau', 'passer'));
    assert.deepEqual(ecran.pages.map(p => p.name), ['Study', 'Chill']);
    assert.equal(ecran.profil, undefined);
    assert.equal(await page.locator('.widget:visible').count() > 0, true);
    await page.context().close();
  }

  assert.deepEqual(errors, []);
  await browser.close();
  await srv.close();
  console.log('funnel : OK');
})().catch(e => { console.error(e); process.exit(1); });
