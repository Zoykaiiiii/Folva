// Chill et Quotidien dans les quatre styles : douze cartes dessinées à partir des vraies données (canvas du 24 déc. 2026).
// NODE_PATH=~/pw/node_modules node tests/widgets-visuels.check.cjs [dossier-captures]
// Plus court : STYLE=pixel PARTIE=cartes (ou dictee, grandes, petites).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./brut.cjs');

const SHOTS = process.argv[2];
const jour = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); };
const STYLES = process.env.STYLE ? [process.env.STYLE] : ['glass', 'minimal', 'pixel', 'glow'];
const partie = p => !process.env.PARTIE || process.env.PARTIE === p;
const TOUS = ['aujourdhui', 'courses', 'depenses', 'abos', 'repas', 'dictee', 'ambiances', 'dessin', 'coloriage', 'tangram', 'playlist', 'inspiration'];
const NUM = new Date().getDate();
// Les pièces g1, g2 et q du carré, posées à leur place ; les autres restent sur le côté.
const TAN = [[4, 11 / 3], [8 / 3, 5], [11.2, 6.3], [13.6, 5.2], [16, 6], [13.6, 7.8], [3.5, 6.5]].map(([x, y]) => ({ x, y, r: 0, f: false }));
const VIDE = { taches: { items: [] }, habitudes: { items: [] }, playlist: {}, abos: {}, courses: {} };
const DONNEES = {
  taches: { items: [{ id: 'a', text: 'Relire le chapitre 4', done: false, due: jour(0) }, { id: 'b', text: 'Payer le loyer', done: true, due: jour(0) }] },
  habitudes: { items: [{ id: 'h', name: 'Marcher', days: [] }, { id: 'i', name: 'Lire', days: [jour(0)] }] },
  agenda: { events: [{ id: 'e', t: 'Réveillon', d: jour(0), f: jour(0), h1: '23:58', h2: '23:59' }] },
  courses: { items: [['Tomates'], ['Lait', 1], ['Œufs'], ['Comté'], ['Pain', 1], ['Huile d’olive'], ['Carottes', 1]].map(([n, ok], i) => ({ id: `c${i}`, n, ok: !!ok, c: 'Frais' })) },
  abos: { items: [['Musique', 1099, 4], ['Films', 1349, 11], ['Stockage', 299, 13], ['Salle de sport', 2990, 19]].map(([nom, cents, n], i) => ({ id: `s${i}`, nom, cents, devise: 'EUR', periode: 'mois', next: jour(n), actif: true })) },
  ambiances: { items: [['Soir de pluie', 'lavande', { pluie: 70, vent: 30 }], ['Feu', 'braise', { feu: 60 }], ['Matin', 'aube', {}]].map(([name, wall, vol], i) => ({ id: `m${i}`, name, wall, sound: { vol, master: 80 } })) },
  coloriage: { pic: 'mandala', fills: { mandala: Object.fromEntries([...[3, 4, 5, 6, 7, 8, 9, 10].map(z => [`z${z}`, '#3b6fb6']), ...[11, 12, 13].map(z => [`z${z}`, '#4f9a52'])]) } },
  tangram: { model: 'carre', pieces: TAN },
  playlist: {},
};

