// Page de paiement (/paiement). Supabase et le formulaire Whop sont simulés : aucun vrai paiement.
// node --test tests/paiement.check.cjs, landing lancée sur 3210 (ou LANDING=adresse), vente ouverte.
const test = require('node:test'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const SITE = process.env.LANDING || 'http://localhost:3210', PHOTOS = process.env.PHOTOS;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const JWT = `${b64({ alg: 'HS256' })}.${b64({ sub: 'u1', exp: 4102444800, role: 'authenticated' })}.sig`;
const USER = { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'lea@exemple.fr', app_metadata: {}, user_metadata: {}, created_at: '2026-11-03T00:00:00Z' };
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
// Le faux formulaire garde ce que la page demande ; payer() joue la fin d'un paiement.
const FAUX = `window.cadres = []; window.WhopElements = () => ({ checkout: { create(o) { const c = { o, vivant: true }; cadres.push(c); window.payer = () => o.onComplete({ result: 'payment' });
  return { create: (n, e) => ({ mount(b) { b.innerHTML = '<p>Whop form</p>'; setTimeout(() => window.ratee ? e.onError({ code: 'x' }) : e.onReady(), 50); } }), destroy() { c.vivant = false; } }; } } });`;

test('page de paiement', { concurrency: 3 }, async t => {
  const nav = await chromium.launch();
  const ouvrir = async ({ adresse = '/fr/paiement?offre=worker&rythme=an', connecte = true, largeur = 1280, hauteur = 900, locale = 'fr-FR', init } = {}) => {
    const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, locale }), page = await ctx.newPage(), envois = [], erreurs = [];
    const etat = { statut: 200, url: null, plan: 'gratuit', script: true, tableau: [{ done: true }] };
    page.on('pageerror', e => erreurs.push(e.message));
    await ctx.addInitScript(([jwt, user, oui]) => {
      localStorage.setItem('flowzvi:cookies', '{"necessary":true,"playlistCovers":false}');
      if (oui) localStorage.setItem('sb-xjkmztfsyyccveaeyzov-auth-token', JSON.stringify({ access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user }));
    }, [JWT, USER, connecte]);
    if (init) await ctx.addInitScript(init);
    await ctx.route('https://xjkmztfsyyccveaeyzov.supabase.co/**', r => {
      const q = r.request(), json = (status, body) => r.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      if (q.url().includes('/whop/checkout')) { const d = q.postDataJSON(); assert.equal(q.headers().authorization, `Bearer ${JWT}`); envois.push(d); return json(etat.statut, etat.statut === 200 ? { url: etat.url ?? `https://whop.com/checkout/ch_${d.plan}${d.rythme}/?session=s` } : {}); }
      return json(200, q.url().includes('renzvi_plan') ? etat.plan : q.url().includes('widget_state') ? etat.tableau : USER);
    });
    await ctx.route('https://cdn.whop.com/**', r => etat.script ? r.fulfill({ contentType: 'text/javascript', body: FAUX }) : r.abort());
    await ctx.route(/\/(dashboard|login)\.html/, r => r.fulfill({ contentType: 'text/html', body: 'Autre page' }));
    return { ctx, page, envois, erreurs, etat, aller: (a = adresse) => page.goto(SITE + a), pret: () => page.locator('.pay-whop:not([data-cache])').waitFor() };
  };
  const dernier = page => page.evaluate(() => { const c = cadres.at(-1).o; return { ...c, onComplete: 0, vivants: cadres.filter(x => x.vivant).length }; });
  const propre = s => s.replace(/[\u00a0\u202f]/g, ' ');
  const cas = (nom, f) => t.test(nom, f);

  await Promise.all([
    cas('commande liée au compte, prix, changement de rythme, code promo', async () => {
      const p = await ouvrir({ adresse: '/fr/paiement?offre=worker&rythme=an&promo=TEST90' }); await p.aller(); await p.pret();
      assert.equal(await p.page.locator('h1').innerText(), 'Folva Worker');
      assert.equal(propre(await p.page.locator('.pay-prix dd').innerText()), '143,90 €');
      assert.match(await p.page.locator('.pay-compte').innerText(), /lea@exemple\.fr/);
      let c = await dernier(p.page);
      assert.deepEqual([c.checkoutConfiguration, c.promoCode, c.locale], ['ch_workeran', 'TEST90', 'fr']);
      assert.match(c.returnUrl, /\/fr\/paiement\?offre=worker&rythme=an$/);
      const mer = await p.page.locator('.offre-mer').boundingBox(); assert.ok(mer.y + mer.height <= 700, `vague visible sans défiler : ${mer.y + mer.height}`);
      await p.page.getByRole('button', { name: 'Mensuel' }).click();
      await p.page.waitForFunction(() => cadres.at(-1).o.checkoutConfiguration === 'ch_workermois'); await p.pret();
      assert.equal(propre(await p.page.locator('.pay-prix dd').innerText()), '14,99 €');
      assert.equal((await dernier(p.page)).vivants, 1, 'un seul formulaire à la fois');
      await p.page.getByRole('button', { name: /^Annuel/ }).click();
      await p.page.waitForFunction(() => cadres.length === 3); await p.pret();
      assert.deepEqual(p.envois, [{ plan: 'worker', rythme: 'an' }, { plan: 'worker', rythme: 'mois' }], 'revenir en arrière ne recrée pas de commande');
      if (PHOTOS) { await p.page.waitForTimeout(1500); await p.page.screenshot({ path: `${PHOTOS}/paiement-pc.png` }); }
      assert.deepEqual(p.erreurs, []); await p.ctx.close();
    }),
    cas('payé : l’offre est annoncée active seulement quand la base le dit', async () => {
      const p = await ouvrir(); await p.aller(); await p.pret(); await p.page.evaluate(() => payer());
      const titre = p.page.locator('.pay-droite h2');
      await p.page.getByText('On confirme ton paiement').waitFor();
      assert.match(await p.page.locator('.pay-droite a').getAttribute('href'), /whop=retour/);
      p.etat.plan = 'worker'; await p.page.getByText('Folva Worker est actif.').waitFor();
      assert.equal(await p.page.locator('.pay-droite a').getAttribute('href'), '/dashboard.html');
      assert.equal(await titre.evaluate(e => e === document.activeElement), true);
      if (PHOTOS) { await p.page.waitForTimeout(1200); await p.page.screenshot({ path: `${PHOTOS}/paiement-fini-pc.png` }); }
      await p.ctx.close();
    }),
    cas('code promo : champ visible, formulaire refait avec le code, sans nouvelle commande', async () => {
      const p = await ouvrir({ hauteur: 700 }); await p.aller(); await p.pret();
      await p.page.getByLabel('Code promo').fill(' LANCEMENT '); await p.page.getByRole('button', { name: 'Appliquer' }).click();
      await p.page.waitForFunction(() => cadres.length === 2); await p.pret();
      const c = await dernier(p.page); assert.deepEqual([c.promoCode, c.checkoutConfiguration, c.vivants], ['LANCEMENT', 'ch_workeran', 1]);
      assert.equal(p.envois.length, 1);
      await p.page.getByLabel('Code promo').fill(''); await p.page.getByRole('button', { name: 'Appliquer' }).click();
      await p.page.waitForFunction(() => cadres.length === 3 && !cadres[2].o.promoCode); await p.ctx.close();
    }),
    cas('compte sans tableau : le paiement mène au funnel', async () => {
      const p = await ouvrir(); p.etat.tableau = []; p.etat.plan = 'worker'; await p.aller(); await p.pret(); await p.page.evaluate(() => payer());
      assert.equal(await p.page.getByRole('link', { name: 'Créer mon tableau' }).getAttribute('href'), '/dashboard.html');
      await p.page.waitForURL('**/dashboard.html'); await p.ctx.close();
    }),
    cas('retour de la banque : réussi, refusé, et adresse trafiquée', async () => {
      const p = await ouvrir();
      await p.aller('/fr/paiement?offre=pro&rythme=mois&payment=pay_1&status=succeeded');
      await p.page.getByText('On confirme ton paiement').waitFor(); await p.page.waitForTimeout(3000);
      assert.equal(await p.page.getByText('est actif').count(), 0, 'status=succeeded ne donne aucun droit');
      assert.equal(new URL(p.page.url()).searchParams.has('status'), false); assert.equal(p.envois.length, 0);
      await p.aller('/fr/paiement?offre=pro&rythme=mois&payment=pay_1&status=failed');
      await p.page.getByText('Le paiement n’a pas abouti').waitFor(); await p.pret(); await p.ctx.close();
    }),
    cas('pas connecté, déjà abonné, offre inconnue', async () => {
      const a = await ouvrir({ connecte: false }); await a.aller(); await a.page.waitForURL('**/login.html?offre=worker&rythme=an&langue=fr'); assert.equal(a.envois.length, 0); await a.ctx.close();
      const b = await ouvrir(); b.etat.statut = 409; await b.aller(); await b.page.getByText('Tu as déjà une offre payante').waitFor(); await b.ctx.close();
      const c = await ouvrir({ adresse: '/fr/paiement?offre=gratuit' }); await c.aller(); await c.page.waitForURL('**/fr/tarifs'); await c.ctx.close();
    }),
    cas('pannes : réessayer, page Whop de secours, adresse étrangère refusée', async () => {
      const a = await ouvrir(); a.etat.statut = 503; await a.aller(); await a.page.getByRole('button', { name: 'Réessayer' }).waitFor();
      a.etat.statut = 200; await a.page.getByRole('button', { name: 'Réessayer' }).click(); await a.pret(); await a.ctx.close();
      const b = await ouvrir(); b.etat.script = false; await b.aller();
      assert.equal(await b.page.getByRole('link', { name: 'Payer sur la page Whop' }).getAttribute('href'), 'https://whop.com/checkout/ch_workeran/?session=s'); await b.ctx.close();
      const c = await ouvrir(); c.etat.url = 'https://mechant.fr/checkout/ch_x/'; await c.aller(); await c.page.getByRole('button', { name: 'Réessayer' }).waitFor();
      assert.equal(await c.page.locator('a[href*=mechant]').count(), 0); await c.ctx.close();
    }),
    cas('téléphone, en anglais : la vague se voit sans défiler, rien ne déborde', async () => {
      for (const largeur of [320, 375]) {
        const p = await ouvrir({ adresse: '/paiement?offre=pro&rythme=mois', largeur, hauteur: 667, locale: 'en-US' }); await p.aller(); await p.pret();
        assert.equal(await p.page.locator('html').getAttribute('lang'), 'en');
        const mer = await p.page.locator('.offre-mer').boundingBox(); assert.ok(mer.y + mer.height <= 667, `vague en bas à ${mer.y + mer.height}`);
        assert.ok((await p.page.locator('.pay-droite').boundingBox()).y < (await p.page.locator('.pay-inclus').boundingBox()).y, 'le paiement avant la liste');
        assert.equal(await p.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        assert.doesNotMatch(await p.page.locator('main').innerText(), /[éèàçù]|Paiement|Prix/);
        if (PHOTOS) { await p.page.waitForTimeout(1500); await p.page.screenshot({ path: `${PHOTOS}/paiement-tel-${largeur}.png` }); }
        p.etat.plan = 'pro'; await p.page.evaluate(() => payer()); await p.page.getByText('Folva Pro is active.').waitFor();
        if (PHOTOS) { await p.page.waitForTimeout(1200); await p.page.screenshot({ path: `${PHOTOS}/paiement-fini-${largeur}.png` }); }
        assert.deepEqual(p.erreurs, []); await p.ctx.close();
      }
    }),
  ]);
  await nav.close();
});
