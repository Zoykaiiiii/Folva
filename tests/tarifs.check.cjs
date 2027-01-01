// /tarifs : les cartes du funnel (vague de pixels en couleur, Zvi, carte qui se lève), « Annuel −20 % » et la comparaison qui suit le bouton.
// Il faut la landing lancée : npm --prefix prototype run dev -- -p 3210 (ou LANDING=adresse).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const SITE = process.env.LANDING || 'http://localhost:3210', PHOTOS = process.env.PHOTOS;
const propre = s => s.replace(/\s+/g, ' ').trim();

// Les offres du tableau, lues dans dashboard.html : si l'une change, la page tarifs doit suivre.
const dash = fs.readFileSync(path.join(__dirname, '../site/dashboard.html'), 'utf8');
const PLANS = new Function(`const CAHIER_LIMITS = { gratuit: 1, pro: 5 }, CAHIER = { pdfPages: { gratuit: 10, pro: 60 } };
${dash.match(/const OBJECTIFS_MAX = \d+;/)[0]}
const ${dash.match(/MAX_SCREEN_PAGES = \d+/)[0]};
${dash.match(/const PAGES_OFFRE = .*/)[0]}
${dash.match(/const PLANS = \{[\s\S]*?\n\};/)[0]}
return PLANS;`)();

// Chaque vague est peinte, et bouge.
const vagues = () => [...document.querySelectorAll('.offre-mer canvas')].map(c => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0, somme = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { n++; somme += d[i] * 7 + d[i + 1] * 3 + d[i + 2] + i % 97; }
  return [n / (c.width * c.height), somme];
});

