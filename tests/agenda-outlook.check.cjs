// Agenda : connexion Outlook (Microsoft) de bout en bout dans un vrai Chromium, sur le serveur de démo.
// La fonction « outlook » (testée par tests/outlook.check.ts), Microsoft et Graph sont simulés ici.
// Lancement : NODE_PATH=~/pw/node_modules node tests/agenda-outlook.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

const day = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv');

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [];
  try {
    const b = srv.bac('plein', 'outlook');
    b.rows.agenda = { events: [] };
    const ids = ['agenda'];
    b.rows.ecran = { ...b.rows.ecran, widgets: ids, where: { agenda: 'study' }, pages: [{ id: 'study', name: 'Study' }] };
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const recus = [], graph = [];
    await page.route('**/functions/v1/outlook', async route => {
      const body = JSON.parse(route.request().postData());
      recus.push(body);
      const rep = {
        start: { status: 'authorize', url: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize?state=ETAT' },
        finish: { status: 'ready', email: 'lea@outlook.fr', token: 'jeton', expiresAt: Date.now() + 3600e3, agenda: true, mails: false },
        restore: { status: 'ready', email: 'lea@outlook.fr', token: 'jeton', expiresAt: Date.now() + 3600e3, agenda: true, mails: false },
        disconnect: { status: 'missing' },
      }[body.action];
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify(rep) });
    });
    // Microsoft renvoie directement vers la page de retour, comme après un accord.
    await page.route('https://login.microsoftonline.com/**', route => route.fulfill({ status: 302, headers: { location: `${srv.url}/outlook-retour.html?code=CODE&state=ETAT` } }));
    await page.route('https://graph.microsoft.com/**', async route => {
      graph.push({ url: route.request().url(), headers: route.request().headers() });
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ value: [
        { subject: 'Réunion projet', start: { dateTime: `${day(0)}T14:00:00.0000000` }, end: { dateTime: `${day(0)}T15:00:00.0000000` }, isAllDay: false, location: { displayName: 'Salle 2' } },
        { subject: 'Annulé', isCancelled: true, start: { dateTime: `${day(0)}T16:00:00` }, end: { dateTime: `${day(0)}T17:00:00` } },
        { subject: 'Congés', start: { dateTime: `${day(1)}T00:00:00` }, end: { dateTime: `${day(3)}T00:00:00` }, isAllDay: true },
      ] }) });
    });
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=outlook&labo=1&plan=free`);
    const ag = page.locator('#board [data-widget=agenda]');
    await ag.getByRole('button', { name: 'Agrandir Agenda' }).click();
    const fiche = () => page.locator('dialog.q-fiche[open]').last();
    // Une seule entrée : « Importer un agenda », puis Outlook, Google Agenda ou un autre lien.
    assert.equal(await ag.getByRole('button', { name: 'Connecter Outlook' }).count(), 0);
    await ag.getByRole('button', { name: 'Importer un agenda' }).click();
    await fiche().getByRole('button', { name: /^Google Agenda/ }).click();
    assert.match(await fiche().innerText(), /Importer Google Agenda[\s\S]*Adresse secrète/);
    await fiche().getByRole('button', { name: 'Annuler' }).click();
    await ag.getByRole('button', { name: 'Importer un agenda' }).click();
    await fiche().getByRole('button', { name: /^Outlook/ }).click();
    assert.match(await fiche().innerText(), /Connecter Outlook à Folva[\s\S]*Jamais tes mails/);
    await fiche().getByRole('button', { name: 'Continuer vers Microsoft' }).click();
    await page.waitForURL(/dashboard\.html/);
    await ag.getByRole('button', { name: 'Agrandir Agenda' }).click();
    await ag.locator('.q-semaine').getByText('Réunion projet').waitFor();
    assert.deepEqual(recus.map(r => r.action).slice(0, 2), ['start', 'finish']);
    assert.deepEqual(recus[0], { action: 'start', agenda: true, mails: false });
    assert.deepEqual(recus[1], { action: 'finish', code: 'CODE', state: 'ETAT' });
    assert.equal(graph[0].headers.authorization, 'Bearer jeton');
    assert.match(graph[0].headers.prefer, /Europe\/Paris/);
    assert.match(decodeURIComponent(graph[0].url), new RegExp(`startDateTime=${day(-3)}T00:00:00&endDateTime=${day(46)}T00:00:00`));
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    const ligne = b.rows.agenda;
    assert.deepEqual(ligne.sources.map(x => [x.url, x.nom]), [['outlook:', 'Outlook']]);
    const parNom = Object.fromEntries(ligne.importes.map(e => [e.t, e]));
    assert.deepEqual(Object.keys(parNom).sort(), ['Congés', 'Réunion projet'], 'annulé ignoré');
    assert.equal(parNom['Réunion projet'].h1, '14:00');
    assert.equal(parNom['Réunion projet'].lieu, 'Salle 2');
    assert.deepEqual([parNom['Congés'].d, parNom['Congés'].f, parNom['Congés'].all], [day(1), day(2), true], 'fin exclusive chez Microsoft');
    await ag.getByRole('button', { name: 'Importer un agenda' }).click();
    assert.equal(await fiche().getByRole('button', { name: /^Outlook/ }).count(), 0, 'une seule connexion');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog.q-fiche'));
    // Retirer coupe l'Agenda seulement : Mail peut rester relié.
    await ag.getByRole('button', { name: 'Retirer Outlook' }).click();
    await fiche().getByRole('button', { name: 'Retirer', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.q-imports .q-import'));
    await page.waitForTimeout(300);
    assert.deepEqual(recus.at(-1), { action: 'retirer', droit: 'agenda' });
    assert.deepEqual(errors, []);
    console.log('Connexion Outlook dans Agenda : OK');
  } finally {
    await browser.close();
    srv.close?.();
  }
})().catch(e => { console.error(e); process.exit(1); });
