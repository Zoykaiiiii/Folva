// NODE_PATH=~/pw/node_modules node --test tests/login-anglais.check.cjs
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');

const FRANCAIS = /[éèêàùçô]|\b(le|la|les|des|une|avec|pour|ton|tes|ta|dans|sur|ou|par|mot|adresse|valider|renvoyer|connexion|toujours)\b/i;
const TIKTOK = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 musical_ly_32 BytedanceWebview';

test('Connexion en anglais et en français', async t => {
  const server = await start();
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); await server.close(); });
  let reponse = { status: 200, body: {} };
  const ouvrir = async ({ query = '', choix, sansSupabase, ...options }) => {
    const context = await browser.newContext(options);
    if (choix) await context.addInitScript(l => localStorage.setItem('renzvi:language', l), choix);
    // Aucun email réel : tout Supabase est simulé.
    await context.route('https://*.supabase.co/**', r => r.fulfill({ status: reponse.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(reponse.body) }));
    if (sansSupabase) await context.route('https://cdn.jsdelivr.net/**', r => r.abort());
    const page = await context.newPage();
    page.erreurs = [];
    page.on('pageerror', e => page.erreurs.push(e.message));
    await page.goto(server.url + '/login.html' + query);
    return page;
  };
  const langue = page => page.locator('html').getAttribute('lang');
  // Tout, même caché : textes, titre et libellés d'accessibilité.
  const sansFrancais = async (page, ou) => {
    const textes = await page.evaluate(() => {
      const tout = [document.title, ...[...document.querySelectorAll('[aria-label]')].map(e => e.ariaLabel)];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (!w.currentNode.parentElement.closest('script,style,noscript,option')) tout.push(w.currentNode.data.trim());
      return tout.filter(Boolean);
    });
    assert.deepEqual(textes.filter(x => FRANCAIS.test(x)), [], ou);
  };

  await t.test('anglais : tous les écrans et messages', async () => {
    const page = await ouvrir({ locale: 'en-US', viewport: { width: 1440, height: 900 } });
    assert.equal(await langue(page), 'en');
    await page.getByRole('dialog', { name: 'Cookie preferences' }).waitFor();
    await sansFrancais(page, 'email');
    if (process.env.SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: process.env.SHOTS + '/login-en.png' }); }
    await page.getByRole('button', { name: 'Manage cookies' }).click();
    await sansFrancais(page, 'cookies');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.click('#send');
    assert.equal(await page.textContent('#email-msg'), 'Enter a valid email address.');
    await page.fill('#email', 'lea@example.com');
    reponse = { status: 429, body: { code: 429, error_code: 'over_email_send_rate_limit', msg: 'limit' } };
    await page.click('#send');
    await page.getByText('Too many requests').waitFor();
    reponse = { status: 400, body: { code: 400, msg: 'x' } };
    await page.click('#send');
    await page.getByText('That didn’t work').waitFor();
    reponse = { status: 200, body: {} };
    await page.click('#send');
    await page.getByRole('heading', { name: 'Enter your code' }).waitFor();
    assert.match(await page.textContent('#resend'), /^Resend in \d+s$/);
    await sansFrancais(page, 'code');
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/login-en-code.png' });
    await page.fill('#code', 'abc');
    await page.click('#verify');
    assert.equal(await page.textContent('#code-msg'), 'Enter the numeric code from your email.');
    reponse = { status: 403, body: { code: 403, error_code: 'otp_expired', msg: 'expired' } };
    await page.fill('#code', '123456');
    await page.click('#verify');
    await page.getByText('This code is wrong or has expired.').waitFor();
    assert.deepEqual(page.erreurs, []);
  });

  await t.test('anglais : TikTok, retour de Google, tarifs, panne', async () => {
    await sansFrancais(await ouvrir({ locale: 'en-US', userAgent: TIKTOK, viewport: { width: 375, height: 812 } }), 'TikTok');
    await sansFrancais(await ouvrir({ locale: 'en-US', query: '?error=access_denied' }), 'Google');
    const achat = await ouvrir({ locale: 'fr-FR', query: '?offre=pro&rythme=an&langue=en' });
    await sansFrancais(achat, 'tarifs');
    assert.match(await achat.textContent('#intro'), /Log in to get Pro/);
    await sansFrancais(await ouvrir({ locale: 'en-US', sansSupabase: true }), 'panne');
  });

  await t.test('choix de la langue', async () => {
    assert.equal(await langue(await ouvrir({ locale: 'de-DE' })), 'en');
    assert.equal(await langue(await ouvrir({ locale: 'en-US', choix: 'fr' })), 'fr');
    assert.equal(await langue(await ouvrir({ locale: 'fr-FR' })), 'en', 'même un navigateur français');
    const fr = await ouvrir({ locale: 'fr-FR', choix: 'fr' });
    assert.equal(await langue(fr), 'fr');
    assert.equal(await fr.title(), 'Connexion — Folva');
    assert.equal((await fr.textContent('#send')), 'Recevoir mon code');
    assert.equal((await fr.textContent('.tagline')), 'Tes outils, au même endroit');
    await fr.click('#send');
    assert.equal(await fr.textContent('#email-msg'), 'Il manque une adresse email valide.');
    // Le menu de langue donne la vraie page française, même venu de /en/tarifs et sans traducteur du navigateur.
    const p = await ouvrir({ locale: 'fr-FR', query: '?offre=pro&rythme=an&langue=en' });
    await p.evaluate(() => localStorage.setItem('flowzvi:cookies', '{"necessary":true,"playlistCovers":false}')); // le bandeau couvrirait le menu
    await p.reload();
    await p.locator('[data-language-picker] summary').click();
    await p.locator('[data-language-picker] select').selectOption('fr');
    await Promise.all([p.waitForURL(/langue=fr/), p.locator('[data-language-picker] button').click()]);
    assert.equal(await p.textContent('#send'), 'Recevoir mon code');
    assert.equal(await p.evaluate(() => localStorage.getItem('renzvi:language')), 'fr');
  });
});
