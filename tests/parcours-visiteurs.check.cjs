// Suivi du parcours : rien en local, chaque étape une fois, renvoi si l'envoi a échoué, refus respecté ; page privée lockin.html (la fonction : tests/lockin.test.ts).
// NODE_PATH=~/pw/node_modules node --test tests/parcours-visiteurs.check.cjs   (la base est testée par tests/parcours.check.sql)
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright');
const { start } = require('./brut.cjs');
const RPC = 'https://xjkmztfsyyccveaeyzov.supabase.co/rest/v1/rpc/parcours_noter';
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

test('parcours des visiteurs', { concurrency: 3 }, async t => {
  const server = await start(), nav = await chromium.launch();
  const site = async () => {
    const ctx = await nav.newContext({ locale: 'fr-FR' }), page = await ctx.newPage(), recus = [], etat = { panne: false };
    await ctx.route('**/_vercel/**', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await ctx.route('https://xjkmztfsyyccveaeyzov.supabase.co/**', r => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      if (r.request().url() !== RPC) return r.fulfill({ headers: cors, json: [] });
      if (etat.panne) return r.abort();
      const d = r.request().postDataJSON();
      assert.deepEqual(Object.keys(d).sort(), ['p_etape', 'p_visite'], 'rien d’autre n’est envoyé');
      assert.equal(r.request().headers().authorization, undefined, 'jamais relié au compte');
      recus.push(d);
      return r.fulfill({ status: 204, headers: cors });
    });
    // folva.app est servi par le serveur de test ; l'accueil est une page minimale avec les vrais boutons.
    await ctx.route('https://folva.app/**', async r => {
      const { pathname } = new URL(r.request().url());
      if (pathname.startsWith('/_vercel/')) return r.fallback();
      if (pathname === '/') return r.fulfill({ contentType: 'text/html', body: '<a class="fz-login" href="/login.html">Connexion</a><a class="fz-btn" href="/login.html">Créer</a><script src="/mesure.js"></script>' });
      return r.fulfill({ response: await r.fetch({ url: server.url + pathname }) });
    });
    const etapes = () => recus.map(d => d.p_etape), attendre = async n => { for (let i = 0; i < 60 && recus.length < n; i++) await page.waitForTimeout(50); await page.waitForTimeout(150); };
    return { ctx, page, recus, etat, etapes, attendre };
  };

  await Promise.all([
    t.test('de l’accueil à la connexion, sans doublon', async () => {
      const s = await site();
      await s.page.goto('https://folva.app/'); await s.attendre(1);
      await s.page.reload(); await s.attendre(1);
      await s.page.locator('.fz-btn').click(); await s.page.waitForURL('**/login.html'); await s.attendre(3);
      assert.deepEqual(s.etapes().sort(), ['bouton', 'connexion', 'visite']);
      assert.equal(new Set(s.recus.map(d => d.p_visite)).size, 1, 'une seule visite');
      await s.page.evaluate(() => folvaEtapes.push('compte')); await s.attendre(4);
      assert.equal(s.etapes().at(-1), 'compte');
      await s.ctx.close();
    }),
    t.test('« Connexion » n’est pas le bouton ; une étape perdue est renvoyée ; déjà connecté : pas une visite', async () => {
      const s = await site();
      s.etat.panne = true;
      await s.page.goto('https://folva.app/'); await s.page.waitForTimeout(200);
      s.etat.panne = false;
      await s.page.locator('.fz-login').click(); await s.page.waitForURL('**/login.html'); await s.attendre(2);
      assert.deepEqual(s.etapes().sort(), ['connexion', 'visite']);
      const b = await site();
      await b.ctx.addInitScript(() => localStorage.setItem('sb-xjkmztfsyyccveaeyzov-auth-token', '{}'));
      await b.page.goto('https://folva.app/');
      await b.page.evaluate(() => folvaEtapes.push('compte')); await b.attendre(1);
      assert.deepEqual(b.etapes(), []);
      await s.ctx.close(); await b.ctx.close();
    }),
    t.test('première ouverture de l’app installée : comptée une seule fois', async () => {
      const s = await site();
      await s.ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
      await s.page.goto('https://folva.app/login.html'); await s.attendre(2);
      assert.deepEqual(s.etapes().sort(), ['app-ouverte', 'connexion']);
      await s.page.evaluate(() => sessionStorage.clear()); await s.page.reload(); await s.attendre(3);
      assert.equal(s.etapes().filter(e => e === 'app-ouverte').length, 1);
      await s.ctx.unrouteAll({ behavior: 'ignoreErrors' });
      await s.ctx.close();
    }),
    t.test('refus : plus rien, et le numéro est effacé', async () => {
      const s = await site();
      await s.page.goto('https://folva.app/'); await s.attendre(1);
      await s.page.goto('https://folva.app/legal.html');
      await s.page.getByRole('button', { name: 'Refuser la mesure d\'audience' }).click();
      assert.equal(await s.page.evaluate(() => sessionStorage.getItem('flowzvi:visite')), null);
      await s.page.goto('https://folva.app/'); await s.page.locator('.fz-btn').click(); await s.page.waitForURL('**/login.html'); await s.page.waitForTimeout(300);
      assert.deepEqual(s.etapes(), ['visite']);
      await s.ctx.close();
    }),
    t.test('funnel et offres : les étapes vues, dans l’ordre ; rien ne part en local', async () => {
      const ctx = await nav.newContext({ locale: 'fr-FR', viewport: { width: 1280, height: 860 } }), page = await ctx.newPage(), partis = [];
      page.on('request', r => r.url().includes('parcours_noter') && partis.push(r.url()));
      await page.goto(`${server.url}/dashboard.html?profil=nouveau&bac=parcours`);
      const file = () => page.evaluate(() => [...window.folvaEtapes ?? []]);
      await page.getByRole('button', { name: 'Commencer' }).click();
      await page.locator('[data-etape=role]').waitFor();
      assert.deepEqual(await file(), ['bienvenue', 'role']);
      await page.getByRole('button', { name: 'Passer', exact: true }).click();
      await page.waitForFunction(() => window.folvaEtapes.includes('tableau'));
      assert.deepEqual(await file(), ['bienvenue', 'role', 'tableau']);
      assert.deepEqual(partis, []);
      await ctx.close();
    }),
    t.test('Lock In : widgets, période, pannes, refus d’accès, téléphone', async () => {
      const ctx = await nav.newContext({ locale: 'fr-FR', viewport: { width: 1360, height: 900 } }), page = await ctx.newPage(), erreurs = [];
      const carte = nom => page.locator('.w', { has: page.getByRole('heading', { name: nom, exact: true }) });
      const photo = async nom => { if (process.env.PHOTOS) { await page.waitForTimeout(1300); await page.screenshot({ path: `${process.env.PHOTOS}/${nom}.png`, fullPage: true }); } };
      page.on('pageerror', e => erreurs.push(e.message));
      await page.goto(`${server.url}/lockin.html?profil=plein&bac=lockin`);
      await carte('Encaissé').waitFor();
      assert.equal(await page.locator('.w').count(), 12);
      assert.equal(await page.locator('.barres i').count(), 30);
      const regler = await carte('À régler').innerText();
      for (const x of ['1 litige', '1 versement raté', '3 paiements ratés', '2 abonnés']) assert.ok(regler.includes(x), x);
      assert.match(await carte('Paiements ratés').innerText(), /Pas assez d’argent[\s\S]*Carte expirée/);
      await page.getByRole('button', { name: 'Questions' }).click();
      assert.match(await carte('Où ils s’arrêtent').innerText(), /Plus grosse perte après « Tes buts » : 54 visites sur 172/);
      const appli = carte('Installation de l’app');
      assert.match(await appli.innerText(), /31 visites sur 212 partent sans répondre[\s\S]*58 apps ouvertes[\s\S]*34 installations/);
      await appli.getByRole('button', { name: 'À la fin' }).click();
      assert.match(await appli.innerText(), /6 visites sur 64/); assert.equal(await page.locator('#grand').isVisible(), false);
      // Rien ne dépasse d'une carte.
      const coupe = () => page.evaluate(() => [...document.querySelectorAll('.w')].filter(w => w.scrollHeight > w.clientHeight + 1 || w.scrollWidth > w.clientWidth + 1).map(w => w.querySelector('h2').textContent));
      await photo('lockin-pc');
      const [envoi] = await Promise.all([page.waitForRequest('**/functions/v1/lockin'), page.locator('#periode').getByRole('button', { name: '90 jours' }).click()]);
      assert.deepEqual(envoi.postDataJSON(), { jours: 90 });
      await page.waitForFunction(() => document.querySelectorAll('.barres i').length === 90);
      for (const width of [320, 390, 768, 1100, 1360]) {
        await page.setViewportSize({ width, height: 844 });
        assert.deepEqual(await coupe(), [], `texte coupé à ${width}`);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `déborde à ${width}`);
        if (width === 390) await photo('lockin-tel');
      }
      // La grande vue : au clic sur la carte, mais pas sur ses onglets.
      const grand = page.locator('#grand'), peint = () => page.evaluate(() => [...document.querySelectorAll('.flux canvas')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, r = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { n++; if (d[i] > 180 && d[i + 1] < 90) r++; } return [n, r]; }));
      await carte('Où ils s’arrêtent').getByRole('button', { name: 'Site' }).click();
      assert.equal(await grand.isVisible(), false);
      await carte('Où ils s’arrêtent').locator('table').click();
      await grand.waitFor();
      assert.equal(await grand.locator('li').count(), 17);
      assert.match(await grand.innerText(), /La plus grosse perte est après «\sPage vue\s»/);
      await page.waitForTimeout(1600);
      for (const [plein, rouge] of await peint()) { assert.ok(plein > 5000); assert.ok(rouge > 50, 'la pire perte est rouge'); }
      await photo('grand-pc');
      await grand.getByRole('button', { name: '7 jours', exact: true }).click();
      await page.waitForFunction(() => document.querySelectorAll('.barres i').length === 7);
      assert.equal(await page.locator('#periode [aria-pressed=true]').innerText(), '7 jours'); assert.ok(await grand.isVisible());
      for (const width of [320, 390, 768, 1024]) {
        await page.setViewportSize({ width, height: 844 }); await page.waitForTimeout(300);
        assert.ok(await grand.evaluate(d => d.scrollWidth <= d.clientWidth), `grande vue déborde à ${width}`);
        assert.deepEqual(await grand.evaluate(d => [...d.querySelectorAll('.nom')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)), [], `nom coupé à ${width}`);
        if (width === 390) await photo('grand-tel');
      }
      await page.keyboard.press('Escape');
      assert.equal(await grand.isVisible(), false);
      assert.equal(await page.evaluate(() => document.activeElement.id), 'ouvrir-parcours');
      const b = server.bac('plein', 'lockin');
      b.lockin = { etapes: {}, comptes: { total: 0, nouveaux: 0 }, ia: { demandes: 0, centimes: 0 }, paiements: { erreur: 'droit' }, abonnements: { erreur: 'cle' }, versements: { liste: [] }, solde: { erreur: 'panne' } };
      await page.reload(); await carte('À régler').waitFor();
      assert.doesNotMatch(await carte('À régler').innerText(), /Tout est en ordre/, 'illisible n’est pas « tout va bien »');
      assert.deepEqual(await coupe(), []);
      await photo('lockin-panne');
      // Mot de passe : demandé, faux, bon, gardé en changeant de période, oublié au rechargement, bloqué après cinq erreurs.
      Object.assign(b, { lockin: undefined, motDePasse: 'été au lac' });
      const mdp = page.getByLabel('Mot de passe de Lock In'), essayer = async v => { await mdp.fill(v); await page.getByRole('button', { name: 'Ouvrir' }).click(); };
      await page.reload(); await mdp.waitFor();
      assert.equal(await page.locator('.w:visible').count(), 0); assert.equal(await mdp.getAttribute('type'), 'password');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'mdp');
      await photo('lockin-mdp');
      await essayer('faux'); await page.getByText(/Encore 4 essais/).waitFor(); assert.equal(await mdp.inputValue(), '');
      await photo('lockin-mdp-faux');
      await essayer('été au lac'); await carte('Encaissé').waitFor();
      await page.locator('#periode').getByRole('button', { name: '7 jours', exact: true }).click();
      await page.waitForFunction(() => document.querySelectorAll('.barres i').length === 7);
      assert.doesNotMatch(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]) + location.href), /été au lac/);
      await page.reload(); await mdp.waitFor();
      b.essais = 4; await essayer('faux'); await page.getByText(/Trop d’erreurs. Réessaie dans 15 minutes/).waitFor();
      assert.equal(await page.locator('.w:visible').count(), 0);
      b.lockin = null;
      await page.reload(); await page.getByText('Cette page est réservée').waitFor();
      assert.equal(await page.locator('.w:visible').count(), 0);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    }),
  ]);
  await nav.close(); await server.close();
});
