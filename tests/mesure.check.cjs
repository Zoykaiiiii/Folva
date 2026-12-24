const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

test('Mesure d’audience : vrai site seulement, adresses nettoyées, refus respecté', async t => {
  const server = await start();
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); await server.close(); });
  const context = await browser.newContext();
  let charges = 0;
  await context.route('**/_vercel/insights/script.js', route => {
    charges++;
    return route.fulfill({ contentType: 'text/javascript', body: '' });
  });
  const page = await context.newPage();
  for (const nom of ['legal', 'login', 'dashboard']) {
    await page.goto(`${server.url}/${nom}.html`);
    assert.equal(await page.locator('script[src="/mesure.js"]').count(), 1, nom);
  }
  assert.equal(charges, 0, 'rien en local');

  // folva.app est servi par le serveur de test : aucune requête ne part vers le vrai site.
  await context.route('https://folva.app/**', async route => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/_vercel/')) return route.fallback();
    return route.fulfill({ response: await route.fetch({ url: server.url + url.pathname }) });
  });
  const envoi = url => page.evaluate(u => [...window.vaq].find(a => a[0] === 'beforeSend')[1]({ type: 'pageview', url: u }), url);
  await page.goto('https://folva.app/legal.html');
  await page.waitForFunction(() => window.vaq);
  await page.waitForLoadState('networkidle');
  assert.equal(charges, 1);
  assert.equal((await envoi('https://folva.app/login?ref=abc#email=a@b.fr')).url, 'https://folva.app/login');
  assert.equal(await envoi('https://folva.app/login#access_token=x'), null, 'même page comptée une fois');
  assert.equal((await envoi('https://folva.app/tarifs')).url, 'https://folva.app/tarifs');

  await page.getByRole('button', { name: 'Refuser la mesure d\'audience' }).click();
  assert.equal(await envoi('https://folva.app/espace'), null);
  await page.reload();
  const accepter = page.getByRole('button', { name: 'Accepter à nouveau la mesure d\'audience' });
  await accepter.waitFor();
  await page.waitForLoadState('networkidle');
  assert.equal(charges, 1, 'script non chargé après refus');
  if (process.env.SHOTS) await page.locator('#audience').scrollIntoViewIfNeeded().then(() => page.screenshot({ path: process.env.SHOTS + '/mesure.png' }));
  await accepter.click();
  await page.reload();
  await page.waitForLoadState('networkidle');
  assert.equal(charges, 2);
});
