// Intégrations réservées à Worker : relier Notion, Outlook, un agenda ou Drive ouvre les plans en Gratuit et en Pro,
// et marche en Worker. La carte Outlook suit l'état réel du serveur (relié, à connecter, ou lien .ics s'il répond en erreur).
// Lancement : NODE_PATH=~/pw/node_modules node tests/integrations-worker.check.cjs [dossier de captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./brut.cjs');
const { custom } = require('./menu.cjs');

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [], dossier = process.argv[2];
  const ouvrir = async (plan, outlook) => {
    const bac = `integ${plan}${outlook}`, b = srv.bac('plein', bac);
    b.abonnement = plan === 'gratuit' ? null : { plan, statut: 'actif', fin: null };
    b.rows.agenda = { events: [] };
    b.rows.ecran = { ...b.rows.ecran, widgets: ['agenda', 'taches', 'cahier'], where: { agenda: 'study', taches: 'study', cahier: 'study' }, pages: [{ id: 'study', name: 'Study' }] };
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR', reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('filechooser', () => {}); // sinon le sélecteur de fichiers est annulé et referme « Importer un cours »
    await page.route('**/functions/v1/outlook', r => r.fulfill(outlook === 'panne' ? { status: 503, json: { status: 'error' } }
      : { json: outlook === 'relie' ? { status: 'ready', email: 'lea@exemple.fr', token: 'x', expiresAt: Date.now() + 3600e3, agenda: true, mails: false } : { status: 'missing' } }));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}`);
    await page.waitForSelector('#board .widget:not([hidden])');
    await page.waitForFunction(() => document.documentElement.dataset.integrations);
    return { page, context };
  };
  const carte = (page, nom) => page.locator('.integ-card', { has: page.getByRole('heading', { name: nom, exact: true }) });
  try {
    for (const plan of ['gratuit', 'pro']) {
      const { page, context } = await ouvrir(plan, 'libre');
      const paywall = async raison => {
        await page.waitForSelector('#paywall[open]');
        assert.match(await page.textContent('#pw-why'), new RegExp(`^${raison} fait partie de Worker`));
        await page.keyboard.press('Escape');
        await page.waitForSelector('#paywall:not([open])', { state: 'attached' });
      };
      const pastille = page.locator('#board [data-widget=taches] .integ-off');
      assert.equal(await pastille.locator('.integ-worker').isVisible(), true, 'le mot Worker est écrit sur la pastille');
      await pastille.click();
      await paywall('Relier Notion');
      await custom(page);
      for (const nom of ['Notion', 'Google Agenda', 'Outlook']) assert.equal(await carte(page, nom).locator('.integ-badge').textContent(), 'Worker', nom);
      assert.equal(await carte(page, 'Spotify').locator('.integ-badge').textContent(), 'Par lien');
      if (dossier) { await page.locator('#integ-slot').scrollIntoViewIfNeeded(); await page.locator('#integ-slot').screenshot({ path: `${dossier}/${plan}.png` }); }
      await carte(page, 'Outlook').getByRole('button', { name: 'Voir Worker' }).click();
      await paywall('Relier Outlook');
      // Drive : les deux vrais boutons, sur l'étagère vide puis dans « Importer un cours ».
      await page.evaluate(() => { document.getElementById('settings').close(); });
      await page.locator('[data-widget=cahier] .cahier-livre-open').click();
      const drive = page.locator('.pap-btn', { hasText: 'Google Drive' });
      assert.equal(await drive.locator('.integ-worker').isVisible(), true);
      if (dossier) { await page.waitForTimeout(600); await page.screenshot({ path: `${dossier}/drive.png` }); }
      await drive.click();
      await paywall('Google Drive');
      await page.getByRole('button', { name: 'Choisir un fichier' }).click();
      await page.locator('.ajout-rang .ajout-drive').click();
      await paywall('Google Drive');
      await context.close();
    }
    for (const [etat, badge, bouton] of [['libre', 'Non relié', 'Connecter'], ['relie', 'Relié', 'Délier'], ['panne', 'Par lien .ics', 'Coller un lien']]) {
      const { page, context } = await ouvrir('worker', etat);
      assert.equal(await page.locator('#board .integ-worker').first().isVisible(), false);
      await custom(page);
      const o = carte(page, 'Outlook');
      await o.locator('.integ-badge', { hasText: new RegExp(`^${badge.replace('.', '\\.')}$`) }).waitFor();
      if (dossier) await page.locator('#integ-slot').screenshot({ path: `${dossier}/worker-${etat}.png` });
      await o.getByRole('button', { name: bouton }).click();
      if (etat === 'libre') await page.getByRole('button', { name: 'Continuer vers Microsoft' }).waitFor();
      assert.equal(await carte(page, 'Gmail').count(), 0, 'Gmail n’est plus proposé');
      assert.equal(await page.locator('#paywall[open]').count(), 0);
      await context.close();
    }
    assert.deepEqual(errors, []);
    console.log('integrations-worker : ok');
  } finally { await browser.close(); srv.close?.(); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
