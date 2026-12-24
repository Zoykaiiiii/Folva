// Agenda : import d'un agenda par lien .ics, dans un vrai Chromium, sur le serveur de démo.
// La fonction serveur « agenda » est simulée ici (son analyse du .ics est testée par tests/agenda-ics.check.ts).
// Lancement : NODE_PATH=~/pw/node_modules node tests/agenda-import.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

const day = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv');

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [];
  try {
    const b = srv.bac('plein', 'ics');
    b.rows.agenda = { events: [{ id: 'e1', t: 'Dentiste', d: day(0), h1: '23:00', h2: '23:30' }] };
    const ids = ['agenda', 'aujourdhui'];
    b.rows.ecran = { ...b.rows.ecran, widgets: ids, where: Object.fromEntries(ids.map(id => [id, 'study'])), pages: [{ id: 'study', name: 'Study' }] };

    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const recus = [];
    let reponse = { status: 'ok', nom: 'Cours L2', rdv: [{ t: 'Maths', d: day(0), f: day(0), all: false, h1: '09:00', h2: '10:30', lieu: 'Amphi B' }] };
    await page.route('**/functions/v1/agenda', async route => {
      recus.push(JSON.parse(route.request().postData()));
      await route.fulfill({ status: reponse.status === 'ok' ? 200 : 502, contentType: 'application/json', body: JSON.stringify(reponse) });
    });
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=ics&labo=1&plan=free`);
    const ag = page.locator('#board [data-widget=agenda]');
    await ag.locator('.body > :not(.empty:only-child)').first().waitFor();
    await ag.getByRole('button', { name: 'Agrandir Agenda' }).click();
    const fiche = () => page.locator('dialog.q-fiche[open]').last();

    // Lien refusé par le serveur : message clair, rien n'est ajouté.
    reponse = { status: 'injoignable' };
    await ag.getByRole('button', { name: 'Importer un agenda' }).click();
    await fiche().getByRole('button', { name: /^Google Agenda/ }).click();
    await fiche().getByLabel('Lien de l’agenda').fill('webcal://calendar.google.com/calendar/ical/x/basic.ics');
    await fiche().getByRole('button', { name: 'Importer' }).click();
    await fiche().getByRole('alert').filter({ hasText: 'Impossible de lire ce lien' }).waitFor();

    // Lien valide : la source et ses rendez-vous apparaissent, enregistrés dans la ligne « agenda ».
    reponse = { status: 'ok', nom: 'Cours L2', rdv: [{ t: 'Maths', d: day(0), f: day(0), all: false, h1: '09:00', h2: '10:30', lieu: 'Amphi B' }] };
    await fiche().getByRole('button', { name: 'Importer' }).click();
    await page.waitForFunction(() => !document.querySelector('dialog.q-fiche[open]'));
    assert.equal(recus.length, 2);
    assert.equal(recus[1].url, 'webcal://calendar.google.com/calendar/ical/x/basic.ics');
    assert.equal(recus[1].tz, 'Europe/Paris');
    assert.equal(recus[1].de, day(-3));
    assert.equal(recus[1].a, day(45));
    assert.match(await ag.locator('.q-imports').innerText(), /Cours L2[\s\S]*Mis à jour/);
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    const ligne = b.rows.agenda;
    assert.equal(ligne.sources.length, 1);
    assert.equal(ligne.importes.length, 1);
    assert.equal(ligne.importes[0].src, ligne.sources[0].id);
    assert.equal(ligne.events.length, 1, 'les rendez-vous saisis à la main restent');

    // Visible dans l'agenda (avec le nom de la source) et dans Aujourd'hui.
    assert.match(await ag.locator('.q-semaine').innerText(), /Maths[\s\S]*Amphi B · Cours L2/);
    assert.match(await page.locator('#board [data-widget=aujourdhui] .q-sec-agenda').innerText(), /Maths/);

    // Un rendez-vous importé s'ouvre en lecture seule.
    await ag.locator('.q-semaine').getByRole('button', { name: /^Maths, .*Détails$/ }).click();
    assert.match(await fiche().innerText(), /Rendez-vous importé[\s\S]*Importé de « Cours L2 »/);
    assert.equal(await fiche().locator('input').count(), 0);
    await fiche().getByRole('button', { name: 'Fermer', exact: true }).first().click();
    await page.waitForFunction(() => !document.querySelector('dialog.q-fiche[open]'));

    // Actualiser remplace les rendez-vous importés.
    reponse = { status: 'ok', nom: 'Cours L2', rdv: [{ t: 'Physique', d: day(0), f: day(0), all: false, h1: '14:00', h2: '15:00' }] };
    await ag.getByRole('button', { name: 'Actualiser Cours L2' }).click();
    await ag.locator('.q-semaine').getByText('Physique').waitFor();
    assert.doesNotMatch(await ag.locator('.q-semaine').innerText(), /Maths/);

    // Retirer : la source et ses rendez-vous partent, le reste ne bouge pas.
    await ag.getByRole('button', { name: 'Retirer Cours L2' }).click();
    await fiche().getByRole('button', { name: 'Retirer', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.q-imports .q-import'));
    await page.waitForTimeout(700);
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.equal(b.rows.agenda.sources.length, 0);
    assert.equal(b.rows.agenda.importes.length, 0);
    assert.equal(b.rows.agenda.events.length, 1);
    assert.deepEqual(errors, []);
    console.log('Import d’agenda .ics : OK');
  } finally {
    await browser.close();
    srv.close?.();
  }
})().catch(e => { console.error(e); process.exit(1); });
