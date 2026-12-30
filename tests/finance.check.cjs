// Les quatre widgets Finance du 30 déc. 2026 (quotidien/finance.js) : le micro ouvre l'écran plein cadre d'un seul appui, le mois en cases,
// la cagnotte et les dettes s'enregistrent dans la ligne « depenses » sans abîmer le budget. Dans un vrai Chromium, sur le serveur de démo.
// Lancement : NODE_PATH=~/pw/node_modules node tests/finance.check.cjs   (PARTIE=micro|jours|cagnotte|dettes|panne|calculs)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const STYLES = ['glass', 'minimal', 'pixel', 'glow', 'nuit', 'trait', 'masse'];
const FAUX = () => {
  window.__starts = 0;
  window.SpeechRecognition = undefined;
  window.webkitSpeechRecognition = class { constructor() { window.__sr = this; } start() { window.__starts++; } stop() {} abort() {} };
  window.__dire = t => window.__sr.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: false })] });
};
const net = t => t.replace(/\s/g, ' ');

(async () => {
  const srv = await start(), browser = await chromium.launch(), erreurs = [];
  const ligne = (n, cents, jour, libelle, devise = 'EUR') => ({ id: `aaaaaaaa-0000-4000-8000-00000000000${n}`, montant_centimes: cents, devise, jour, categorie: 'Courses', libelle, created_at: `${jour}T10:00:00Z` });
  const ouvrir = async (bac, id, { modele = 'glass', finance = {}, avant } = {}) => {
    const b = srv.bac('plein', bac);
    b.rows.ecran = { ...b.rows.ecran, widgets: [id], where: { [id]: 'study' }, look: { modele, theme: 'dark' } };
    b.rows.depenses = { budgets: { Courses: 20000 }, budget: 80000, ...finance };
    b.depenses = [ligne(1, 9600, '2026-12-25', 'Cadeau'), ligne(2, 800, '2026-12-26', 'Starbucks'), ligne(3, 1200, '2026-12-10', 'Marché'), ligne(4, 99900, '2026-12-11', 'Hôtel', 'USD')];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce' }), page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    await page.addInitScript(FAUX);
    await page.clock.install({ time: new Date('2026-12-26T12:00:00+01:00') });
    page.on('pageerror', e => erreurs.push(`${bac}: ${e.message}`));
    await avant?.(page);
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}&labo=1`);
    const w = page.locator(`#board [data-widget=${id}]`), face = w.locator('> .t-face');
    await page.waitForFunction(i => document.querySelector(`[data-widget=${i}] > .t-face`)?.childElementCount && document.querySelector(`[data-widget=${i}] .body`)?.releve !== undefined, id);
    return { b, page, ctx, w, face, dlg: page.locator('dialog.q-fiche'), texte: async () => net(await face.innerText()), agrandir: async () => { await face.click({ position: { x: 90, y: 24 } }); await page.waitForFunction(i => document.querySelector(`[data-widget=${i}]`).classList.contains('zoomed'), id); },
      garde: async () => { await page.clock.runFor(3000); await page.waitForTimeout(300); return b.rows.depenses; } };
  };
  const attendre = (o, re) => o.page.waitForFunction(([s, f]) => new RegExp(s, f).test(document.querySelector('.t-face').innerText.replace(/\s/g, ' ')), [re.source, re.flags]);

  const essais = {
    // Un appui sur le micro de la carte fermée : l'écran plein cadre s'ouvre et écoute, dans les sept styles.
    async micro() {
      for (const modele of STYLES) {
        const o = await ouvrir(`micro${modele}`, 'voix', { modele });
        await attendre(o, /Starbucks/i);
        assert.equal(await o.page.evaluate(() => window.__starts), 0, `${modele} : aucun micro avant un appui`);
        await o.face.getByRole('button', { name: 'Dire une dépense', exact: true }).first().click();
        await o.page.locator('dialog.qv').getByText('Dis ta dépense').waitFor();
        assert.equal(await o.page.evaluate(() => window.__starts), 1, `${modele} : le micro écoute`);
        assert.equal(await o.w.evaluate(n => n.classList.contains('zoomed')), false, `${modele} : la carte ne s'agrandit pas derrière`);
        if (modele === 'glass') {
          await o.page.evaluate(() => window.__dire('Uber 14 euros'));
          await o.page.locator('dialog.qv').getByRole('button', { name: 'C’est tout' }).click();
          for (let i = 0; i < 40 && o.b.depenses.length < 5; i++) await o.page.clock.runFor(200);
          assert.equal(o.b.depenses.find(x => x.libelle === 'Uber')?.montant_centimes, 1400);
          await attendre(o, /Uber/);
        }
        await o.ctx.close();
      }
    },
    async jours() {
      const o = await ouvrir('jours', 'jours');
      await attendre(o, /96 €.*25/);
      await o.agrandir();
      const body = o.w.locator('.body');
      await body.getByText('Ton plus gros jour : 96 €, le 25 décembre. Jours sans dépense : 23.').waitFor();
      assert.equal(await body.locator('[data-jour]').count(), 31);
      assert.equal(await body.locator('[data-jour="2026-12-01"]').evaluate(n => getComputedStyle(n).gridColumnStart), '2', 'le 1er décembre 2026 est un mardi');
      await body.getByText('Cadeau').waitFor();
      await body.getByRole('button', { name: /^26 décembre/ }).click();
      await body.getByText('Starbucks').waitFor();
      assert.equal(await body.getByRole('button', { name: /^28 décembre/ }).isDisabled(), true);
      await o.ctx.close();
    },
    async cagnotte() {
      const o = await ouvrir('cagnotte', 'cagnotte');
      await o.face.getByRole('button', { name: 'Ajouter' }).click();
      await o.dlg.getByRole('button', { name: 'Créer' }).click();
      await o.dlg.getByText('Donne un nom à ta cagnotte.').waitFor();
      await o.dlg.getByLabel('Nom').fill('Lisbonne');
      await o.dlg.getByLabel('But en euros').fill('500');
      await o.dlg.getByLabel('Déjà mis de côté').fill('300');
      await o.dlg.getByLabel('Par semaine').fill('40');
      await o.dlg.getByRole('button', { name: 'Créer' }).click();
      assert.deepEqual(await o.garde(), { budgets: { Courses: 20000 }, budget: 80000, cagnotte: { nom: 'Lisbonne', but: 50000, mis: 30000, semaine: 4000 } });
      await attendre(o, /Lisbonne.*300 € sur 500 €/);
      await o.agrandir();
      const body = o.w.locator('.body');
      await body.getByRole('button', { name: 'Ajouter de l’argent' }).click();
      assert.match(await o.dlg.getByLabel('Montant en euros').inputValue(), /^40/);
      await o.dlg.getByRole('button', { name: 'Ajouter', exact: true }).click();
      await body.getByText('Le 23 janvier 2027, à 40 € par semaine.').waitFor();
      await body.getByRole('button', { name: 'Retirer' }).click();
      await o.dlg.getByLabel('Montant en euros').fill('900');
      await o.dlg.getByRole('button', { name: 'Retirer' }).click();
      await o.dlg.getByText('Il y a 340 € dans ta cagnotte.').waitFor();
      await o.page.keyboard.press('Escape');
      assert.equal((await o.garde()).cagnotte.mis, 34000);
      await body.getByRole('button', { name: 'Modifier' }).click();
      await o.dlg.getByRole('button', { name: 'Supprimer' }).click();
      await o.dlg.last().getByRole('button', { name: 'Supprimer' }).click();
      await body.getByRole('button', { name: 'Créer ma cagnotte' }).waitFor();
      assert.deepEqual(await o.garde(), { budgets: { Courses: 20000 }, budget: 80000 }, 'supprimée, le reste est gardé');
      await o.ctx.close();
    },
    async dettes() {
      const o = await ouvrir('dettes', 'dettes', { finance: { cagnotte: { nom: 'Vélo', but: 100, mis: 0, semaine: 0 } } });
      const noter = async (nom, sens, m) => { await o.dlg.getByLabel('Personne').fill(nom); await o.dlg.locator('select').selectOption(sens, { force: true }); await o.dlg.getByLabel('Montant en euros').fill(m); await o.dlg.getByRole('button', { name: 'Ajouter' }).click(); await o.dlg.waitFor({ state: 'detached' }); };
      await o.face.getByRole('button', { name: 'Ajouter' }).click();
      await noter('Léa', '1', '24');
      await o.agrandir();
      const body = o.w.locator('.body');
      for (const x of [['Hugo', '-1', '18'], ['léa', '1', '12,50']]) { await body.getByRole('button', { name: 'Ajouter', exact: true }).click(); await noter(...x); }
      await body.getByText('+18,50 €').waitFor();
      const r = await o.garde();
      assert.deepEqual(r.dettes.map(d => [d.nom, d.cents]), [['léa', 1250], ['Hugo', -1800], ['Léa', 2400]]);
      assert.equal(r.budget, 80000); assert.equal(r.cagnotte.nom, 'Vélo');
      await body.getByRole('button', { name: 'Réglé : Hugo, 18 €' }).click();
      await body.getByText('+36,50 €').waitFor();
      assert.equal((await o.garde()).dettes.length, 2);
      await o.ctx.close();
    },
    // Hors connexion : le micro reste là, le calendrier dit ce qui se passe et propose de réessayer.
    async panne() {
      const coupe = page => page.route('**/rest/v1/depenses*', r => r.abort());
      const o = await ouvrir('panne1', 'voix', { avant: coupe });
      assert.equal(await o.face.getByRole('button', { name: 'Dire une dépense', exact: true }).count(), 1);
      await o.ctx.close();
      const j = await ouvrir('panne2', 'jours', { avant: coupe });
      await j.agrandir();
      const encore = j.w.locator('.body').getByRole('button', { name: 'Réessayer' });
      for (let i = 0; i < 60 && !await encore.count(); i++) await j.page.clock.runFor(1000); // Supabase réessaie d'abord tout seul
      await j.page.unroute('**/rest/v1/depenses*');
      await encore.click();
      await j.w.locator('.body').getByText('Ton plus gros jour').waitFor();
      await j.ctx.close();
    },
    async calculs() {
      const { Q } = require('../site/quotidien/core.js'), m = { exports: {} };
      vm.runInNewContext(fs.readFileSync(`${__dirname}/../site/quotidien/finance.js`, 'utf8'), { Q, module: m, Map, Math, Number });
      const { finArrivee, finBilan, finCagnotte, finDettes } = m.exports;
      assert.equal(finArrivee({ but: 50000, mis: 34000, semaine: 4000 }, '2026-12-26'), '2027-01-23');
      assert.equal(finArrivee({ but: 50000, mis: 34000, semaine: 0 }, '2026-12-26'), null);
      assert.equal(finArrivee({ but: 50000, mis: 50000, semaine: 100 }, '2026-12-26'), null);
      assert.equal(finArrivee({ but: 100000000, mis: 0, semaine: 1 }, '2026-12-26'), null);
      assert.equal(finCagnotte({ nom: ' ', but: 100 }), null);
      assert.equal(finCagnotte({ nom: 'x', but: -5 }), null);
      assert.equal(finDettes([null, { id: 'a', nom: 'x', cents: 0 }, { id: 'b', nom: 'y', cents: 1.5 }, { id: 'c', nom: 'z', cents: -3 }]).length, 1);
      const b = finBilan([{ nom: 'Léa', cents: 500 }, { nom: 'léa', cents: -500 }, { nom: 'Hugo', cents: -200 }]);
      assert.equal(b.l.length, 1); assert.equal(b.net, -200);
    },
  };
  try {
    for (const [nom, f] of Object.entries(essais)) if (!process.env.PARTIE || process.env.PARTIE === nom) { await f(); console.log(`ok - ${nom}`); }
    assert.deepEqual(erreurs, []);
  } finally { await browser.close(); await srv.close(); }
  process.exit(0);
})().catch(e => { console.error(e.stack); process.exit(1); });
