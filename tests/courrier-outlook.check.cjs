// Mail avec Outlook (Microsoft Graph) de bout en bout dans un vrai Chromium, sur le serveur de démo.
// La fonction « outlook », la connexion Microsoft et Graph sont simulées ici. Lancement :
// NODE_PATH=~/pw/node_modules node tests/courrier-outlook.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64').toString('base64');
const lien = id => `https://outlook.office.com/mail/inbox/id/${id}`;
const msg = (id, sujet, de, quand, extra = {}) => ({
  id, conversationId: 'conv-1', subject: sujet, from: { emailAddress: { name: de, address: 'mina@exemple.fr' } },
  toRecipients: [{ emailAddress: { name: 'Léa', address: 'lea@outlook.fr' } }], receivedDateTime: quand, isRead: false,
  flag: { flagStatus: 'notFlagged' }, bodyPreview: `Aperçu ${sujet}`, internetMessageId: `<${id}@exemple.fr>`, webLink: lien(id), hasAttachments: false, ...extra,
});

// Captures : node tests/courrier-outlook.check.cjs <dossier>
const photo = async (page, nom) => { if (process.argv[2]) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.argv[2]}/${nom}.png` }); } };
// Agenda coché, école qui bloque, accès expiré, et le centre Intégrations (un compte, deux usages).
async function autresCas(browser, srv) {
  const ouvrir = async (nom, etat, retour) => {
    const b = srv.bac('simple', nom), recus = [], errors = [];
    b.abonnement = { plan: 'worker', statut: 'actif' };
    const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' })).newPage();
    page.setDefaultTimeout(15_000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/functions/v1/outlook', async route => {
      const body = JSON.parse(route.request().postData());
      recus.push(body);
      const pret = () => ({ status: 'ready', email: 'lea@outlook.fr', token: 'jeton', expiresAt: Date.now() + 3600e3, agenda: etat.agenda, mails: etat.mails });
      if (body.action === 'finish') Object.assign(etat, { relie: true, mails: true, agenda: true });
      if (body.action === 'retirer') { etat[body.droit] = false; etat.relie = etat.agenda || etat.mails; }
      const rep = { start: { status: 'authorize', url: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize?state=ETAT' }, finish: pret(), retirer: { status: 'retire' },
        restore: etat.expire ? { status: 'reconnect', email: 'lea@outlook.fr' } : etat.relie ? pret() : { status: 'missing' } }[body.action];
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify(rep) });
    });
    await page.route('https://login.microsoftonline.com/**', route => route.fulfill({ status: 302, headers: { location: `${srv.url}/outlook-retour.html?state=ETAT&${retour}` } }));
    await page.route('https://graph.microsoft.com/**', route => route.fulfill({ contentType: 'application/json', body: '{"value":[]}' }));
    await page.goto(`${srv.url}/dashboard.html?profil=simple&bac=${nom}`);
    await page.locator('#screen').waitFor();
    await page.waitForFunction(() => !document.getElementById('open-courrier').hidden);
    return { page, recus, errors, b, mail: () => page.evaluate(() => document.getElementById('open-courrier').click()) };
  };
  const continuer = page => page.locator('dialog.integ-fiche[open]').getByRole('button', { name: 'Continuer vers Microsoft' }).click();
  await Promise.all([
    (async () => {
      const m = await ouvrir('mailagenda', {}, 'code=CODE');
      await m.mail();
      await m.page.getByRole('checkbox', { name: /Relier aussi mon agenda/ }).check();
      await photo(m.page, 'accord');
      await Promise.all([m.page.waitForEvent('load'), continuer(m.page)]);
      await m.page.waitForFunction(() => document.querySelector('#courrier-dialog')?.open && document.querySelector('.courrier-account'));
      assert.deepEqual(m.recus.find(r => r.action === 'start'), { action: 'start', agenda: true, mails: true });
      for (let i = 0; i < 60 && !m.b.rows.agenda?.sources?.length; i++) await m.page.waitForTimeout(100);
      assert.deepEqual(m.b.rows.agenda.sources.map(x => x.url), ['outlook:'], 'l’agenda coché arrive dans Agenda');
      // Intégrations : couper Agenda garde Mail.
      await m.page.evaluate(() => { document.querySelector('#courrier-dialog').close(); document.querySelector('#settings').showModal(); folvaInteg.centre(document.querySelector('#integ-slot'), { userId: 'x', labo: true }); });
      const centre = m.page.locator('#integ-slot');
      await centre.getByRole('checkbox', { name: 'Mail' }).waitFor();
      await centre.getByRole('checkbox', { name: 'Mail' }).scrollIntoViewIfNeeded();
      await photo(m.page, 'centre');
      await centre.getByRole('checkbox', { name: 'Agenda' }).uncheck();
      await m.page.waitForFunction(() => document.querySelector('.integ-usages input:not(:checked)'));
      assert.equal(await centre.getByRole('checkbox', { name: 'Mail' }).isChecked(), true);
      for (let i = 0; i < 60 && m.b.rows.agenda.sources.length; i++) await m.page.waitForTimeout(100);
      assert.deepEqual(m.b.rows.agenda.sources, [], 'retiré du widget Agenda');
      assert.equal(await centre.getByText('Gmail').count(), 0);
      assert.deepEqual(m.errors, []);
    })(),
    (async () => {
      const m = await ouvrir('mailecole', {}, 'error=access_denied&error_description=AADSTS90094%3A+admin');
      await m.mail();
      await Promise.all([m.page.waitForEvent('load'), continuer(m.page)]);
      const f = m.page.getByRole('dialog', { name: 'Ton école bloque la connexion' });
      await f.waitFor();
      await photo(m.page, 'ecole');
      await f.getByRole('button', { name: 'Ajouter mon agenda par lien' }).click();
      await m.page.locator('.widget[data-widget=agenda]').first().waitFor();
      assert.deepEqual(m.errors, []);
    })(),
    (async () => {
      const m = await ouvrir('mailannule', {}, 'error=access_denied&error_description=AADSTS65004%3A+declined');
      await m.mail();
      await Promise.all([m.page.waitForEvent('load'), continuer(m.page)]);
      await m.page.getByText('La connexion à Outlook a été annulée.').waitFor();
      assert.deepEqual(m.errors, []);
    })(),
    (async () => {
      const m = await ouvrir('mailexpire', { expire: true }, 'code=CODE');
      await m.mail();
      const f = m.page.getByRole('dialog', { name: 'Reconnecte Outlook' });
      await f.waitFor();
      assert.match(await f.innerText(), /lea@outlook\.fr/);
      await photo(m.page, 'expire');
      // Notes : pas de barre blanche quand on écrit, même dans les styles récents.
      await m.page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.documentElement.dataset.modele = 'glass'; document.querySelector('textarea.notes').focus(); });
      assert.equal(await m.page.evaluate(() => getComputedStyle(document.querySelector('textarea.notes')).outlineStyle), 'none');
      assert.deepEqual(m.errors, []);
    })(),
  ]);
}

(async () => {
  const srv = await start();
  const b = srv.bac('simple', 'outlookmail');
  b.abonnement = { plan: 'worker', statut: 'actif' };
  const browser = await chromium.launch();
  const errors = [], recus = [], graph = [];
  let envoi = null, relie = false;
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/functions/v1/outlook', async route => {
      const body = JSON.parse(route.request().postData());
      recus.push(body);
      const pret = { status: 'ready', email: 'lea@outlook.fr', token: 'jeton', expiresAt: Date.now() + 3600e3, agenda: false, mails: true };
      if (body.action === 'finish') relie = true;
      if (body.action === 'retirer') relie = false;
      const rep = { start: { status: 'authorize', url: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize?state=ETAT' },
        finish: pret, restore: relie ? pret : { status: 'missing' }, retirer: { status: 'missing' } }[body.action];
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify(rep) });
    });
    await page.route('https://login.microsoftonline.com/**', route => route.fulfill({ status: 302, headers: { location: `${srv.url}/outlook-retour.html?code=CODE&state=ETAT` } }));
    const m1 = msg('m1', 'Dossier de stage', 'Mina Laurent', '2026-12-18T09:00:00Z', { body: { contentType: 'text', content: 'Premier message.' } });
    const m2 = msg('m2', 'RE: Dossier de stage', 'Mina Laurent', '2026-12-19T10:00:00Z', { hasAttachments: true,
      body: { contentType: 'html', content: '<p>Voici le document pour vendredi.</p><img src="cid:logo@ex" alt="Logo intégré">' } });
    const m3 = msg('m3', 'Réunion lundi', 'Hugo', '2026-12-20T08:00:00Z', { conversationId: 'conv-2', isRead: true });
    await page.route('https://graph.microsoft.com/**', async route => {
      const req = route.request(), url = new URL(req.url());
      graph.push(decodeURIComponent((url.pathname + url.search).replace(/\+/g, ' ')));
      assert.equal(req.headers().authorization, 'Bearer jeton');
      const json = body => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
      if (req.method() === 'POST' && url.pathname === '/v1.0/me/sendMail') { envoi = { type: req.headers()['content-type'], body: req.postData() }; return route.fulfill({ status: 202 }); }
      if (url.pathname === '/v1.0/me/mailFolders/inbox/messages') return json({ value: [m3, m2].map(({ body, ...m }) => m) });
      if (url.pathname === '/v1.0/me/messages/m2') return json(m2);
      if (url.pathname === '/v1.0/me/messages/m2/attachments') return json({ value: [{ id: 'a1', name: 'logo.gif', contentType: 'image/gif', contentId: 'logo@ex', contentBytes: gif }] });
      if (url.pathname === '/v1.0/me/messages' && url.searchParams.get('$filter') === "conversationId eq 'conv-1'") return json({ value: [m2, m1] });
      return route.fulfill({ status: 404, body: '{}' });
    });
    await page.goto(`${srv.url}/dashboard.html?profil=simple&bac=outlookmail`);
    await page.getByRole('button', { name: 'Mail', exact: true }).click();
    const setup = page.getByRole('dialog', { name: 'Connecter Outlook à Folva' });
    await setup.waitFor();
    assert.doesNotMatch(await setup.innerText(), /Gmail/);
    assert.equal(await setup.getByRole('checkbox', { name: /Relier aussi mon agenda/ }).isChecked(), false, 'décoché au départ');
    await setup.getByRole('button', { name: 'Continuer vers Microsoft' }).click();
    // Retour de Microsoft : Mail se rouvre seul, connecté.
    await page.waitForURL(/dashboard\.html/);
    const dialog = page.getByRole('dialog', { name: 'Mail' });
    await dialog.getByText('Réunion lundi', { exact: true }).waitFor();
    assert.deepEqual(recus.find(r => r.action === 'start'), { action: 'start', agenda: false, mails: true });
    assert.deepEqual(recus.find(r => r.action === 'finish'), { action: 'finish', code: 'CODE', state: 'ETAT' });
    assert.ok(graph.some(g => g.includes('/mailFolders/inbox/messages') && g.includes('$orderby=receivedDateTime desc')));
    assert.equal(await page.getByLabel('Réglages du compte Outlook').locator('img').getAttribute('src'), '/landing/logos/outlook.svg');
    // Ouvrir : toute la conversation, l'image intégrée à sa place, le lien vers Outlook.
    await dialog.locator('.courrier-row', { hasText: 'Dossier de stage' }).click();
    await dialog.getByText('Voici le document pour vendredi.').waitFor();
    assert.match(await dialog.getByRole('img', { name: 'Logo intégré' }).getAttribute('src'), /^data:image\/gif;base64,/);
    await dialog.getByRole('button', { name: /message précédent/ }).waitFor();
    assert.equal(await dialog.getByRole('link', { name: 'Ouvrir dans Outlook' }).getAttribute('href'), lien('m2'));
    // Répondre : le message part par Graph, en MIME, rattaché à la conversation.
    await dialog.getByRole('button', { name: 'Répondre', exact: true }).click();
    await dialog.getByRole('textbox', { name: 'Ta réponse' }).fill('Merci, je regarde.');
    await dialog.getByRole('button', { name: 'Envoyer', exact: true }).click();
    await page.waitForFunction(() => true);
    for (let i = 0; i < 50 && !envoi; i++) await page.waitForTimeout(100);
    assert.equal(envoi.type, 'text/plain');
    const mime = Buffer.from(envoi.body, 'base64').toString('utf8');
    assert.match(mime, /To: mina@exemple\.fr/);
    assert.match(mime, /In-Reply-To: <m2@exemple\.fr>/);
    assert.match(Buffer.from(mime.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8'), /Merci, je regarde\./);
    // Créer une tâche : elle garde le lien Outlook du message.
    await dialog.getByRole('button', { name: 'Créer une tâche' }).click();
    await dialog.getByText('Tâche enregistrée').waitFor();
    assert.equal(b.rows.taches.items[0].source, lien('m2'));
    // Se déconnecter de Mail garde l'Agenda et ferme Mail.
    await dialog.getByLabel('Réglages du compte Outlook').click();
    await dialog.getByRole('button', { name: 'Déconnecter de Mail' }).click();
    await page.waitForFunction(() => !document.querySelector('#courrier-dialog').open);
    assert.deepEqual(recus.at(-1), { action: 'retirer', droit: 'mails' });
    assert.equal(await page.locator('dialog.integ-fiche').count(), 0);
    // Rouvrir Mail ensuite repropose Outlook, sans rester bloqué sur la vérification.
    await page.evaluate(() => document.getElementById('open-courrier').click());
    await setup.waitFor();
    assert.deepEqual(errors, []);
    await autresCas(browser, srv);
    console.log('Mail avec Outlook : OK');
  } finally {
    await browser.close();
    srv.close?.();
  }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