(async () => {
  const nav = await chromium.launch();
  await Promise.all([['pc', 1280, 'fr-FR'], ['tel', 375, 'fr-FR'], ['en', 1280, 'en-US']].map(async ([nom, width, locale]) => {
    const fr = locale === 'fr-FR';
    const page = await nav.newPage({ viewport: { width, height: 900 }, locale });
    if (fr) await page.context().addCookies([{ name: 'folva-langue', value: 'fr', url: SITE }]); // anglais par défaut, français choisi
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    const prix = async s => (await page.$$eval(s, e => e.map(x => x.firstChild.textContent))).map(propre);
    await page.goto(`${SITE}/tarifs`);
    await page.locator('.offres-cartes').scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200);
    const annuel = page.locator('.offres-rythme button').first(), mensuel = page.locator('.offres-rythme button').last();
    assert.match(propre(await annuel.innerText()), /−20 ?%$/);
    assert.equal(await annuel.getAttribute('aria-pressed'), 'true');
    const an = await prix('.offre-prix');
    assert.deepEqual(an, fr ? ['0 €', '6,39 €', '11,99 €'] : ['€0', '€6.39', '€11.99']);
    assert.deepEqual(await prix('.cmp thead th:not(:first-child) > span'), an);
    // Une offre payante ne se dit jamais gratuite : « Bientôt » tant que la vente est fermée, « Prendre » ensuite, comme dans le tableau.
    const boutons = await page.$$eval('.offre .fz-btn', e => e.filter(b => b.checkVisibility()).map(b => [b.textContent, b.disabled === true]));
    assert.deepEqual(boutons, /const WHOP_ON = true;/.test(dash)
      ? (fr ? [['Créer mon espace', false], ['Prendre Pro', false], ['Prendre Worker', false]] : [['Create my space', false], ['Get Pro', false], ['Get Worker', false]])
      : (fr ? [['Créer mon espace', false], ['Bientôt disponible', true], ['Bientôt disponible', true]] : [['Create my space', false], ['Coming soon', true], ['Coming soon', true]]));
    // Les limites écrites sur les cartes sont celles du tableau.
    if (fr) {
      const cartes = await page.$$eval('.offre', e => e.map(c => c.textContent)), dit = (i, texte) => assert.ok(cartes[i].includes(texte), `${i} : ${texte}`);
      const [g, p, w] = Object.values(PLANS).map(x => x.inclus.join(' | '));
      for (const [i, plan, dansTableau, surCarte] of [
        [0, g, '1 chapitre de cours, 10 pages', '1 chapitre de cours, 10 pages'], [0, g, '1 page de widgets', '1 page de widgets'], [0, g, '3 cartes', '3 cartes écrites par l’IA'], [0, g, '9 widgets de base', '9 widgets de base'], [0, g, '1 mode', '1 mode'],
        [1, p, 'Jusqu’à 5 chapitres de cours, 60 pages', '5 chapitres'], [1, p, '43 widgets', '43 widgets'], [1, p, '4 pages de widgets', '4 pages par mode'], [1, p, '6 modes', '6 modes'],
        [2, w, 'Cours illimités', 'Autant de cours que tu veux'], [2, w, '4 fois plus que Pro', '4 fois plus d’IA que Pro'], [2, w, '300 pages', 'Chapitres jusqu’à 300 pages'],
      ]) { assert.ok(plan.includes(dansTableau), dansTableau); dit(i, surCarte); }
    }
    for (let k = 0; k < 3; k++) {
      await page.locator('.offre-mer').nth(k).scrollIntoViewIfNeeded();
      await page.waitForTimeout(nom === 'tel' ? 1700 : 300);
      const avant = (await page.evaluate(vagues))[k];
      await page.waitForTimeout(500);
      const apres = (await page.evaluate(vagues))[k];
      assert.ok(avant[0] > .15 && avant[0] < .95, `vague ${k} : ${avant[0]}`);
      assert.notEqual(avant[1], apres[1], `la vague ${k} bouge`);
    }
    assert.equal(await page.locator('.offre').nth(2).locator('.offre-mer > span').count(), 1, 'Zvi surfe sur Worker');
    if (nom === 'pc') {
      const haut = () => page.locator('.offre').nth(1).evaluate(e => new DOMMatrix(getComputedStyle(e).transform).f);
      await page.mouse.move(0, 0); await page.waitForTimeout(500); assert.equal(await haut(), 0);
      await page.locator('.offre h2').nth(1).hover(); await page.waitForTimeout(600); assert.equal(await haut(), -14, 'la carte se lève');
    }
    await annuel.scrollIntoViewIfNeeded();
    if (PHOTOS) await page.screenshot({ path: `${PHOTOS}/${nom}.png` });
    // Les chiffres payants roulent au clic, dans les cartes et dans le tableau, puis s'arrêtent.
    const roule = await mensuel.evaluate(async bouton => {
      const prix = [...document.querySelectorAll('.offre-prix number-flow-react, .cmp number-flow-react')], vu = prix.map(() => false);
      const bouge = e => e.shadowRoot.getAnimations().length > 0;
      bouton.click();
      const fin = performance.now() + 3000;
      while (performance.now() < fin) { await new Promise(requestAnimationFrame); prix.forEach((e, k) => { vu[k] ||= bouge(e); }); }
      return [vu, prix.some(bouge)];
    });
    assert.deepEqual(roule, [[false, true, true, false, true, true], false], 'les chiffres roulent');
    const mois = await prix('.offre-prix');
    assert.deepEqual(mois, fr ? Object.values(PLANS).map(p => p.prix ? `${(p.prix / 100).toFixed(2).replace('.', ',')} €` : '0 €') : ['€0', '€7.99', '€14.99']);
    assert.deepEqual(await prix('.cmp thead th:not(:first-child) > span'), mois);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse');
    assert.equal(await page.$$eval('.cmp td, .cmp th', e => e.filter(x => x.scrollWidth > x.clientWidth + 1).length), 0, 'le tableau tient');
    if (PHOTOS) {
      await page.locator('.cmp').screenshot({ path: `${PHOTOS}/${nom}-cmp.png` });
      if (nom === 'tel') await page.locator('.offre').nth(2).screenshot({ path: `${PHOTOS}/tel-worker.png` });
    }
    assert.deepEqual(erreurs, []);
    await page.close();
  }));
  await nav.close();
  console.log('tarifs : cartes, vagues, bouton et comparaison OK');
})().catch(e => { console.error(e); process.exit(1); });
