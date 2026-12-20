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
      const rep = { start: { status: 'authorize', url: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize?state=ETAT' },
        finish: pret, restore: relie ? pret : { status: 'missing' }, disconnect: { status: 'missing' } }[body.action];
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
    await page.goto(`${srv.url}/dashboard.html?profil=simple&bac=outlookmail&mailoutlook=1`);
    await page.getByRole('button', { name: 'Mail', exact: true }).click();
    const setup = page.getByRole('dialog', { name: 'Connecter Outlook' });
    await setup.getByRole('group', { name: 'Lire mes mails' }).getByRole('radio', { name: 'Autoriser' }).check();
    await setup.getByRole('group', { name: 'Envoyer des mails' }).getByRole('radio', { name: 'Autoriser' }).check();
    await setup.getByRole('button', { name: 'Continuer avec Microsoft' }).click();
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
    assert.deepEqual(errors, []);
    console.log('Mail avec Outlook : OK');
  } finally {
    await browser.close();
    srv.close?.();
  }
})().catch(e => { console.error(e); process.exit(1); });
