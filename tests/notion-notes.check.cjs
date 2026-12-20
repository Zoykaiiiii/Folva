// Notes ↔ une page Notion côté tableau, dans un vrai Chromium, sur le serveur de démo.
// La fonction serveur « notion » est simulée ici (le diff des blocs est testé par tests/notion.check.ts).
// Lancement : NODE_PATH=~/pw/node_modules node tests/notion-notes.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [];
  try {
    const b = srv.bac('plein', 'notesnotion');
    b.rows.ecran = { ...b.rows.ecran, widgets: ['notes', 'taches'], where: { notes: 'study', taches: 'study' }, pages: [{ id: 'study', name: 'Study' }] };
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const recus = [];
    let laBas = 'Venue de Notion';
    const emis = {}; // empreinte → texte, comme hache() côté serveur
    await page.route('**/functions/v1/notion', async route => {
      const body = JSON.parse(route.request().postData());
      recus.push(body);
      let rep = {
        etat: { status: 'missing' },
        start: { status: 'authorize', url: 'https://api.notion.com/v1/oauth/authorize?state=abc' },
        finish: { status: 'ready', workspace: 'Mon espace', base: null },
        pages: recus.some(r => r.action === 'finish') ? { status: 'ok', workspace: 'Mon espace', pages: [{ id: 'p1', nom: 'Brouillon' }] } : { status: 'missing' },
      }[body.action];
      if (body.action === 'note') {
        // Comme le serveur : première liaison = la page puis la note ; ensuite Folva gagne si elle a changé.
        if (body.h === null) laBas = `${laBas}\n\n${body.text}`;
        else if (emis[body.h] !== body.text) laBas = body.text;
        emis[`h${recus.length}`] = laBas;
        rep = { status: 'ok', nom: 'Brouillon', text: laBas, h: `h${recus.length}` };
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rep ?? { status: 'error' }) });
    });
    await page.route('https://api.notion.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: 'notion' }));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=notesnotion`);
    const w = page.locator('#board [data-widget=notes]');
    const t = page.locator('#board [data-widget=taches]');
    const fiche = () => page.locator('dialog.q-fiche[open]').last();

    const depart = await w.locator('textarea').inputValue();
    // Pas encore relié chez Notion : la pastille de Notes ouvre la fenêtre propre aux notes, puis part chez Notion.
    await w.getByRole('button', { name: 'Relier Notion' }).click();
    await fiche().getByText('Ta note reste la même des deux côtés.').waitFor();
    await fiche().getByRole('button', { name: 'Continuer vers Notion' }).click();
    await page.waitForURL(/api\.notion\.com/);

    // Retour : c'est Notes qui reprend la connexion (pas Tâches), choix de la page, la page arrive dans la note.
    await page.goto(`${srv.url}/notion-retour.html?code=le-code&state=abc`);
    await page.waitForURL(/dashboard\.html/);
    await fiche().getByRole('radio', { name: /^Brouillon/ }).waitFor();
    assert.equal(await fiche().getByText('Choisis ta base').count(), 0, 'Tâches ne capte pas le retour');
    await fiche().getByRole('button', { name: 'Relier cette page' }).click();
    await page.waitForFunction(d => document.querySelector('[data-widget=notes] textarea').value === `Venue de Notion\n\n${d}`, depart);
    await page.waitForFunction(() => /Notion · Brouillon[\s\S]*À jour/.test(document.querySelector('[data-widget=notes] .notes-notion')?.innerText ?? ''));
    assert.deepEqual(recus.find(r => r.action === 'note'), { action: 'note', page: 'p1', text: depart, h: null });
    await t.getByRole('button', { name: 'Relier Notion' }).waitFor();

    // Écrit dans Folva : part vers Notion 3 s après, avec l'empreinte de la dernière synchro.
    // Comme une frappe (un clic sur le widget ouvre sa grande vue) : valeur + événement input.
    await page.evaluate(() => { const x = document.querySelector('[data-widget=notes] textarea'); x.value = 'Venue de Notion\nAjout'; x.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(4000);
    const notes = recus.filter(r => r.action === 'note');
    assert.equal(notes.at(-1).text, 'Venue de Notion\nAjout');
    assert.match(notes.at(-1).h, /^h\d+$/);
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.deepEqual(b.rows.notes.notion, { p: 'p1', nom: 'Brouillon', h: notes.at(-1) && `h${recus.indexOf(notes.at(-1)) + 1}` });

    // Changé dans Notion : revient au rechargement.
    laBas = 'Réécrite dans Notion';
    const avant = recus.length;
    await page.reload();
    await page.waitForFunction(() => document.querySelector('[data-widget=notes] textarea')?.value === 'Réécrite dans Notion');
    assert.equal(recus.slice(avant).filter(r => r.action === 'note').length, 1);

    // Délier : le texte reste, sans lien.
    await w.getByRole('button', { name: 'Options Notion' }).click();
    await w.getByRole('menuitem', { name: 'Délier' }).click();
    await fiche().getByRole('button', { name: 'Délier', exact: true }).click();
    await w.getByRole('button', { name: 'Relier Notion' }).waitFor();
    await page.waitForTimeout(700);
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.equal(b.rows.notes.text, 'Réécrite dans Notion');
    assert.equal(b.rows.notes.notion, undefined);

    // Déjà connecté : « Relier Notion » propose directement les pages, sans repasser par Notion.
    await w.getByRole('button', { name: 'Relier Notion' }).click();
    await fiche().getByRole('radio', { name: /^Brouillon/ }).waitFor();
    await page.screenshot({ path: process.env.CAPTURE ?? '/dev/null' }).catch(() => {});
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
    console.log('Notes ↔ Notion (tableau) : OK');
  } finally {
    await browser.close();
    srv.close?.();
  }
})().catch(e => { console.error(e); process.exit(1); });
