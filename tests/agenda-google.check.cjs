// Agenda : connexion Google Agenda de bout en bout dans un vrai Chromium, sur le serveur de démo.
// La fonction « google-agenda » (testée par tests/google-agenda.check.ts) et l'API Google sont simulées ici.
// Lancement : NODE_PATH=~/pw/node_modules node tests/agenda-google.check.cjs [dossier de captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./brut.cjs');
const { custom } = require('./menu.cjs');

const day = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv');

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [], dossier = process.argv[2];
  try {
    const b = srv.bac('plein', 'google');
    b.abonnement = { plan: 'worker', statut: 'actif', fin: null };
    b.rows.agenda = { events: [] };
    b.rows.ecran = { ...b.rows.ecran, widgets: ['agenda'], where: { agenda: 'study' }, pages: [{ id: 'study', name: 'Study' }] };
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const recus = [], google = [];
    let relie = false, expire = false, panne = false;
    const pret = { status: 'ready', email: 'lea@gmail.com', token: 'jeton', expiresAt: Date.now() + 3600e3 };
    await page.route('**/functions/v1/outlook', r => r.fulfill({ json: { status: 'missing' } }));
    await page.route('**/functions/v1/google-agenda', async route => {
      const body = JSON.parse(route.request().postData());
      recus.push(body);
      if (body.action === 'finish') { relie = true; expire = false; }
      if (body.action === 'disconnect') relie = false;
      await route.fulfill({ json: {
        start: { status: 'authorize', url: 'https://accounts.google.com/o/oauth2/v2/auth?state=ETAT' }, finish: pret, disconnect: { status: 'missing' },
        restore: expire ? { status: 'reconnect', email: 'lea@gmail.com' } : relie ? pret : { status: 'missing' },
      }[body.action] });
    });
    // Google renvoie directement vers la page de retour, comme après un accord.
    await page.route('https://accounts.google.com/**', route => route.fulfill({ status: 302, headers: { location: `${srv.url}/google-retour.html?code=CODE&state=ETAT` } }));
    const heure = (n, h) => ({ dateTime: `${day(n)}T${h}:00+01:00` });
    await page.route('https://www.googleapis.com/calendar/v3/**', async route => {
      const url = new URL(route.request().url());
      google.push({ url, auth: route.request().headers().authorization });
      if (url.pathname.endsWith('/calendarList')) return route.fulfill({ json: { items: [{ id: 'lea@gmail.com', primary: true, selected: true }, { id: 'fac#1@group.calendar.google.com', selected: true }, { id: 'cache@x' }, { id: 'parti@x', selected: true }] } });
      if (url.pathname.includes('parti')) return route.fulfill({ status: 404, json: {} });
      if (panne) return route.fulfill({ status: 500, json: {} });
      if (url.pathname.includes('fac')) return route.fulfill({ json: { items: [
        { iCalUID: 'a', summary: 'Réunion projet', start: heure(0, '14:00'), end: heure(0, '15:00') }, // déjà dans l'autre agenda
        { iCalUID: 'f', summary: 'Droit civil', start: heure(0, '08:00'), end: heure(0, '10:00') },
      ] } });
      if (!url.searchParams.get('pageToken')) return route.fulfill({ json: { nextPageToken: 'P2', items: [
        { iCalUID: 'a', summary: 'Réunion projet', start: heure(0, '14:00'), end: heure(0, '15:00'), location: 'Salle 2' },
        { iCalUID: 'b', status: 'cancelled', summary: 'Annulé', start: heure(0, '16:00'), end: heure(0, '17:00') },
        { iCalUID: 'c', summary: 'Refusé', start: heure(0, '16:00'), end: heure(0, '17:00'), attendees: [{ self: true, responseStatus: 'declined' }] },
      ] } });
      return route.fulfill({ json: { items: [{ iCalUID: 'd', summary: 'Congés', start: { date: day(1) }, end: { date: day(3) } }] } });
    });
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=google`);
    const ag = page.locator('#board [data-widget=agenda]');
    const agrandir = () => ag.getByRole('button', { name: 'Agrandir Agenda' }).click();
    const fiche = () => page.locator('dialog.q-fiche[open]').last();
    const connecter = async () => {
      assert.match(await fiche().innerText(), /Connecter Google Agenda à Folva[\s\S]*Jamais de modification/);
      // La page est déjà dashboard.html avant de partir : on attend la fin de la connexion, pas l'adresse.
      const fini = page.waitForResponse(r => r.url().endsWith('/google-agenda') && r.request().postData()?.includes('finish'));
      await fiche().getByRole('button', { name: 'Continuer vers Google' }).click();
      await fini;
    };
    await agrandir();
    await ag.getByRole('button', { name: 'Importer un agenda' }).click();
    if (dossier) await page.screenshot({ path: `${dossier}/choix.png` });
    await fiche().getByRole('button', { name: /^Google Agenda/ }).click();
    if (dossier) { await page.waitForTimeout(400); await page.screenshot({ path: `${dossier}/accord.png` }); }
    await connecter();
    await agrandir();
    await ag.locator('.q-semaine').getByText('Réunion projet').waitFor();
    if (dossier) { await page.waitForTimeout(400); await page.screenshot({ path: `${dossier}/relie.png` }); }
    assert.deepEqual(recus.slice(0, 2), [{ action: 'start' }, { action: 'finish', code: 'CODE', state: 'ETAT' }]);
    assert.ok(google.every(g => g.auth === 'Bearer jeton'));
    assert.equal(google.some(g => g.url.pathname.includes('cache')), false, 'agenda masqué chez Google : pas lu');
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    const ligne = () => b.rows.agenda;
    assert.deepEqual(ligne().sources.map(x => [x.url, x.nom]), [['google:', 'Google Agenda']]);
    assert.deepEqual(ligne().importes.map(e => e.t), ['Droit civil', 'Réunion projet', 'Congés'], 'triés, sans annulé, refusé ni doublon');
    const [cours, reunion, conges] = ligne().importes;
    assert.deepEqual([cours.h1, cours.h2, reunion.lieu], ['08:00', '10:00', 'Salle 2']);
    assert.deepEqual([conges.d, conges.f, conges.all], [day(1), day(2), true], 'fin exclusive chez Google');

    // Une panne de Google garde les rendez-vous déjà là.
    panne = true;
    await ag.getByRole('button', { name: 'Actualiser Google Agenda' }).click();
    await ag.locator('.q-import-err').getByText('Google Agenda indisponible').waitFor();
    await page.waitForTimeout(500);
    assert.equal(ligne().importes.length, 3);
    panne = false;

    // Accès retiré chez Google : la pastille propose de se reconnecter, et l'erreur disparaît ensuite.
    expire = true;
    b.rows.agenda.sources[0].maj = 1; // vieille mise à jour : relue à l'ouverture
    await page.reload();
    await ag.getByRole('button', { name: 'Reconnecter' }).click();
    await connecter();
    await page.waitForFunction(() => { const a = document.querySelector('#board [data-widget=agenda]'); return a && !a.textContent.includes('Accès expiré'); });
    for (let i = 0; i < 50 && ligne().sources[0].err; i++) await page.waitForTimeout(100);
    assert.equal(ligne().sources.length, 1);
    assert.equal(ligne().sources[0].err, undefined);

    // Personnaliser → Intégrations : relié, puis délié ; les rendez-vous partent avec.
    await custom(page);
    const carte = page.locator('.integ-card', { has: page.getByRole('heading', { name: 'Google Agenda', exact: true }) });
    await carte.locator('.integ-badge', { hasText: /^Relié$/ }).waitFor();
    if (dossier) await page.locator('#integ-slot').screenshot({ path: `${dossier}/integrations.png` });
    await carte.getByRole('button', { name: 'Délier' }).click();
    await page.locator('dialog[open]').last().getByRole('button', { name: 'Délier', exact: true }).click();
    await carte.locator('.integ-badge', { hasText: /^Non relié$/ }).waitFor();
    for (let i = 0; i < 50 && ligne().sources.length; i++) await page.waitForTimeout(100); // l'enregistrement est différé
    assert.deepEqual([ligne().sources, ligne().importes], [[], []]);
    assert.equal(recus.at(-2).action, 'disconnect');
    assert.deepEqual(errors, []);
    console.log('Connexion Google Agenda : OK');
  } finally {
    await browser.close();
    srv.close?.();
  }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
