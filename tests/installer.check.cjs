// Proposer l'app sur téléphone (site/dash/installer.js) : landing, fin du funnel, étapes comptées, jamais dans l'app installée. Appareils SIMULÉS.
// Lancement (landing construite et servie sur :3210) : NODE_PATH=~/pw/node_modules node --test tests/installer.check.cjs   (PHOTOS=dossier pour les captures)
const assert = require('node:assert/strict'), { test } = require('node:test'), { chromium } = require('playwright'), { start } = require('./demo.cjs');
const LP = process.env.URL_LP || 'http://localhost:3210';
const IOS = v => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${v} Mobile/15E148 Safari/604.1`;
const UA = {
  ios26: IOS('Version/26.1'), ios17: IOS('Version/17.5'), chrome: IOS('CriOS/140.0'), firefox: IOS('FxiOS/140.0'),
  tiktok: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 musical_ly_32.0 BytedanceWebview',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
};
const inviter = reponse => addEventListener('load', () => setTimeout(() => {
  const e = new Event('beforeinstallprompt', { cancelable: true });
  e.prompt = () => { window.demandes = (window.demandes ?? 0) + 1; if (reponse === 'accepted') setTimeout(() => dispatchEvent(new Event('appinstalled')), 50); return Promise.resolve(); };
  e.userChoice = Promise.resolve({ outcome: reponse });
  dispatchEvent(e); window.invitee = true;
}, 50));

test('installer Folva', { concurrency: 3 }, async t => {
  const srv = await start(), nav = await chromium.launch();
  t.after(async () => { await nav.close(); await srv.close(); });
  const ouvrir = async (ua, url, { app, android, local, taille = { width: 390, height: 844 } } = {}) => {
    const ctx = await nav.newContext({ locale: 'fr-FR', viewport: taille, hasTouch: true, isMobile: taille.width < 800, ...(ua && { userAgent: ua }) });
    // Les étapes survivent au changement de page, pour les relire.
    const page = await ctx.newPage(), etapes = [], erreurs = [];
    await page.exposeFunction('etapeVue', e => etapes.push(e));
    await ctx.addInitScript(() => { window.folvaEtapes = { push: e => window.etapeVue(e) }; });
    if (app) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    if (android) await ctx.addInitScript(inviter, android);
    if (local) await ctx.addInitScript(l => Object.assign(localStorage, l), local);
    page.on('pageerror', e => erreurs.push(e.message));
    await page.goto(url, { timeout: 60000 });
    if (android) await page.waitForFunction(() => window.invitee);
    return { ctx, page, etapes, erreurs, b: n => page.getByRole('button', { name: n, exact: true }), photo: async n => { if (process.env.PHOTOS) { await page.waitForTimeout(900); await page.screenshot({ path: `${process.env.PHOTOS}/${n}.png` }); } } };
  };
  const creer = s => s.page.locator('.fz-act a[data-invite]').first().click();
  const login = s => s.page.waitForURL('**/login.html');

  await Promise.all([
    t.test('iPhone : pop-up, gestes, lien de l’app, puis plus jamais', async () => {
      const s = await ouvrir(UA.ios26, `${LP}/fr`);
      await s.page.evaluate(() => { localStorage.setItem('renzvi:ref', 'ABCD1234'); });
      await creer(s);
      await s.page.getByRole('dialog', { name: 'Folva est mieux en app' }).waitFor();
      assert.ok(await s.page.locator('.ia img').evaluate(async i => { await i.decode(); return i.naturalWidth > 0; }));
      await s.photo('popup-fr');
      await s.b('Installer Folva').click();
      const guide = s.page.getByRole('dialog', { name: 'Installe Folva' });
      assert.match(await guide.innerText(), /trois points[\s\S]*Partager[\s\S]*Ajouter/);
      await s.photo('gestes-fr');
      const lien = await s.page.locator('link[rel=manifest]').getAttribute('href');
      const m = await (await s.page.request.get(LP + lien)).json();
      assert.equal(m.start_url, './dashboard.html?langue=fr&ref=ABCD1234'); assert.equal(m.id, './dashboard.html'); assert.equal(m.display, 'standalone');
      await s.b('Fermer').click();
      await creer(s); await login(s);
      assert.deepEqual(s.etapes.filter(e => /app/.test(e)), ['app-vue', 'app-oui']); assert.deepEqual(s.erreurs, []);
    }),
    t.test('« Continuer ici » mène à la connexion, en anglais', async () => {
      const s = await ouvrir(UA.ios17, `${LP}/en`);
      await creer(s); await s.photo('popup-en'); await s.b('Continue here').click(); await login(s);
      assert.deepEqual(s.etapes.filter(e => /app/.test(e)), ['app-vue', 'app-non']);
    }),
    t.test('gestes selon le navigateur ; abandon compté', async () => {
      for (const [ua, texte] of [[UA.ios17, /Partager, en bas/], [UA.chrome, /à côté de l’adresse/]]) {
        const s = await ouvrir(ua, `${LP}/fr`);
        await creer(s); await s.b('Installer Folva').click();
        assert.match(await s.page.locator('.ia').innerText(), texte);
        await s.b('Continuer ici').click(); await login(s);
        assert.deepEqual(s.etapes.filter(e => /app/.test(e)), ['app-vue', 'app-oui', 'app-arret']);
      }
    }),
    t.test('Android : la vraie fenêtre, acceptée ou refusée', async () => {
      const s = await ouvrir(UA.android, `${LP}/fr`, { android: 'accepted' });
      await creer(s); await s.b('Installer Folva').click();
      await s.page.getByRole('heading', { name: 'Folva est installée' }).waitFor(); await s.photo('android-ok');
      assert.equal(await s.page.evaluate(() => window.demandes), 1);
      assert.deepEqual(s.etapes.filter(e => /app/.test(e)), ['app-vue', 'app-oui', 'app-installee']);
      const r = await ouvrir(UA.android, `${LP}/fr`, { android: 'dismissed' });
      await creer(r); await r.b('Installer Folva').click(); await login(r);
      assert.deepEqual(r.etapes.filter(e => /app/.test(e)), ['app-vue', 'app-oui', 'app-arret']);
    }),
    t.test('pas de pop-up : app installée, TikTok, Firefox iPhone, Android sans installation, ordinateur, « Connexion »', async () => {
      for (const [ua, o] of [[UA.ios26, { app: true }], [UA.tiktok], [UA.firefox], [UA.android], [null, { taille: { width: 1280, height: 800 } }]]) {
        const s = await ouvrir(ua, `${LP}/fr`, o);
        await creer(s); await login(s);
        assert.deepEqual(s.etapes.filter(e => /app-vue/.test(e)), [], ua);
        await s.ctx.close();
      }
    }),
    t.test('petits téléphones : tout se lit et se touche sans déborder', async () => {
      const visible = async (s, n) => { const r = await s.b(n).boundingBox(), v = s.page.viewportSize(); assert.ok(r && r.y >= 0 && r.y + r.height <= v.height && r.x >= 0 && r.x + r.width <= v.width, `${n} à ${v.width}×${v.height} : ${JSON.stringify(r)}`); };
      for (const [width, height] of [[320, 568], [375, 667]]) {
        const s = await ouvrir(UA.ios17, `${LP}/fr`, { taille: { width, height } });
        await creer(s); await s.page.locator('.ia').waitFor(); await s.page.waitForTimeout(400); await s.photo(`popup-${width}`);
        await visible(s, 'Installer Folva'); await visible(s, 'Continuer ici');
        await s.b('Installer Folva').click(); await s.page.waitForTimeout(400); await visible(s, 'Fermer'); await visible(s, 'Continuer ici');
        const f = await ouvrir(UA.ios17, `${srv.url}/dashboard.html?profil=nouveau&bac=p${width}`, { taille: { width, height }, local: { 'renzvi:tableau': 'etudiant:glass', 'renzvi:language': 'en' } });
        await f.b('Continue').click(); await f.page.getByRole('button', { name: 'Continue for free' }).last().click();
        await f.b('Install Folva').waitFor(); await f.photo(`fin-${width}`);
        await visible(f, 'Install Folva'); await visible(f, 'Continue here');
      }
    }),
    t.test('page étudiante : le tableau choisi part avec l’app', async () => {
      const s = await ouvrir(UA.ios26, `${LP}/fr/tableau-de-bord-etudiant`);
      await creer(s); await s.b('Installer Folva').click();
      assert.match(await s.page.locator('link[rel=manifest]').getAttribute('href'), /tableau=etudiant%3A\w+/);
      const faux = await (await s.page.request.get(`${LP}/installer.webmanifest?langue=xx&ref=%3Cscript%3E&autre=1`)).json();
      assert.equal(faux.start_url, './dashboard.html');
    }),
    t.test('dans l’app : langue, parrain et tableau reçus une seule fois ; ignorés dans le navigateur', async () => {
      const url = `${srv.url}/dashboard.html?profil=nouveau&bac=recu&langue=fr&ref=ABCD1234`, lire = p => p.evaluate(() => [localStorage.getItem('renzvi:language'), localStorage.getItem('flowzvi:app-recu')]);
      const s = await ouvrir(UA.ios26, url, { app: true });
      assert.deepEqual(await lire(s.page), ['fr', '1']);
      await s.page.evaluate(() => localStorage.setItem('renzvi:language', 'en')); await s.page.goto(url);
      assert.deepEqual(await lire(s.page), ['en', '1'], 'un choix fait plus tard reste');
      const n = await ouvrir(UA.ios26, url);
      assert.equal((await lire(n.page))[1], null);
    }),
    t.test('fin du funnel : après les offres, sauf dans l’app et sur ordinateur', async () => {
      const finir = async (bac, ua, o) => {
        const s = await ouvrir(ua, `${srv.url}/dashboard.html?profil=nouveau&bac=${bac}`, { ...o, local: { 'renzvi:tableau': 'etudiant:glass', 'renzvi:language': 'fr' } });
        await s.page.locator('[data-etape=fin]').waitFor(); await s.b('Continuer').click();
        await s.page.locator('.of-carte').first().waitFor(); await s.page.getByRole('button', { name: 'Continuer en gratuit' }).last().click();
        return s;
      };
      const ouvert = s => s.page.locator('.funnel').waitFor({ state: 'detached', timeout: 15000 });
      await Promise.all([
        (async () => {
          const s = await finir('i1', UA.ios26); await s.page.getByRole('heading', { name: 'Folva est mieux en app' }).waitFor(); await s.photo('fin-ios');
          assert.equal(await s.page.locator('.fn-fondue canvas').count(), 1); assert.equal(await s.page.locator('.fn-pix').evaluate(e => getComputedStyle(e).opacity), '0');
          await s.b('Installer Folva').click(); assert.match(await s.page.locator('.ia').innerText(), /reconnecte-toi/); await s.photo('fin-gestes');
          await s.b('Fermer').click(); await s.b('Continuer ici').click(); await ouvert(s);
          assert.deepEqual(s.etapes.filter(e => /app/.test(e)), ['fin-app-vue', 'fin-app-oui', 'fin-app-non']); assert.deepEqual(s.erreurs, []);
        })(),
        (async () => { const s = await finir('i2', UA.tiktok); await s.page.getByRole('heading', { name: 'Ouvre Folva dans ton navigateur' }).waitFor(); await s.photo('fin-tiktok'); await s.b('Continuer ici').click(); await ouvert(s); })(),
        (async () => { const s = await finir('i3', UA.android, { android: 'accepted' }); await s.b('Installer Folva').click(); await s.page.getByRole('heading', { name: 'Folva est installée' }).waitFor(); await s.photo('fin-android'); await s.b('Continuer ici').click(); await ouvert(s); assert.deepEqual(s.etapes.filter(e => /app/.test(e)), ['fin-app-vue', 'fin-app-oui', 'app-installee']); })(),
        ...[['i4', UA.ios26, { app: true }], ['i5', null, { taille: { width: 1280, height: 800 } }]].map(async a => { const s = await finir(...a); await ouvert(s); assert.deepEqual(s.etapes.filter(e => /app/.test(e)), [], a[0]); }),
      ]);
    }),
  ]);
});
