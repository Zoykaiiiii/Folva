// Paywall et cadenas (site/dashboard.html, #paywall ; cartes des offres : site/dash/offres.js, les mêmes que le funnel) dans un vrai Chromium,
// sur le serveur de démo (Supabase simulé). Gratuit : badge du plan → les trois plans ; widgets payants avec cadenas dans
// le catalogue → « Débloquer avec Pro » ; Mes polices → les plans. Pro : plus de cadenas, « Ton offre ».
// Lancement : NODE_PATH=~/pw/node_modules node tests/paywall.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const { openMe, showMenu, custom } = require('./menu.cjs');

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [];
  const open = async (bac, plan, query = '') => {
    srv.bac('plein', bac).abonnement = plan ? { plan, statut: 'actif', fin: null } : null;
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}${query}`);
    await page.waitForSelector('#board .widget:not([hidden])');
    if (plan) await page.waitForFunction(() => document.getElementById('plan-nom').textContent !== 'Gratuit');
    return { page, context };
  };
  const catalog = async page => { await showMenu(page); await page.click('#open-add'); await page.waitForSelector('#add-dialog[open]'); };
  const cards = page => page.locator('#paywall .of-carte');

  // 1. Gratuit : le badge « Gratuit » ouvre les trois plans, prix TTC, une vague par carte, rien n'est débité.
  {
    const { page, context } = await open('gratuit');
    await openMe(page);
    await page.waitForSelector('#menu:popover-open');
    await page.click('#plan-plans');
    await page.waitForSelector('#paywall[open]');
    assert.equal(await page.locator('#menu').evaluate(n => n.matches(':popover-open')), false, 'la carte du compte se ferme');
    assert.deepEqual((await cards(page).locator('h2').allTextContents()).map(t => t.trim()), ['Gratuit', 'Pro Recommandé', 'Worker']);
    const prix = (await cards(page).locator('.of-prix').allTextContents()).map(t => t.replace(/\s/g, ' '));
    assert.deepEqual(prix, ['0 €pour toujours', '6,39 €/ mois', '11,99 €/ mois'], 'annuel par défaut');
    const facture = async () => (await cards(page).locator('.of-total').allTextContents()).map(t => t.replace(/\s/g, ' '));
    assert.deepEqual(await facture(), ['', '76,70 € TTC, une fois par an', '143,90 € TTC, une fois par an']);
    assert.deepEqual((await page.locator('#paywall .of-rythme button').allTextContents()).map(t => t.split(' ')[0]), ['Annuel', 'Mensuel'], 'l’annuel est en premier');
    await page.click('#paywall .of-rythme button:last-child');
    assert.deepEqual((await cards(page).locator('.of-prix').allTextContents()).map(t => t.replace(/\s/g, ' ')), ['0 €pour toujours', '7,99 €/ mois', '14,99 €/ mois']);
    assert.equal(await page.locator('#paywall .of-rythme [aria-pressed=true]').textContent(), 'Mensuel');
    await page.keyboard.press('Escape');
    await openMe(page);
    await page.click('#plan-plans');
    await page.waitForSelector('#paywall[open]');
    assert.match(await page.locator('#paywall .of-rythme [aria-pressed=true]').textContent(), /^Annuel/, 'rouvert : annuel à nouveau');
    assert.equal(await cards(page).locator('canvas:not(.of-zvi)').count(), 3, 'une vague par carte');
    assert.match(await page.textContent('#pw-note'), /Rien n’est débité/);
    assert.equal(await cards(page).getByRole('button', { name: 'Bientôt disponible' }).count(), 2, 'vente fermée : rien à acheter');
    await cards(page).getByRole('button', { name: 'Continuer en gratuit' }).click();
    await page.waitForSelector('#paywall:not([open])', { state: 'attached' });

    // 2. Catalogue : Quiz et les widgets Chill sont visibles, avec un cadenas ; l'aperçu propose « Débloquer avec Pro ».
    await catalog(page);
    for (const id of ['quiz', 'jardin', 'dictee']) assert.ok(await page.locator(`#catalog [data-widget=${id}] .cat-lock`).isVisible(), `${id} : cadenas`);
    assert.equal(await page.locator('#catalog [data-widget=minuteur] .cat-lock').count(), 0, 'minuteur : libre');
    await page.click('#catalog [data-widget=quiz]');
    assert.equal(await page.locator('#cat-view').getByRole('button', { name: /^Ajouter/ }).count(), 0, 'pas d’ajout en Gratuit');
    await page.locator('#cat-view').getByRole('button', { name: 'Débloquer avec Pro' }).click();
    await page.waitForSelector('#paywall[open]');
    assert.match(await page.textContent('#pw-why'), /^Quiz fait partie de Pro/);
    await page.keyboard.press('Escape');

    // 3. Mes polices : importer ouvre les plans, pas le sélecteur de fichier.
    await custom(page);
    await page.locator('#mp-import').scrollIntoViewIfNeeded();
    await page.click('#mp-import');
    await page.waitForSelector('#paywall[open]');
    assert.match(await page.textContent('#pw-why'), /^Tes propres polices fait partie de Pro/);
    await context.close();
  }

  // 4. Pro : aucun cadenas, Quiz s'ajoute, la carte Pro dit « Ton offre ».
  {
    const { page, context } = await open('pro', 'pro');
    await catalog(page);
    assert.equal(await page.locator('#catalog .cat-lock').count(), 0, 'aucun cadenas en Pro');
    await page.click('#catalog [data-widget=quiz]');
    await page.locator('#cat-view').getByRole('button', { name: 'Ajouter : Quiz' }).click();
    await page.waitForSelector('#board [data-widget=quiz]');
    await page.keyboard.press('Escape');
    await openMe(page);
    await page.click('#plan-plans');
    await page.waitForSelector('#paywall[open]');
    assert.equal(await cards(page).nth(1).locator('h2 i').textContent(), 'Ton offre');
    assert.equal(await cards(page).getByRole('button').count(), 0, 'abonné : rien à racheter');
    await context.close();
  }

  // 5. Zvi avec Pro : ouvert tant que la base annonce des messages d'essai, fermé ensuite.
  for (const [bac, essais] of [['zviessai', 10], ['zvifini', 0]]) {
    srv.bac('plein', bac).iaSolde = { plan: 'pro', solde: 200, essai_cartes: false, essais_zvi: essais };
    const { page, context } = await open(bac, 'pro');
    assert.equal(await page.evaluate(() => typeof window.renzviZvi), essais ? 'function' : 'undefined', `Zvi, ${essais} messages d’essai`);
    assert.equal(await page.locator('#chat-ia-js').count(), essais ? 1 : 0);
    await context.close();
  }

  // Paiement ouvert. Le retour peut être saisi par n'importe qui. Les droits suivent uniquement la lecture Supabase.
  {
    const { page, context } = await open('whop', null, '&whop-test=1&whop=retour');
    await page.waitForFunction(() => document.querySelector('.retrait-notice').textContent.includes('confirmation'));
    assert.equal(await page.locator('#plan-nom').textContent(), 'Gratuit');
    await openMe(page);
    await page.locator('#plan-plans').click();
    assert.match(await page.textContent('#pw-note'), /Conditions de vente/);
    assert.ok(await page.locator('#paywall .of-rythme').isVisible(), 'annuel ou mensuel au choix');
    assert.match(await cards(page).nth(1).locator('.of-prix').textContent(), /^6,39/);
    assert.equal(await page.locator('#pw-note a').getAttribute('href'), 'legal.html#cgv');
    await page.route('**/paiement?*', route => route.fulfill({ contentType: 'text/html', body: 'Page de paiement' }));
    assert.equal(await page.getByRole('button', { name: 'Prendre Pro' }).count(), 1);
    await page.click('#paywall .of-rythme button:last-child');
    await page.getByRole('button', { name: 'Prendre Worker' }).click();
    await page.waitForURL('**/paiement?offre=worker&rythme=mois');
    await context.close();
  }

  // Téléphone : une carte ouverte, le bouton collé en bas, rien ne déborde. Un cadenas Worker ouvre la carte Worker.
  {
    const { page, context } = await open('whoptel', null, '&whop-test=1');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.renzviVerrouWorker('Google Drive'));
    await page.waitForSelector('#paywall[open]');
    assert.match(await page.textContent('#pw-why'), /^Google Drive fait partie de Worker/);
    assert.equal(await page.locator('#paywall .of-carte[aria-pressed=true]').getAttribute('data-offre'), 'worker');
    const prendre = page.locator('#paywall .of-bas .fn-btn').first();
    assert.match(await prendre.textContent(), /^Prendre Worker/);
    assert.ok(await prendre.evaluate(b => b.getBoundingClientRect().bottom <= innerHeight), 'bouton visible sans défiler');
    assert.ok(await page.locator('#paywall').evaluate(d => d.scrollWidth <= d.clientWidth), 'rien ne déborde');
    await context.close();
  }

  assert.deepEqual(errors, [], 'aucune erreur JavaScript');
  await browser.close();
  srv.close();
  console.log('paywall : tous les parcours passent');
})().catch(e => { console.error(e); process.exit(1); });
