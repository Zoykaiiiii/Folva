// Tâches ↔ Notion côté tableau, dans un vrai Chromium, sur le serveur de démo.
// La fonction serveur « notion » est simulée ici (sa fusion est testée par tests/notion.check.ts).
// Lancement : NODE_PATH=~/pw/node_modules node tests/notion-taches.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [];
  try {
    const b = srv.bac('plein', 'notion');
    b.abonnement = { plan: 'worker', statut: 'actif', fin: null }; // relier un outil : Worker seulement
    b.rows.taches = { items: [{ id: 't1', text: 'Relire le chapitre 4', done: false }] };
    b.rows.ecran = { ...b.rows.ecran, widgets: ['taches'], where: { taches: 'study' }, pages: [{ id: 'study', name: 'Study' }] };
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const recus = [];
    await page.route('**/functions/v1/notion', async route => {
      const body = JSON.parse(route.request().postData());
      recus.push(body);
      const rep = {
        start: { status: 'authorize', url: 'https://api.notion.com/v1/oauth/authorize?state=abc' },
        finish: { status: 'ready', workspace: 'Mon espace', base: null },
        bases: { status: 'ok', bases: [{ id: 'b1', nom: 'Tâches', ok: true }, { id: 'b2', nom: 'Lectures', ok: false }] },
        choisir: { status: 'ready', base: { id: 'b1', nom: 'Tâches' } },
        sync: { status: 'ok', items: [...(body.items ?? []).map(t => ({ ...t, notion: { p: `p-${t.id}`, v: 'v', h: 'h' } })),
          ...((body.items ?? []).some(t => t.text === 'Venue de Notion') ? [] : [{ id: 'n1', text: 'Venue de Notion', done: false, notion: { p: 'pn', v: 'v', h: 'h' } }])] },
        disconnect: { status: 'missing' },
      }[body.action];
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rep) });
    });
    await page.route('https://api.notion.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: 'notion' }));
    const url = `${srv.url}/dashboard.html?profil=plein&bac=notion`;
    await page.goto(url);
    const w = page.locator('#board [data-widget=taches]');
    const fiche = () => page.locator('dialog.q-fiche[open]').last();

    // Pas encore relié : la pastille ouvre la fenêtre de connexion, qui part vers Notion en gardant l'état.
    await w.getByRole('button', { name: 'Relier Notion' }).click();
    assert.equal(recus.length, 0);
    await fiche().getByRole('button', { name: 'Continuer vers Notion' }).click();
    await page.waitForURL(/api\.notion\.com/);
    assert.deepEqual(recus.map(r => r.action), ['start']);

    // Retour de Notion : choix de la base, première synchro, la tâche de Notion arrive dans Folva.
    await page.goto(`${srv.url}/notion-retour.html?code=le-code&state=abc`);
    await page.waitForURL(/dashboard\.html/);
    assert.equal(new URL(page.url()).search, '?profil=plein&bac=notion');
    await fiche().getByRole('radio', { name: /^Tâches/ }).waitFor();
    assert.equal(await fiche().getByRole('radio', { name: /^Tâches/ }).isChecked(), true);
    assert.equal(await fiche().getByRole('radio', { name: /^Lectures/ }).isDisabled(), true);
    assert.deepEqual(recus.find(r => r.action === 'finish'), { action: 'finish', code: 'le-code', state: 'abc' });
    await fiche().getByRole('button', { name: 'Relier cette base' }).click();
    await w.getByText('Venue de Notion').waitFor();
    await page.waitForFunction(() => /Notion · Tâches[\s\S]*À jour/.test(document.querySelector('[data-widget=taches] .tasks-notion')?.innerText ?? ''));
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.equal(b.rows.taches.items.length, 2);
    assert.equal(b.rows.taches.items.find(t => t.id === 't1').notion.p, 'p-t1');

    // Une tâche ajoutée dans Folva part vers Notion quelques secondes après.
    await page.waitForTimeout(3500); // une synchro déjà planifiée part d'abord
    const avant = recus.filter(r => r.action === 'sync').length;
    await w.getByRole('textbox', { name: 'Nouvelle tâche' }).fill('Écrite dans Folva');
    await w.getByRole('textbox', { name: 'Nouvelle tâche' }).press('Enter');
    await page.waitForTimeout(4500);
    const syncs = recus.filter(r => r.action === 'sync');
    assert.equal(syncs.length, avant + 1);
    assert.ok(syncs.at(-1).items.some(t => t.text === 'Écrite dans Folva'));

    // Rechargement : déjà relié, la synchro repart seule.
    await page.reload();
    await w.getByText('Écrite dans Folva').waitFor();
    await page.waitForFunction(() => /À jour/.test(document.querySelector('[data-widget=taches] .tasks-notion')?.textContent ?? ''));
    assert.equal(recus.filter(r => r.action === 'sync').length, avant + 2);

    // Délier : les tâches restent, sans lien.
    await w.getByRole('button', { name: 'Options Notion' }).click();
    await w.getByRole('menuitem', { name: 'Délier' }).click();
    await fiche().getByRole('button', { name: 'Délier', exact: true }).click();
    await w.getByRole('button', { name: 'Relier Notion' }).waitFor();
    // Depuis Personnaliser : « Relier » ouvre tout de suite la fenêtre de connexion Notion (plus de détour par un widget).
    await page.evaluate(() => document.getElementById('open-custom').click());
    await page.locator('#integ-slot .integ-card', { hasText: 'Notion' }).getByRole('button', { name: 'Relier' }).click();
    assert.equal(await page.evaluate(() => document.getElementById('settings').open), false, 'Personnaliser se ferme');
    await fiche().getByRole('button', { name: 'Continuer vers Notion' }).waitFor();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.equal(b.rows.taches.items.length, 3);
    assert.equal(b.rows.taches.items.some(t => t.notion), false);
    assert.deepEqual(errors, []);
    console.log('Tâches ↔ Notion (tableau) : OK');
  } finally {
    await browser.close();
    srv.close?.();
  }
})().catch(e => { console.error(e); process.exit(1); });
