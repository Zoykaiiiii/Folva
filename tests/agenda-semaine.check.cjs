// Carte Agenda fermée (planches validées le 24 déc. 2026) : la semaine en colonnes sur la grande, la journée dessinée sur la
// moyenne, la petite et le téléphone, dans tous les styles ; grande taille quand on ajoute le widget.
// NODE_PATH=~/pw/node_modules node tests/agenda-semaine.check.cjs [dossier de captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const ev = (id, t, d, h1, h2, plus) => ({ id, t, d, h1, h2, ...plus });
const EVENTS = [
  ev('a', 'Droit des contrats', '2026-12-22', '09:00', '10:30'), ev('b', 'Dentiste', '2026-12-22', '14:30', '15:00'), ev('c', 'Yoga', '2026-12-23', '18:30', '19:30'),
  ev('g', 'Révisions', '2026-12-24', '09:00', '10:00'), ev('h', 'Déjeuner Sam', '2026-12-24', '12:30', '13:30'), ev('d', 'Réveillon', '2026-12-24', '19:00', '03:00', { f: '2026-12-25' }),
  ev('e', 'Brunch Mina', '2026-12-27', '11:00', '12:00'), ev('f', 'Semaine suivante', '2026-12-29', '11:00', '12:00'),
];
const STYLES = [['glass', 'dark'], ['glass', 'light'], ['minimal', 'dark'], ['pixel', 'light'], ['glow', 'dark']];
const TITRES = { 'Partiel de droit': 'livre', 'Dentiste Lina': 'dent', 'Réveillon chez Tom': 'coupes', 'Anniversaire de Zoé': 'gateau', 'Entraînement': 'haltere', 'Train Lyon': 'avion', 'Appel client': 'telephone', 'Point projet': 'bulles', 'Sortie d’école': 'cartable', 'Déjeuner Sam': 'couverts', 'Café avec Léo': 'tasse', 'Devis Martin': 'mallette', 'Coiffeur': 'ciseaux', 'Médecin': 'coeur', 'RDV Paul': 'repere', 'Accident de parcours': 'repere', '': 'repere' };

