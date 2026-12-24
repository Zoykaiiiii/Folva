// Acheter depuis /tarifs : pas connecté → connexion → retour aux tarifs avec son choix → paiement. Supabase et Whop simulés, vente ouverte pour le test.
// Il faut la landing lancée : npm --prefix prototype run dev -- -p 3210 (ou LANDING=adresse).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const SITE = process.env.LANDING || 'http://localhost:3210', PHOTOS = process.env.PHOTOS;
const SB = 'https://xjkmztfsyyccveaeyzov.supabase.co';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const JWT = `${b64({ alg: 'HS256' })}.${b64({ sub: 'u1', exp: 4102444800, role: 'authenticated' })}.sig`;
const USER = { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'lea@exemple.fr', app_metadata: {}, user_metadata: {}, created_at: '2026-11-03T00:00:00Z' };
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

(async () => {
  const nav = await chromium.launch();
  const ouvrir = async (width, locale) => {
    const ctx = await nav.newContext({ viewport: { width, height: 900 }, locale }), envois = [], etat = { statut: 200 };
    let ouverte = false;
    await ctx.route(/\/_next\/static\/.*\.js/, async r => {
      const rep = await r.fetch(), corps = await rep.text(), neuf = corps.replace(/(VENTE = \{\s*ouverte: )false/g, '$1true');
      if (neuf !== corps) ouverte = true;
      await r.fulfill({ response: rep, body: neuf });
    });
    await ctx.route(`${SB}/**`, r => {
      const q = r.request(), url = q.url(), json = (status, body) => r.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      if (url.includes('/whop/checkout')) { envois.push([q.postDataJSON(), q.headers().authorization]); return json(etat.statut, etat.statut === 200 ? { url: 'https://whop.com/checkout/essai' } : {}); }
      if (url.includes('/auth/v1/verify')) return json(200, { access_token: JWT, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: USER });
      return json(200, url.includes('/auth/v1/user') ? USER : {});
    });
    await ctx.route('https://whop.com/**', r => r.fulfill({ contentType: 'text/html', body: 'Whop' }));
    await ctx.route('**/dashboard.html*', r => r.fulfill({ contentType: 'text/html', body: 'Tableau' }));
    const page = await ctx.newPage();
    return { ctx, page, envois, etat, ouverte: () => ouverte };
  };
  const connexion = async page => {
    await page.fill('#email', 'lea@exemple.fr'); await page.click('#send');
    await page.waitForSelector('#step-code:not([hidden])');
    await page.fill('#code', '12345678'); // la page valide seule, ou au bouton
    await page.locator('#code-form button[type=submit]').click({ timeout: 1500 }).catch(() => {});
  };
  const bouton = (page, offre) => page.locator(`[data-offre=${offre}] .fz-btn`);

  await Promise.all([
    (async () => {
      const { ctx, page, envois, etat, ouverte } = await ouvrir(1280, 'fr-FR');
      await page.goto(`${SITE}/tarifs`);
      await page.getByRole('button', { name: 'Prendre Worker' }).waitFor();
      assert.ok(ouverte(), 'vente ouverte pour le test');
      assert.match(await page.locator('.offres-conditions').innerText(), /renouvelé.*Conditions de vente/);
      await page.locator('.offres-rythme button').last().click();
      await bouton(page, 'worker').click();
      await page.waitForURL('**/login.html?*');
      assert.match(await page.locator('#intro').innerText(), /prendre Worker/);
      assert.equal(envois.length, 0, 'aucun paiement sans connexion');
      if (PHOTOS) { await page.waitForTimeout(1500); await page.screenshot({ path: `${PHOTOS}/achat-connexion.png` }); }
      await connexion(page);
      await page.waitForURL('**/fr/tarifs*');
      await page.getByText('Il ne reste que le paiement').waitFor();
      assert.equal(new URL(page.url()).search, '', 'adresse nettoyée');
      assert.equal(await page.locator('.offres-rythme button').last().getAttribute('aria-pressed'), 'true', 'mensuel gardé');
      assert.equal(await bouton(page, 'worker').evaluate(b => b === document.activeElement && !b.classList.contains('offre-clair')), true, 'Worker mis en avant');
      assert.equal(await bouton(page, 'gratuit').innerText(), 'Continuer en gratuit');
      if (PHOTOS) { await page.waitForTimeout(1800); await page.screenshot({ path: `${PHOTOS}/achat-retour.png` }); }
      assert.equal(envois.length, 0, 'on ne paie que si on clique encore');
      etat.statut = 503; await bouton(page, 'worker').click();
      await page.getByText('Paiement indisponible').waitFor();
      assert.equal(await bouton(page, 'worker').isEnabled(), true, 'on peut réessayer');
      etat.statut = 409; await bouton(page, 'worker').click();
      await page.getByText('Tu as déjà une offre payante').waitFor();
      etat.statut = 200; await bouton(page, 'worker').click();
      await page.waitForURL('https://whop.com/checkout/essai');
      assert.deepEqual(envois.at(-1), [{ plan: 'worker', rythme: 'mois' }, `Bearer ${JWT}`]);
      // Le choix est oublié : une connexion normale mène au tableau.
      await page.goto(`${SITE}/login.html`);
      await page.waitForURL('**/dashboard.html');
      await ctx.close();
    })(),
    (async () => {
      const { ctx, page } = await ouvrir(375, 'en-US');
      await page.goto(`${SITE}/tarifs`);
      await page.getByRole('button', { name: 'Get Pro' }).click();
      await page.waitForURL('**/login.html?*');
      await connexion(page);
      await page.waitForURL('**/en/tarifs*');
      await page.getByText('Only the payment is left').waitFor();
      if (PHOTOS) { await page.waitForTimeout(1500); await page.screenshot({ path: `${PHOTOS}/achat-tel-en.png` }); }
      await ctx.close();
    })(),
    (async () => { // une adresse trafiquée ne mène jamais ailleurs
      const { ctx, page } = await ouvrir(1280, 'fr-FR');
      await page.goto(`${SITE}/login.html?offre=worker&rythme=an&langue=//mechant.fr`);
      await connexion(page);
      await page.waitForURL('**/dashboard.html');
      await ctx.close();
    })(),
  ]);
  await nav.close();
  console.log('achat : connexion, retour aux tarifs et paiement OK');
})().catch(e => { console.error(e); process.exit(1); });