(async () => {
  const server = await start(), browser = await chromium.launch();
  const ouvrir = async (nom, look, donnees, options, taille = [4, 3], IDS = TOUS, avant) => {
    const page = await browser.newPage(options), erreurs = [], b = server.bac('plein', nom);
    page.on('pageerror', e => erreurs.push(e.message)); if (avant) await page.addInitScript(avant);
    const [w, h] = taille, parLigne = 12 / w;
    b.rows = { ...b.rows, ...VIDE, ...donnees, ecran: { done: true, bonjour: false, look, pages: [{ id: 'study', name: 'Study', wall: 'lagune' }], widgets: IDS, where: Object.fromEntries(IDS.map(i => [i, 'study'])),
      vues: { v: 1, page: {}, places: { pages: { study: { n: 1, g: 2, k: 'dessin2', d: Object.fromEntries(IDS.map((id, i) => [id, { c: (i % parLigne) * w, r: Math.floor(i / parLigne) * h, w, h, p: 0 }])) } } } } } };
    const n = +jour(0).slice(8);
    b.depenses = donnees === VIDE ? [] : [3, 7, 12, 16, 20, 23, n].filter((d, i, a) => d <= n && a.indexOf(d) === i).map((d, i) => ({ id: `aaaaaaaa-0000-4000-8000-00000000000${i}`, montant_centimes: d === n ? 3900 : 1500 + i * 1400, devise: 'EUR', jour: jour(d - n), categorie: 'Courses', libelle: '', created_at: new Date().toISOString() }));
    await page.goto(`${server.url}/dashboard.html?profil=plein&bac=${nom}&labo=1&pages=1`);
    await page.waitForFunction(m => document.documentElement.dataset.modele === m, look.modele);
    await page.waitForFunction(ids => ids.every(id => document.querySelector(`[data-widget=${id}] .body`)?.childElementCount), IDS, { timeout: 60000 });
    return { page, b, erreurs, face: id => page.locator(`[data-widget=${id}] > .t-face`), photo: async f => { if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: `${SHOTS}/visuels-${f}.png`, fullPage: true }); } } };
  };
  const PC = { viewport: { width: 1440, height: 900 } };
  const texte = async (face, re, quoi) => { await face.filter({ hasText: re }).waitFor({ timeout: 15000 }).catch(async () => assert.fail(`${quoi} : « ${await face.textContent()} » au lieu de ${re}`)); };
  try {
    // Rien ne dépasse de sa carte, aucun bouton ne tombe sur un texte.
    const propre = async (page, nom, liste = TOUS) => {
      const defauts = await page.evaluate(ids => ids.flatMap(id => {
        const f = document.querySelector(`[data-widget=${id}] > .t-face`); if (!f || f.hidden) return [`${id} : pas de dessin`];
        const r = f.getBoundingClientRect(), boite = n => { const t = document.createRange(); t.selectNodeContents(n); return n.matches('button,.t-bubble,.q-orbe,.q-ligne,.q-pied') || !n.textContent ? n.getBoundingClientRect() : t.getBoundingClientRect(); };
        const l = [...f.querySelectorAll(':scope > :is(button,.t-bubble,.e-big,.q-bas,.q-nom,.e-pied,.t-ttl,.e-lab,.t-labl,.t-foot,.t-big,.t-big2,.t-tag,.t-mono,.q-orbe,.q-reste)')].filter(n => !n.matches('.q-nu')).map(n => [n, boite(n)]);
        const x = l.filter(([, q]) => q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1).map(([n]) => `${id} : ${n.className} dépasse`);
        l.forEach(([a, p], i) => l.slice(i + 1).forEach(([b2, q]) => { const c = [a, b2].filter(n => !n.matches('.q-ligne')); if (c.length === 2 && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 5) x.push(`${id} : ${a.className} sur ${b2.className}`); }));
        return x;
      }), liste);
      assert.deepEqual(defauts, [], nom);
    };
    for (const [modele, theme] of [['glass', 'dark'], ['minimal', 'dark'], ['glass', 'light'], ['pixel', 'dark'], ['glow', 'dark']].filter(x => partie('cartes') && STYLES.includes(x[0]))) {
      const nom = `vis${modele}${theme}`, { page, b, erreurs, face, photo } = await ouvrir(nom, { modele, theme }, DONNEES, PC), verre = modele === 'glass';
      const lu = (g, m, p, w) => ({ glass: g, minimal: m, pixel: p, glow: w })[modele];
      await texte(face('aujourdhui'), lu(/3RESTENT/, /3\/5/, /3Aujourd'huirestent/, /32 déjà faits/), 'Aujourd’hui');
      await texte(face('courses'), lu(/4À PRENDRE/, /4\/7/, /4\/7Coursesà prendre/, /à prendre4/), 'Courses');
      await texte(face('depenses'), new RegExp(`(?<!\\d)${b.depenses.reduce((t, d) => t + d.montant_centimes, 0) / 100}\\s?€`), 'Dépenses, total du mois');
      await texte(face('abos'), lu(/Musique, 10,99.*4JOURS/, /4javant Musique/, /4jMusique10,99/, /4 j.*Musique · 10,99/), 'Abonnements');
      await texte(face('repas'), /On mange quoi \?/, 'Repas');
      await texte(face('ambiances'), /Soir de pluie/, 'Ambiances');
      await texte(face('coloriage'), lu(/11zones sur 21/, /11\/21/, /11\/21/, /11\/21/), 'Coloriage');
      await texte(face('tangram'), /3\/7/, 'Tangram');
      await texte(face('playlist'), /Spotify ou YouTube/i, 'Playlist');
      await texte(face('inspiration'), /[Tt]es photos ici|ajoute une image/, 'Inspiration');
      if (verre) await texte(face('aujourdhui'), new RegExp(`^${NUM}`), 'la date');
      if (modele !== 'pixel') assert.equal(await face('coloriage').locator('.mis').first().evaluate(n => n.style.fill), lu('rgb(59, 111, 182)', 'url("#q-vert")', '', 'rgb(169, 188, 255)'));
      else for (const id of ['ambiances', 'coloriage']) await page.waitForFunction(id => { const c = document.querySelector(`[data-widget=${id}] .q-trame`); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v); }, id);
      await photo(nom);
      await propre(page, nom);

      // Les vrais contrôles : cocher, tirer une recette, appliquer une ambiance, ouvrir l'atelier.
      await face('aujourdhui').getByRole('button', { name: 'Cocher : Relire le chapitre 4' }).click();
      await texte(face('aujourdhui'), lu(/2RESTENT/, /2\/5/, /2Aujourd'huirestent/, /23 déjà faits/), 'après avoir coché');
      await face('repas').getByRole('button').click();
      await page.waitForFunction(() => { const t = document.querySelector('[data-widget=repas] .repas-roulette .book-title')?.textContent; return t && document.querySelector('[data-widget=repas] :is(.q-rouleau b,.q-ici)').textContent === t; }, null, { timeout: 20000 });
      if (modele !== 'pixel') await face('ambiances').getByRole('button', { name: 'Appliquer : Soir de pluie' }).click();
      if (modele !== 'pixel') await page.waitForFunction(() => /appliquée/.test(document.querySelector('[data-widget=ambiances] .body').textContent));
      for (const [id, titre] of [['dessin', 'Atelier de dessin'], ['coloriage', 'Coloriage'], ['tangram', 'Tangram']]) {
        await face(id).click({ position: { x: 40, y: 60 } });
        const d = page.locator('dialog.chill-big[open]'); await d.waitFor();
        assert.equal(await d.getAttribute('aria-label'), titre);
        if (id === 'dessin') { // un trait dans l'atelier se retrouve sur la carte
          const p = await d.locator('.atelier-paper').boundingBox();
          await page.mouse.move(p.x + p.width * .3, p.y + p.height * .5); await page.mouse.down(); await page.mouse.move(p.x + p.width * .7, p.y + p.height * .5, { steps: 8 }); await page.mouse.up();
        }
        await d.getByRole('button', { name: 'Retour au tableau' }).click(); await d.waitFor({ state: 'detached' });
      }
      await texte(face('dessin'), /1 ?(dessin|hier|aujourd)/i, 'Dessin enregistré');
      assert.ok(await face('dessin').locator('canvas').evaluate(c => { const d = c.getContext('2d').getImageData(c.width / 2 - 20, 0, 5, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] < 90) return true; return false; }), 'le trait est sur la carte');
      assert.equal(b.rows.taches.items[0].done, true, 'la vraie tâche est cochée');
      await photo(`${nom}-apres`);
      assert.deepEqual(erreurs, [], `${nom} : aucune erreur`);
      await page.close();
      console.log(`ok - ${nom}`);
    }
    // Rien d'enregistré : chaque carte garde un dessin et dit quoi faire.
    for (const modele of STYLES) {
      const { page, erreurs, face, photo } = await ouvrir(`visvide${modele}`, { modele, theme: 'dark' }, VIDE, PC);
      await texte(face('courses'), modele === 'pixel' ? /Courses0Ajouter/ : /Ta liste est vide/, 'Courses vide');
      await texte(face('abos'), modele === 'pixel' ? /Abonnements0Ajouter/ : /Aucun abonnement/, 'Abonnements vide');
      await propre(page, `vide ${modele}`);
      await texte(face('depenses'), /0 ?€/, 'Dépenses vide');
      await texte(face('aujourdhui'), /[Rr]ien de prévu/, 'Aujourd’hui vide');
      await photo(`vide-${modele}`);
      assert.deepEqual(erreurs, []); await page.close();
    }
    // Dictée : le micro de la carte lance et arrête la vraie dictée (reconnaissance vocale simulée).
    for (const modele of partie('dictee') ? STYLES : []) {
      const { page, erreurs, face } = await ouvrir(`visdictee${modele}`, { modele, theme: 'dark' }, DONNEES, PC, [4, 3], TOUS, () => {
        window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => this.onresult({ results: [Object.assign([{ transcript: 'acheter du pain' }], { isFinal: true })] }), 50); } stop() { setTimeout(() => this.onend()); } abort() {} };
      });
      const micro = n => face('dictee').getByRole('button', { name: n });
      await page.waitForFunction(() => document.querySelector('[data-widget=dictee] .q-rond:not(:disabled)'));
      await micro('Dicter').click();
      await micro('Terminer la dictée').waitFor();
      await texte(face('dictee'), /acheter du pain/, 'ce qui est entendu');
      // Le chrono avance sans redessiner la carte : le bouton reste le même.
      assert.ok(await page.evaluate(() => new Promise(ok => setTimeout(() => { const b = document.querySelector('[data-widget=dictee] .q-rond'); setTimeout(() => ok(b.isConnected), 2300); }, 300))), 'le chrono redessine la carte');
      await micro('Terminer la dictée').click();
      await texte(face('dictee'), /« Acheter du pain »/, 'le texte gardé');
      await micro('Dicter').waitFor();
      assert.deepEqual(erreurs, []); await page.close();
    }
    // Téléphone et grandes cartes : rien ne dépasse. Petites cartes : un seul dessin, un seul chiffre.
    for (const modele of partie('grandes') ? STYLES : []) {
      const { page, erreurs, photo } = await ouvrir(`vistel${modele}`, { modele, theme: 'dark' }, DONNEES, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      await photo(`tel-${modele}`);
      await propre(page, `téléphone ${modele}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement de côté');
      assert.deepEqual(erreurs, []); await page.close();
      for (const [i, ids] of [TOUS.slice(0, 6), TOUS.slice(6)].entries()) {
        const grand = await ouvrir(`visgrand${modele}${i}`, { modele, theme: 'dark' }, DONNEES, PC, [4, 6], ids);
        await grand.photo(`grand-${modele}-${i}`);
        await propre(grand.page, `grand ${modele}`, ids);
        assert.deepEqual(grand.erreurs, []); await grand.page.close();
      }
    }
    for (const modele of partie('petites') ? STYLES : []) {
      const petit = await ouvrir(`vispetit${modele}`, { modele, theme: 'dark' }, DONNEES, PC, [2, 3]);
      await texte(petit.face('courses'), /4/, 'Courses en petit');
      await texte(petit.face('tangram'), /3( sur |\/)7/, 'Tangram en petit');
      await petit.photo(`petit-${modele}`);
      await propre(petit.page, `petit ${modele}`);
      await petit.face('repas').getByRole('button').click();
      await petit.page.waitForFunction(() => document.querySelector('[data-widget=repas] .repas-roulette .book-title'), null, { timeout: 20000 });
      const videP = await ouvrir(`vispv${modele}`, { modele, theme: 'dark' }, VIDE, PC, [2, 3]);
      await videP.photo(`petitvide-${modele}`);
      await propre(videP.page, `petit vide ${modele}`);
      assert.deepEqual(videP.erreurs, []); await videP.page.close();
      assert.deepEqual(petit.erreurs, []); await petit.page.close();
    }
    console.log('ok - terminé');
  } finally { await browser.close(); await server.close?.(); }
})().catch(e => { console.error(e); process.exit(1); });
