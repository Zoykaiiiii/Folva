// Funnel en anglais et choix de la langue (site/dash/funnel-langue.js), sur le serveur de démo.
// NODE_PATH=~/pw/node_modules node --test tests/funnel-anglais.check.cjs   (SHOTS=dossier pour les captures)
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright');
const { start } = require('./brut.cjs');

const FRANCAIS = /[éèêàùçô]|\b(le|la|les|des|une|avec|pour|ton|tes|ta|tu|mon|mes|dans|sur|ou|par|et|cours|autre|mois|gratuit|heure|vol|passer|projet|musique)\b/i;
const ETUDIANT = [['A student'], ['Ace my exams', 'Focus', 'Get organized', 'Unwind'], 'examen', ['Pixel'], ['Lagoon'], ['Choose for me'], ['A friend']];
const ROLES = [['creatif', 'A creative', ['Find inspiration', 'Finish my projects']], ['entrepreneur', 'An entrepreneur', ['Prioritize', 'Keep my habits']], ['salarie', 'An employee', ['Work-life balance']], ['autre', 'Something else', ['Get organized']]];

test('Funnel en anglais', { concurrency: 3 }, async t => {
  const srv = await start();
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); await srv.close(); });
  const ouvrir = async (bac, { choix, query = '', ...options } = {}) => {
    const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1440, height: 900 }, ...options });
    if (choix) await context.addInitScript(l => { if (!sessionStorage.vu) { sessionStorage.vu = 1; localStorage.setItem('renzvi:language', l); } }, choix);
    const page = await context.newPage();
    page.erreurs = [];
    page.on('pageerror', e => page.erreurs.push(e.message));
    await page.goto(`${srv.url}/dashboard.html?profil=nouveau&langue=auto&bac=${bac}${query}`);
    await page.waitForSelector('.funnel h1');
    return page;
  };
  const clic = (page, name, exact = false) => page.locator('.funnel').getByRole('button', { name, exact }).first().click();
  const titre = page => page.locator('.funnel h1').first().textContent();
  const controle = async (page, ou) => {
    // L'entrée du tableau et l'arrivée de l'écran (0,35 s) sont finies.
    await page.waitForFunction(() => { const r = document.querySelector('.fn-langue').getBoundingClientRect(); return document.querySelector('.fn-ecran').getAnimations().length === 0 && !!document.elementFromPoint(r.left + 5, Math.min(r.top + 5, innerHeight - 5))?.closest('.funnel'); }, null, { timeout: 8000 });
    const { textes, large, dehors } = await page.evaluate(() => {
      const f = document.querySelector('.funnel'), l = f.querySelector('.fn-langue'), tout = [];
      const w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (!w.currentNode.parentElement.closest('.fn-langue')) tout.push(w.currentNode.data.trim());
      for (const e of [f, ...f.querySelectorAll('[aria-label],[placeholder]')]) if (!e.closest('.fn-langue')) tout.push(e.getAttribute('aria-label'), e.getAttribute('placeholder'));
      f.scrollTop = f.scrollHeight;
      const r = l.getBoundingClientRect(), dessus = document.elementFromPoint(r.left + r.width / 2 - 10, r.top + r.height / 2);
      const dehors = r.left < 0 || r.left > 60 || r.bottom > innerHeight + 1 || r.bottom < innerHeight - 60 || !l.contains(dessus)
        || [...f.querySelectorAll('.fn-ecran button')].some(b => { const q = b.getBoundingClientRect(); return q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; });
      f.scrollTop = 0;
      return { textes: tout.filter(Boolean), large: f.scrollWidth > f.clientWidth, dehors };
    });
    assert.deepEqual(textes.filter(x => FRANCAIS.test(x.replace('Léa', '').replace(/PAR ?→/, '').replace(/^Mon, /i, ''))), [], `${ou} : français restant`);
    assert.equal(large, false, `${ou} : déborde`);
    assert.equal(dehors, false, `${ou} : choix de langue en bas à gauche, rien dessus`);
  };
  const photo = async (page, nom) => { if (process.env.SHOTS) { await page.waitForTimeout(1300); await page.screenshot({ path: `${process.env.SHOTS}/fun-${nom}.png` }); } };

  // Rôle et source : l'écran suivant arrive tout seul.
  const toucher = async (page, name) => { const avant = await titre(page); await clic(page, name); await page.waitForFunction(t => document.querySelector('.funnel h1').textContent !== t, avant); };
  const cas = [];
  for (const [nom, viewport] of [['pc', { width: 1440, height: 900 }], ['petit', { width: 1024, height: 700 }], ['tel', { width: 375, height: 667 }]]) {
    cas.push(t.test(`étudiant, ${nom}`, async () => {
      const page = await ouvrir(`en${nom}`, { viewport });
      assert.equal(await titre(page), 'Welcometo Folva.');
      await controle(page, 'bienvenue');
      await photo(page, `${nom}-1`);
      await clic(page, 'Get started');
      for (const [i, etape] of ETUDIANT.entries()) {
        await page.waitForTimeout(450);
        if (etape === 'examen') {
          await page.getByLabel('Exam name').fill('Chemistry, part 2');
          const j = page.locator(`.fn-jour[data-date="${new Date(Date.now() + 9 * 864e5).toLocaleDateString('sv')}"]`);
          if (!await j.count()) await clic(page, 'Next month');
          await j.click();
          assert.equal(await page.locator('.fn-dans').textContent(), 'Chemistry, part 2, in 9 days');
        } else if (etape.length === 1 && [0, ETUDIANT.length - 1].includes(i)) { await controle(page, `étape ${i}`); await toucher(page, etape[0]); continue; }
        else for (const c of etape) await clic(page, c);
        await controle(page, `étape ${i}`);
        if (i === 1) await photo(page, `${nom}-2`);
        await clic(page, 'Continue', true);
      }
      await page.getByText('Here’s your board.').waitFor();
      await page.waitForTimeout(450);
      assert.equal(await page.locator('.fn-sous').textContent(), 'Chemistry, part 2 is in 9 days. Your countdown is already running.');
      await controle(page, 'fin');
      await photo(page, `${nom}-3`);
      // Changer de langue ici ne range pas le tableau une deuxième fois.
      await clic(page, 'Français');
      assert.equal(await titre(page), 'Voilà ton tableau.');
      await clic(page, 'English');
      await clic(page, 'Continue', true);
      await page.waitForTimeout(450);
      await controle(page, 'offres');
      await photo(page, `${nom}-4`);
      assert.deepEqual((await page.locator('.of-prix').evaluateAll(l => l.map(x => x.firstChild.textContent.trim()))), ['€0', '€6.39', '€11.99']);
      await clic(page, 'Monthly');
      await controle(page, 'offres au mois');
      await clic(page, 'Continue for free', true);
      assert.match(await page.locator('.of-noyade h1').textContent(), /^Welcome/);
      await page.waitForSelector('.funnel', { state: 'detached' });
      await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
      const b = srv.bac('nouveau', `en${nom}`), lu = k => b[k] ?? b.rows?.[k];
      assert.deepEqual(lu('ecran').profil, { role: 'etudiant', buts: ['exams', 'focus', 'orga', 'souffler'], detail: null, source: 'Un ami' }, 'les réponses gardées ne dépendent pas de la langue');
      assert.deepEqual(lu('compte').items.map(x => x.title), ['Chemistry, part 2']);
      assert.deepEqual(page.erreurs, []);
      await page.context().close();
    }));
  }

  cas.push(t.test('autres rôles', async () => {
    await Promise.all(ROLES.map(async ([id, role, buts]) => {
      const page = await ouvrir(`en${id}`);
      await clic(page, 'Get started');
      await toucher(page, role);
      for (const b of buts) await clic(page, b);
      await controle(page, `${id} buts`);
      await clic(page, 'Continue', true);
      await controle(page, `${id} suite`);
      await page.context().close();
    }));
  }));

  cas.push(t.test('vente ouverte et offre déjà payée', async () => {
    const jusquaOffres = async page => {
      await clic(page, 'Get started'); await toucher(page, 'Something else');
      await clic(page, 'Focus'); for (let i = 0; i < 3; i++) await clic(page, 'Continue', true); await clic(page, 'Choose for me'); await clic(page, 'Continue', true);
      await clic(page, 'Skip this question'); await clic(page, 'Continue', true);
    };
    const vente = await ouvrir('envente', { viewport: { width: 390, height: 844 }, query: '&whop-test' });
    await vente.route('**/paiement?*', r => r.fulfill({ contentType: 'text/html', body: 'Checkout' }));
    await jusquaOffres(vente);
    await vente.waitForTimeout(450);
    await controle(vente, 'vente ouverte');
    await clic(vente, 'Get Pro · €76.70 / year');
    await vente.waitForURL('**/paiement?offre=pro&rythme=an');
    srv.bac('nouveau', 'enabonne').abonnement = { plan: 'pro', statut: 'actif', fin: null };
    const abonne = await ouvrir('enabonne');
    await abonne.waitForFunction(() => planActuel === 'pro');
    await jusquaOffres(abonne);
    assert.equal(await titre(abonne), 'You have Pro.');
    await controle(abonne, 'abonné');
  }));

  cas.push(t.test('choix de la langue', async () => {
    const langue = page => page.locator('.fn-langue [aria-pressed=true]').textContent();
    assert.equal(await langue(await ouvrir('l1', { locale: 'fr-FR' })), 'English');
    assert.equal(await langue(await ouvrir('l2', { locale: 'de-DE' })), 'English');
    const page = await ouvrir('l3', { choix: 'fr' });
    assert.equal(await langue(page), 'Français');
    // L'exam en cours de frappe survit au changement de langue.
    await clic(page, 'Commencer'); await toucher(page, 'Étudiant');
    await clic(page, 'Réussir mes exams'); await clic(page, 'Continuer', true);
    await page.getByLabel('Nom de l’exam').fill('Droit');
    // La page se recharge en anglais et reprend à la même question, avec les vraies cartes traduites.
    await Promise.all([page.waitForNavigation(), clic(page, 'English')]);
    await page.waitForSelector('.funnel h1');
    await page.locator('.fv-tableau').getByText('Import your first class').first().waitFor(); // la carte Cours se dessine après sa lecture
    assert.equal(await page.getByLabel('Exam name').inputValue(), 'Droit');
    assert.equal(await titre(page), 'When’s your next exam?');
    assert.ok(await page.getByRole('button', { name: 'English' }).evaluate(b => b === document.activeElement));
    await page.reload();
    await page.waitForSelector('.funnel h1');
    assert.equal(await langue(page), 'English', 'le choix est gardé');
  }));
  await Promise.all(cas);
});
