// Dire une dépense (site/quotidien/voix.js), Reste à vivre et Mes dépenses, dans un vrai Chromium sur le serveur de démo.
// Un navigateur de test n'entend rien : la reconnaissance vocale est remplacée par une fausse (voir dictee.check.cjs).
// Lancement : NODE_PATH=~/pw/node_modules node tests/voix-depenses.check.cjs   (SHOTS=dossier pour garder les captures)
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const SHOTS = process.env.SHOTS;
if (SHOTS) require('node:fs').mkdirSync(SHOTS, { recursive: true });
const FAUX = () => {
  window.__starts = 0;
  window.SpeechRecognition = undefined;
  window.webkitSpeechRecognition = class { constructor() { window.__sr = this; } start() { window.__starts++; this.on = true; } stop() { this.on = false; } abort() { this.on = false; } };
  window.__dire = t => window.__sr.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: false })] });
};
const SANS = () => { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; };
const net = t => t.replace(/\s/g, ' ');

(async () => {
  const srv = await start(), browser = await chromium.launch(), erreurs = [];
  // Le 26 décembre 2026 à midi : dix jours de marge avant et après, et « 6 jours restants » sans surprise.
  const ouvrir = async (bac, { init = FAUX, width = 1440, height = 900, budget = 80000, langue = '' } = {}) => {
    const b = srv.bac('plein', bac);
    b.rows.ecran = { ...b.rows.ecran, widgets: ['reste', 'depenses'], where: { reste: 'study', depenses: 'study' }, look: { modele: 'glass', theme: 'dark' } };
    b.rows.depenses = { budgets: { Courses: 20000 }, ...(budget ? { budget } : {}) };
    b.depenses = [{ id: 'aaaaaaaa-0000-4000-8000-000000000001', montant_centimes: 54000, devise: 'EUR', jour: '2026-12-10', categorie: 'Courses', libelle: 'Avant', created_at: '2026-12-10T10:00:00Z' }];
    const ctx = await browser.newContext({ viewport: { width, height }, locale: langue ? 'en-US' : 'fr-FR', timezoneId: 'Europe/Paris', hasTouch: width < 600, reducedMotion: 'reduce' }), page = await ctx.newPage();
    await page.addInitScript(init);
    await page.clock.install({ time: new Date('2026-12-26T12:00:00+01:00') });
    page.on('pageerror', e => erreurs.push(`${bac}: ${e.message}`));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}&labo=1${langue ? '&langue=auto' : ''}`);
    await page.waitForFunction(() => document.querySelector('[data-widget=reste] > .t-face')?.childElementCount > 1 || document.querySelector('[data-widget=reste] .c-carte'));
    return { b, page, ctx, dlg: page.locator('dialog.qv'), photo: async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}.png` }); } };
  };
  const bouton = (o, nom) => o.dlg.getByRole('button', { name: nom, exact: true });
  const parler = o => o.page.evaluate(() => document.querySelector('[data-widget=reste] .body').dire());
  const dire = async (o, ...phrases) => { for (const p of phrases) await o.page.evaluate(t => window.__dire(t), p); };
  // Rien ne dépasse de l'écran et rien ne se chevauche.
  const propre = async (o, nom) => {
    const d = await o.page.evaluate(() => {
      const l = [...document.querySelectorAll('dialog.qv button, dialog.qv h1, dialog.qv p, dialog.qv input, dialog.qv textarea')].filter(n => n.getClientRects().length && (n.textContent || n.value || n.matches('button,textarea'))).map(n => ({ n, r: n.getBoundingClientRect() })), out = [];
      for (const { n, r } of l) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(`${n.className || n.textContent} dépasse`);
      l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (a.n.contains(b.n) || b.n.contains(a.n)) return; if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) out.push(`${a.n.className || a.n.textContent} sur ${b.n.className || b.n.textContent}`); }));
      return out;
    });
    assert.deepEqual(d, [], nom);
    await o.photo(nom);
  };
  const face = async (o, id) => net(await o.page.locator(`[data-widget=${id}] > .t-face`).innerText());

  const essais = {
    async voix() {
      const o = await ouvrir('voix');
      assert.match(await face(o, 'reste'), /260 €/);
      assert.equal(await o.page.evaluate(() => window.__starts), 0, 'aucun micro avant un appui');
      await o.page.locator('[data-widget=reste] > .t-face').getByRole('button', { name: 'Dire une dépense' }).click();
      await o.dlg.getByText('Dis ta dépense').waitFor();
      assert.equal(await o.page.evaluate(() => window.__starts), 1);
      await propre(o, 'ecoute');
      await dire(o, 'Starbucks', 'Starbucks café', 'Starbucks café 8 euros');
      await propre(o, 'mots');
      await o.page.clock.runFor(2100);
      await o.dlg.getByText(/Il te reste/).waitFor();
      const t = net(await o.dlg.innerText());
      assert.match(t, /Starbucks\s+Cafés, aujourd’hui\s+8 €/); assert.match(t, /Il te reste 252 €/); assert.match(t, /42 € par jour jusqu’au 31 décembre/);
      await propre(o, 'carte');
      const x = o.b.depenses.at(-1);
      assert.deepEqual([x.montant_centimes, x.categorie, x.libelle, x.jour, x.devise], [800, 'Cafés', 'Starbucks', '2026-12-26', 'EUR']);
      // Corriger remplace, sans doublon.
      await bouton(o, 'Corriger').click();
      await o.dlg.getByLabel('Écris ta dépense').fill('Starbucks café 9,50');
      await propre(o, 'corriger');
      await o.page.keyboard.press('Enter');
      await o.dlg.getByText(/250,50\s€/).waitFor();
      assert.deepEqual(o.b.depenses.map(d => d.montant_centimes), [54000, 950]);
      // Encore une : plusieurs d'un coup.
      await bouton(o, 'Encore une').click();
      await dire(o, 'Uber 14 courses 32 et netflix 13,49');
      await bouton(o, 'C’est tout').click();
      await o.dlg.getByText(/191,01\s€/).waitFor();
      await propre(o, 'trois');
      assert.deepEqual(o.b.depenses.slice(2).map(d => [d.libelle, d.categorie, d.montant_centimes]), [['Uber', 'Transport', 1400], ['Courses', 'Courses', 3200], ['Netflix', 'Abonnements', 1349]]);
      // Annuler enlève les trois, et rien d'autre.
      await bouton(o, 'Annuler').click();
      await o.dlg.waitFor({ state: 'detached' });
      assert.deepEqual(o.b.depenses.map(d => d.montant_centimes), [54000, 950]);
      await o.page.waitForFunction(() => /25[01]/.test(document.querySelector('[data-widget=reste] > .t-face').innerText) && /55[0]/.test(document.querySelector('[data-widget=depenses] > .t-face').innerText));
      await o.ctx.close();
    },
    async budget() {
      const o = await ouvrir('budget', { budget: 0 });
      await o.page.locator('[data-widget=reste] > .t-face').getByRole('button', { name: 'Mon budget' }).click();
      const champ = o.dlg.getByLabel('Budget du mois en euros');
      await champ.fill('abc'); await bouton(o, 'Garder ce budget').click();
      await o.dlg.getByText(/Écris un montant/).waitFor();
      await champ.fill('750'); await bouton(o, 'Ajouter 50 euros').click();
      assert.equal(await champ.inputValue(), '800');
      await propre(o, 'budget');
      await bouton(o, 'Garder ce budget').click();
      await o.dlg.waitFor({ state: 'detached' });
      await o.page.waitForFunction(() => /260/.test(document.querySelector('[data-widget=reste] > .t-face').innerText));
      await o.page.clock.runFor(3000); await o.page.waitForTimeout(500);
      assert.deepEqual(o.b.rows.depenses, { budgets: { Courses: 20000 }, budget: 80000 }, 'les budgets par catégorie sont gardés');
      // La vue agrandie : le mois, les dernières dépenses, changer le budget.
      await o.page.locator('[data-widget=reste] > .t-face').click({ position: { x: 12, y: 12 } });
      await o.page.waitForSelector('[data-widget=reste].zoomed .q-descente svg');
      await o.page.clock.runFor(1000);
      assert.match(net(await o.page.locator('[data-widget=reste].zoomed .body').innerText()), /260,00 €[\s\S]*540,00 € dépensés sur 800,00 €[\s\S]*Avant/);
      await o.photo('agrandi');
      await o.ctx.close();
    },
    async pannes() {
      const o = await ouvrir('pannes');
      // Micro refusé, puis rien entendu, puis page cachée : le micro est coupé et on peut écrire.
      await parler(o); await o.dlg.getByText('Dis ta dépense').waitFor();
      await o.page.evaluate(() => window.__sr.onerror({ error: 'not-allowed' }));
      await o.dlg.getByText(/Le micro est refusé/).waitFor();
      await bouton(o, 'Parler').click(); await o.page.clock.runFor(9500);
      await o.dlg.getByText(/Je n’ai rien entendu/).waitFor();
      assert.equal(await o.page.evaluate(() => window.__sr.on), false);
      // Sans montant : la phrase reste, à compléter.
      await bouton(o, 'Parler').click(); await dire(o, 'bonjour'); await bouton(o, 'C’est tout').click();
      await o.dlg.getByText(/pas trouvé de montant/).waitFor();
      assert.equal(await o.dlg.locator('textarea').inputValue(), 'bonjour');
      // Panne d'enregistrement : réessayer crée une seule dépense.
      o.b.panneDepenses = true;
      await o.dlg.locator('textarea').fill('uber 14'); await bouton(o, 'Ajouter').click();
      await o.dlg.getByText('Pas enregistrée').waitFor(); await propre(o, 'panne');
      o.b.panneDepenses = false;
      await bouton(o, 'Réessayer').click(); await o.dlg.getByText(/Il te reste 246\s€/).waitFor();
      assert.equal(o.b.depenses.length, 2);
      // Échap ferme, et coupe le micro.
      await bouton(o, 'Encore une').click(); await o.page.keyboard.press('Escape');
      await o.dlg.waitFor({ state: 'detached' });
      assert.equal(await o.page.evaluate(() => window.__sr.on), false);
      // Dépassement, puis une autre devise.
      await parler(o); await dire(o, 'loyer 600 euros'); await bouton(o, 'C’est tout').click();
      await o.dlg.getByText(/Budget dépassé de 354\s€/).waitFor();
      await bouton(o, 'Encore une').click(); await dire(o, 'taxi 20 dollars'); await bouton(o, 'C’est tout').click();
      await o.dlg.getByText(/ne compte pas dans ton budget/).waitFor();
      await o.ctx.close();
    },
    async telephone() {
      const o = await ouvrir('tel', { width: 375, height: 667 });
      await parler(o); await o.dlg.getByText('Dis ta dépense').waitFor(); await propre(o, 'tel-ecoute');
      await dire(o, 'Starbucks café 8 euros'); await propre(o, 'tel-mots');
      await o.page.clock.runFor(2100); // le silence valide seul, même si la capture a déjà pris ce temps
      await o.dlg.getByText(/Il te reste/).waitFor(); await propre(o, 'tel-carte');
      await bouton(o, 'Corriger').click(); await propre(o, 'tel-ecrire');
      await o.dlg.getByRole('button', { name: 'Fermer' }).click();
      await o.page.evaluate(() => document.querySelector('[data-widget=reste] .body').budget()); await propre(o, 'tel-budget');
      await o.ctx.close();
      // Paysage : peu de hauteur.
      const p = await ouvrir('paysage', { width: 740, height: 360 });
      await parler(p); await dire(p, 'Starbucks café 8 euros'); await bouton(p, 'C’est tout').click(); await p.dlg.getByText(/Il te reste/).waitFor(); await p.photo('paysage');
      await p.ctx.close();
    },
    async sansVoix() {
      const o = await ouvrir('sans', { init: SANS });
      await parler(o); await o.dlg.getByText(/pas disponible dans ce navigateur/).waitFor();
      assert.equal(await bouton(o, 'Parler').count(), 0);
      await o.dlg.locator('textarea').fill('uber 14'); await o.page.keyboard.press('Enter');
      await o.dlg.getByText(/Il te reste 246\s€/).waitFor();
      await o.ctx.close();
    },
    async anglais() {
      const o = await ouvrir('anglais', { langue: 'en' });
      await parler(o); await o.dlg.getByText('Say your expense').waitFor(); await propre(o, 'en-ecoute');
      assert.equal(await o.page.evaluate(() => window.__sr.lang), 'en-US');
      await dire(o, 'Starbucks coffee eight euros'); await bouton(o, 'That’s all').click();
      await o.dlg.getByText(/€252 left/).waitFor();
      assert.match(net(await o.dlg.innerText()), /Coffee, today[\s\S]*€8[\s\S]*€42 per day until December 31[\s\S]*Another one\s*Cancel\s*Fix/);
      await propre(o, 'en-carte');
      await o.ctx.close();
    },
  };
  try {
    await Promise.all(Object.entries(essais).map(async ([nom, f]) => { await f(); console.log(`${nom} : OK`); }));
    assert.deepEqual(erreurs, []);
    console.log('voix-depenses.check : tout passe');
  } finally { await browser.close(); await srv.close(); }
  process.exit(0);
})().catch(e => { console.error(e.stack); process.exit(1); });