(async () => {
  const srv = await start(), browser = await chromium.launch(), errors = [], fautes = [], dossier = process.argv[2];
  const ouvrir = async (nom, date, widgets, events = EVENTS) => {
    const b = srv.bac('plein', nom);
    b.rows.agenda = { events };
    b.rows.ecran = { ...b.rows.ecran, widgets, where: Object.fromEntries(widgets.map(w => [w, 'study'])), pages: [{ id: 'study', name: 'Study' }], look: { modele: 'glass', theme: 'dark' }, wallpaper: 'lagune' };
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 820 }, reducedMotion: 'reduce', timezoneId: 'Europe/Paris', locale: 'fr-FR' })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date(date));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${nom}`);
    const face = page.locator('#board [data-widget=agenda] .t-agenda');
    if (widgets.includes('agenda')) await face.waitFor();
    return { page, b, carte: page.locator('#board [data-widget=agenda]'), face };
  };
  const taille = (carte, w, h) => carte.evaluate((n, [w, h]) => { n.style.cssText = `width:${w}px;height:${h}px;min-height:0;align-self:start`; }, [w, h]);
  // Aucun texte ni dessin hors de la carte, aucun texte sur un autre, aucun dessin sur un autre.
  const defauts = face => face.evaluate(f => {
    const F = f.getBoundingClientRect(), out = [], nom = n => n.textContent.trim() || n.getAttribute('class');
    const textes = [...f.querySelectorAll('.ta-nom,.ta-encore,.ta-gros,.ta-fin,.ta-jour,.ta-rdv')], dessins = [...f.querySelectorAll('.ta-toile .ta-d')];
    for (const n of [...textes, ...dessins]) { const r = n.getBoundingClientRect(), p = (n.closest('.ta-col') ?? f).getBoundingClientRect(); if (r.left < F.left + 3 || r.right > F.right - 3 || r.top < F.top + 3 || r.bottom > Math.min(F.bottom - 3, p.bottom + .5)) out.push(`dépasse : ${nom(n)}`); }
    // La place réelle du texte, pas celle de sa boîte.
    const place = n => { const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(), b = n.getBoundingClientRect(); return { left: Math.max(r.left, b.left), right: Math.min(r.right, b.right), top: b.top + 2, bottom: b.bottom - 2 }; };
    const boites = [...textes.filter(n => !n.matches('.ta-rdv')).map(n => [nom(n), place(n)]), ...dessins.map(n => ['dessin', n.getBoundingClientRect()])];
    boites.forEach(([a, x], i) => boites.slice(i + 1).forEach(([b, y]) => { const l = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (l > 2 && h > 2) out.push(`${a} touche ${b}`); }));
    return out;
  });
  const noter = (ou, liste) => liste.forEach(f => fautes.push(`${ou} : ${f}`));
  const photo = async (loc, nom) => { if (dossier) await loc.screenshot({ path: `${dossier}/${nom}.png` }); };
  const parties = {
    async styles() {
      const { page, carte, face } = await ouvrir('styles', '2026-12-24T14:00:00+01:00', ['agenda']);
      assert.deepEqual(await page.evaluate(t => t.map(folvaCiel.nom), Object.keys(TITRES)), Object.values(TITRES));
      for (const [nom, w, h] of [['grande', 720, 300], ['basse', 720, 143], ['moyenne', 350, 143], ['petite', 168, 168], ['haute', 358, 300]]) {
        await taille(carte, w, h);
        for (const [modele, theme] of STYLES) {
          await page.evaluate(([m, t]) => { document.documentElement.dataset.modele = m; document.documentElement.dataset.theme = t; }, [modele, theme]);
          await page.waitForTimeout(120);
          const texte = await face.innerText(), ou = `${nom} ${modele} ${theme}`;
          assert.match(texte, /Réveillon/, ou);
          noter(ou, await defauts(face));
          if (nom === 'grande' || nom === 'basse') {
            assert.deepEqual(await face.locator('.ta-num').allInnerTexts(), ['21', '22', '23', '24', '25', '26', '27'], ou);
            if (nom === 'basse') assert.match(texte, /\+\d/, `${ou} : le surplus est signalé`);
            assert.ok(await face.locator('.ta-ico svg').count() >= 5, ou);
            noter(ou, await face.locator('.ta-h').evaluateAll(l => l.filter(n => n.scrollWidth > n.clientWidth).map(n => `heure coupée ${n.textContent}`)));
          } else assert.match(texte, nom === 'petite' ? /dans 5 h/ : /dans 5 h · 19 h 00/, ou);
          await photo(carte, `${nom}-${modele}-${theme}`);
        }
      }
      await face.click({ force: true });
      await page.locator('[data-widget=agenda].zoomed .q-semaine').waitFor();
    },
    // Selon l'heure et la journée : en cours, soir, jour vide, agenda vide, journée entière, sept rendez-vous.
    async journees() {
      const charge = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:30', '16:00'].map((h, i) => ev(`k${i}`, ['Cours', 'Appel client', 'Dentiste', 'Réunion', 'Déjeuner', 'Partiel de mathématiques appliquées', 'Yoga'][i], '2026-12-24', h, `${h.slice(0, 2)}:45`));
      for (const [nom, heure, events, attendu, petit] of [
        ['matin', '08:00', EVENTS, /Révisions[\s\S]*dans 1 h · 9 h 00/, /Révisions/], ['cours', '09:20', EVENTS, /Révisions[\s\S]*En cours · fin 10 h 00/, /En cours/],
        ['soir', '23:30', EVENTS, /Réveillon[\s\S]*En cours/, /Réveillon/], ['fini', '21:00', EVENTS.filter(e => e.id !== 'd'), /Bonne soirée[\s\S]*Dim\. 27 · Brunch Mina/, /Brunch Mina[\s\S]*Dim\. 27/],
        ['libre', '11:00', [EVENTS[6]], /Journée libre[\s\S]*Brunch Mina/, /Brunch Mina/], ['vide', '11:00', [], /Journée libre[\s\S]*Rien de prévu/, /Journée libre/],
        ['entiere', '11:00', [ev('j', 'Vacances', '2026-12-24', '', '', { all: true })], /Vacances[\s\S]*Toute la journée/, /Vacances/], ['charge', '10:50', charge, /\+3/, /Réunion/],
      ]) {
        const d = await ouvrir(nom, `2026-12-24T${heure}:00+01:00`, ['agenda'], events);
        for (const [t, w, h] of [['moyenne', 350, 143], ['petite', 168, 168], ['haute', 358, 300]]) {
          await taille(d.carte, w, h);
          await d.page.waitForTimeout(120);
          const texte = await d.face.innerText();
          assert.match(texte, t === 'petite' ? petit : t === 'haute' && nom === 'charge' ? /\+2/ : attendu, `${nom} ${t}`);
          noter(`${nom} ${t}`, await defauts(d.face));
          await photo(d.carte, `j-${nom}-${t}`);
        }
        // Deux rendez-vous par jour au plus : sur la grande, le dessin passe au-dessus du nom.
        if (nom === 'fini') {
          await taille(d.carte, 720, 300);
          await d.face.locator('.ta-large').first().waitFor();
          noter('grande aérée', await defauts(d.face));
          await photo(d.carte, 'grande-aeree');
        }
        await d.page.context().close();
      }
    },
    // Dimanche : la semaine reste tant qu'il reste un rendez-vous, puis passe à la suivante.
    async dimanche() {
      for (const [nom, heure, premier] of [['dim1', '09:00', '21'], ['dim2', '20:00', '28']]) {
        const d = await ouvrir(nom, `2026-12-27T${heure}:00+01:00`, ['agenda']);
        await taille(d.carte, 720, 300);
        await d.face.locator('.ta-num').first().waitFor();
        assert.equal((await d.face.locator('.ta-num').allInnerTexts())[0], premier, `dimanche ${heure}`);
        await d.page.context().close();
      }
    },
    // Ajouter le widget : grande taille. Puis sur téléphone, du plus étroit au plus large.
    async ajout() {
      const n = await ouvrir('ajout', '2026-12-24T14:00:00+01:00', ['taches']);
      await n.page.locator('#board [data-widget=taches]').waitFor();
      await n.page.evaluate(() => document.dispatchEvent(new CustomEvent('renzvi:ajouter', { detail: { ids: ['agenda'] } })));
      await n.page.locator('.t-agenda.ta-grande').waitFor();
      await n.page.waitForTimeout(400);
      await photo(n.page, 'ecran');
      for (const [i, width] of [320, 360, 390, 430].entries()) {
        await n.page.setViewportSize({ width, height: 780 });
        await n.page.reload();
        await n.face.waitFor();
        const [modele, theme] = STYLES[i];
        await n.page.evaluate(([m, t]) => { document.documentElement.dataset.modele = m; document.documentElement.dataset.theme = t; }, [modele, theme]);
        await n.page.waitForTimeout(400);
        noter(`téléphone ${width}`, await defauts(n.face));
        assert.match(await n.face.innerText(), /Réveillon[\s\S]*dans 5 h/);
        assert.equal(await n.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `téléphone ${width} : la page défile sur le côté`);
        assert.equal(await n.page.locator('[data-widget=taches] .t-tache').evaluateAll(l => l.filter(b => b.scrollWidth > b.clientWidth + 1).length), 0, `téléphone ${width} : titre de tâche tranché`);
        await n.face.scrollIntoViewIfNeeded();
        await photo(n.page, `tel-${width}`);
      }
    },
  };
  try {
    // Deux parties à la fois : plus court, sans surcharger la machine.
    const file = Object.entries(parties);
    await Promise.all([0, 1].map(async () => { for (let p; (p = file.shift());) { await p[1](); console.log(`${p[0]} : OK`); } }));
    assert.deepEqual([...errors, ...fautes], []);
    console.log('Carte Agenda : OK');
  } finally { await browser.close(); srv.close?.(); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
