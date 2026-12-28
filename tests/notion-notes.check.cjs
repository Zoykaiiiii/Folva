// Notes : Ma note et des pages Notion affichées comme dans Notion, dans un vrai Chromium, sur le serveur de démo.
// La fonction serveur « notion » est simulée ici (sa lecture des blocs est testée par tests/notion.check.ts).
// Lancement : NODE_PATH=~/pw/node_modules node tests/notion-notes.check.cjs   (CAPTURE=dossier pour garder des captures)
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

const seg = (x, plus = {}) => ({ x, ...plus });
const PAGE = {
  id: 'p1', nom: 'Fiche projet', url: 'https://www.notion.so/p1', icone: { e: '📘' }, couverture: null,
  blocs: [
    { id: 'c1', t: 'callout', e: '💡', r: [seg('Folva', { b: 1 }), seg(' est un tableau de bord.')], m: 1 },
    { id: 'h1', t: 'heading_2', r: [seg('Le produit')], m: 1 },
    { id: 'b1', t: 'paragraph', r: [seg('Chaque personne compose '), seg('son tableau', { b: 1 }), seg('.')], m: 1 },
    { id: 'd1', t: 'to_do', r: [seg('Construire la marketplace')], m: 1, c: false },
    { id: 'tg', t: 'toggle', r: [seg('Le piège du vol de focus')], m: 1, k: [{ id: 'tk', t: 'paragraph', r: [seg('Un site ne bloque pas un téléphone.')], m: 1 }] },
    { id: 'sc', t: 'code', l: 'mermaid', r: [seg('flowchart LR')] },
    { id: 'sp', t: 'child_page', n: 'Pour Enzo' },
  ],
};
const SOUS = { id: 'sp', nom: 'Pour Enzo', url: 'https://www.notion.so/sp', icone: null, couverture: null, blocs: [{ id: 's1', t: 'paragraph', r: [seg('Bonjour Enzo')], m: 1 }] };

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [];
  const capture = async (page, nom) => process.env.CAPTURE && page.screenshot({ path: `${process.env.CAPTURE}/${nom}.png` });
  try {
    const b = srv.bac('plein', 'notesnotion');
    b.abonnement = { plan: 'worker', statut: 'actif', fin: null }; // relier un outil : Worker seulement
    b.rows.ecran = { ...b.rows.ecran, widgets: ['notes', 'taches'], where: { notes: 'study', taches: 'study' }, pages: [{ id: 'study', name: 'Study' }] };
    b.rows.notes = { text: 'Code wifi : 4G7' };
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const recus = [];
    let relie = false, panne = false;
    await page.route('**/functions/v1/notion', async route => {
      if (panne) return route.abort();
      const body = JSON.parse(route.request().postData());
      recus.push(body);
      if (body.action === 'finish') relie = true;
      const rep = !relie && !['start', 'finish'].includes(body.action) ? { status: 'missing' } : {
        etat: { status: 'ready', workspace: 'Mon espace' },
        start: { status: 'authorize', url: 'https://api.notion.com/v1/oauth/authorize?state=abc' },
        finish: { status: 'ready', workspace: 'Mon espace', base: null },
        pages: { status: 'ok', workspace: 'Mon espace', pages: [{ id: 'p1', nom: 'Fiche projet' }] },
        lire: { status: 'ok', page: body.page === 'sp' ? SOUS : PAGE },
        bloc: { status: 'ok' },
        ajouter: { status: 'ok', id: 'neuf1' },
        supprimer: { status: 'ok' },
      }[body.action];
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rep ?? { status: 'error' }) });
    });
    await page.route('https://api.notion.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: 'notion' }));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=notesnotion`);
    const w = page.locator('#board [data-widget=notes]');
    const fiche = () => page.locator('dialog.q-fiche[open]').last();
    const saved = () => page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    const agrandir = () => w.getByRole('button', { name: 'Agrandir Notes' }).click();

    // Vue agrandie : la colonne avec Ma note et la section Notion.
    await agrandir();
    const col = w.getByRole('navigation', { name: 'Mes notes' });
    await col.getByRole('button', { name: 'Ma note' }).waitFor();
    assert.equal(await col.getByRole('button', { name: 'Ma note' }).getAttribute('aria-current'), 'page');
    assert.equal(await w.locator('textarea.notes').inputValue(), 'Code wifi : 4G7');
    await capture(page, '1-ma-note');

    // Pas encore relié : « Relier Notion » ouvre la fenêtre des notes, puis Notion.
    await col.getByRole('button', { name: 'Relier Notion' }).click();
    await fiche().getByText('Tes pages Notion s’affichent dans Notes, comme dans Notion.').waitFor();
    await fiche().getByRole('button', { name: 'Continuer vers Notion' }).click();
    await page.waitForURL(/api\.notion\.com/);

    // Retour : Notes reprend la connexion, vue agrandie, choix de la page.
    await page.goto(`${srv.url}/notion-retour.html?code=le-code&state=abc`);
    await page.waitForURL(/dashboard\.html/);
    await fiche().getByRole('radio', { name: /^Fiche projet/ }).waitFor();
    await fiche().getByRole('button', { name: 'Ajouter' }).click();

    // La page comme dans Notion : titre, encadré, titre, gras, case, bloc repliable, schéma, sous-page.
    const vue = w.locator('.nn-page');
    await vue.getByRole('heading', { name: 'Fiche projet' }).waitFor();
    assert.equal(await vue.locator('.nn-callout strong').textContent(), 'Folva');
    assert.equal(await vue.getByRole('heading', { name: 'Le produit' }).count(), 1);
    assert.equal(await vue.locator('details.nn-repli').count(), 1);
    await vue.getByRole('link', { name: /Schéma/ }).waitFor();
    assert.equal(await w.locator('textarea.notes').isHidden(), true);
    await capture(page, '2-page-notion');

    // Écrire dans un paragraphe : le gras est gardé, le bloc seul part vers Notion.
    const para = vue.locator('.nn-t[data-bloc="b1"]');
    await para.click();
    await page.keyboard.press('End');
    await page.keyboard.type(' Ajout');
    await page.waitForTimeout(1300);
    const envoi = recus.filter(r => r.action === 'bloc').at(-1);
    assert.equal(envoi.id, 'b1');
    assert.deepEqual(envoi.r, [{ x: 'Chaque personne compose ' }, { x: 'son tableau', b: 1 }, { x: '. Ajout' }]);

    // Entrée : une ligne neuve dessous, créée dans Notion après ce bloc.
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.nn-t[data-bloc="neuf1"]'));
    assert.deepEqual(recus.find(r => r.action === 'ajouter'), { action: 'ajouter', parent: 'p1', apres: 'b1', type: 'paragraph', r: [] });

    // Cocher une case : la case part vers Notion.
    await vue.getByRole('checkbox', { name: 'Construire la marketplace' }).check();
    await page.waitForTimeout(1300);
    assert.equal(recus.filter(r => r.action === 'bloc').at(-1).coche, true);

    // En ressortant : le widget montre la page, et c'est gardé avec le widget.
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#board [data-widget=notes]').classList.contains('zoomed'));
    await saved();
    assert.equal(b.rows.notes.ouverte, 'p1');
    assert.deepEqual(b.rows.notes.pages, [{ p: 'p1', nom: 'Fiche projet' }]);
    assert.equal(b.rows.notes.apercu.nom, 'Fiche projet');
    assert.equal(b.rows.notes.text, 'Code wifi : 4G7', 'Ma note est intacte');
    assert.equal(await w.locator('.nn-page').isVisible(), true);
    await capture(page, '3-widget-page');

    // Sous-page : elle s'ouvre dans Notes et apparaît sous sa page dans la colonne.
    await agrandir();
    await vue.getByRole('button', { name: 'Pour Enzo' }).click();
    await vue.getByRole('heading', { name: 'Pour Enzo' }).waitFor();
    assert.equal(await col.getByRole('button', { name: 'Pour Enzo' }).getAttribute('aria-current'), 'page');

    // Ma note s'ouvre d'un clic ; en ressortant, la carte reprend la dernière fiche ouverte.
    await col.getByRole('button', { name: 'Ma note' }).click();
    assert.equal(await w.locator('textarea.notes').isVisible(), true);
    for (let i = 0; i < 50 && b.rows.notes.ouverte; i++) await page.waitForTimeout(100);
    assert.equal(b.rows.notes.ouverte, undefined);
    await page.keyboard.press('Escape');
    await w.getByRole('heading', { name: 'Pour Enzo' }).waitFor();
    for (let i = 0; i < 50 && b.rows.notes.ouverte !== 'sp'; i++) await page.waitForTimeout(100);
    assert.equal(b.rows.notes.ouverte, 'sp');
    assert.equal(b.rows.notes.apercu.nom, 'Pour Enzo');
    assert.equal(b.rows.notes.text, 'Code wifi : 4G7', 'Ma note est intacte');

    // Rechargé avec une page ouverte : elle s'affiche depuis le cache, puis se relit.
    await agrandir();
    await col.getByRole('button', { name: 'Fiche projet', exact: true }).click();
    await page.keyboard.press('Escape');
    await saved();
    const lectures = recus.filter(r => r.action === 'lire').length;
    await page.reload();
    await w.locator('.nn-page').getByRole('heading', { name: 'Fiche projet' }).waitFor();
    await page.waitForTimeout(500);
    assert.ok(recus.filter(r => r.action === 'lire').length > lectures, 'la page est relue au chargement');

    // Retirer la page de Notes : elle reste dans Notion, Ma note revient.
    await agrandir();
    await col.getByRole('button', { name: 'Retirer Fiche projet de Notes' }).click();
    await fiche().getByRole('button', { name: 'Retirer', exact: true }).click();
    for (let i = 0; i < 50 && b.rows.notes.pages.length; i++) await page.waitForTimeout(100);
    assert.deepEqual(b.rows.notes.pages, []);
    assert.equal(b.rows.notes.ouverte, undefined);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#board [data-widget=notes]').classList.contains('zoomed'));
    assert.equal(await w.getByRole('heading', { name: 'Fiche projet' }).count(), 0, 'plus de fiche : la carte montre Ma note');

    // Vue Pages, plan Gratuit : même dans le plus petit carré, même si Ma note a été ouverte en dernier, même si Notion ne répond pas,
    // la carte fermée montre une fiche, son titre se lit en entier, et aucun widget ne bouge pour lui faire de la place.
    const places = { notes: { p: 0, c: 0, r: 0, w: 2, h: 3 }, minuteur: { p: 0, c: 0, r: 3, w: 2, h: 9 }, taches: { p: 0, c: 2, r: 0, w: 10, h: 12 } };
    await page.setViewportSize({ width: 1280, height: 720 });
    for (const modele of ['glass', 'pixel', 'glow', 'minimal', 'illustratif']) for (panne of [false, true]) {
      const nom = `notesplace${modele}${panne}`, cas = `${modele}${panne ? ', Notion en panne' : ''}`, bac = srv.bac('plein', nom), { rows } = bac, ids = Object.keys(places);
      bac.abonnement = null;
      rows.notes = { text: 'Code wifi : 4G7', pages: [{ p: 'p1', nom: 'Fiche projet' }] };
      rows.ecran = { ...rows.ecran, bonjour: false, look: { modele, theme: 'dark' }, widgets: ids, where: Object.fromEntries(ids.map(id => [id, 'study'])), pages: [{ id: 'study', name: 'Study' }],
        vues: { v: 1, places: { pages: { study: { n: 1, g: 2, k: 'dessin2', d: structuredClone(places) } } } } };
      await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('flowzvi:notes-page:')).forEach(k => localStorage.removeItem(k)));
      await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${nom}&pages=1`);
      const titre = w.getByRole('heading', { name: 'Fiche projet' });
      await titre.waitFor();
      await page.waitForTimeout(900);
      const [notes, minuteur, t] = await Promise.all([w, page.locator('#board [data-widget=minuteur]'), titre].map(l => l.boundingBox()));
      assert.deepEqual([notes.x, notes.width], [minuteur.x, minuteur.width], `${cas} : Notes garde sa colonne`);
      assert.ok(t.y > notes.y && t.y + t.height < notes.y + notes.height * .8, `${cas} : le titre de la fiche se lit (${t.y - notes.y + t.height} px sur ${notes.height})`);
      assert.deepEqual(rows.ecran.vues.places.pages.study.d, places, `${cas} : aucun widget ne bouge`);
    }
    assert.deepEqual(errors, [], errors.join(' | '));
    console.log('Notes ↔ pages Notion (tableau) : OK');
  } finally {
    await browser.close();
    srv.close?.();
  }
})().catch(e => { console.error(e); process.exit(1); });
