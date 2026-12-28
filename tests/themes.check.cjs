// Thèmes Pixel, Glow et Minimal Dark (labo) : faces du minuteur, du temps de focus et du vol, vraies actions, captures.
// NODE_PATH=~/pw/node_modules node tests/themes.check.cjs [dossier-captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const { goMode } = require('./menu.cjs');

const SHOTS = process.argv[2];
const FACES = ['minuteur', 'semaine', 'vol'];

(async () => {
  const server = await start();
  const browser = await chromium.launch();
  try {
    for (const modele of ['pixel', 'glow', 'minimal']) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: SHOTS ? 2 : 1 });
      const db = server.bac('plein', `th${modele}`);
      db.rows.ecran = { ...db.rows.ecran, look: { modele } };
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(server.url + `/dashboard.html?profil=plein&bac=th${modele}&pages=1&labo=1`);
      await page.waitForFunction(m => document.documentElement.dataset.modele === m, modele);
      await goMode(page, 'Study');
      for (const id of FACES) {
        const w = page.locator(`[data-widget=${id}]`).first();
        if (!(await w.count())) continue;
        await w.locator('.t-face').waitFor({ state: 'attached' });
        if (!(await w.isVisible())) continue;
        await page.waitForFunction(i => document.querySelector(`[data-widget=${i}] .t-face`).childElementCount > 0, id);
        const [face, body] = await w.evaluate(el => [getComputedStyle(el.querySelector('.t-face')).display, getComputedStyle(el.querySelector('.body')).display]);
        assert.equal(face, 'flex', `${modele} ${id} : face visible`);
        assert.equal(body, 'none', `${modele} ${id} : contenu caché`);
      }
      // Minuteur : le bouton de la face démarre et met en pause la vraie session.
      const mn = page.locator('[data-widget=minuteur]').first();
      if (modele === 'pixel' && await mn.isVisible()) {
        // Pixel (comme la maquette) : pas de bouton sur la face ; un clic sur la carte ouvre la vue agrandie et ses vrais réglages.
        assert.match(await mn.locator('.t-face').textContent(), /\d\d:\d\d/);
        await mn.locator('.t-face').click({ position: { x: 20, y: 20 } });
        await page.waitForFunction(() => document.querySelector('[data-widget=minuteur]').classList.contains('zoomed'));
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('.widget.zoomed'));
      } else if (await mn.isVisible()) {
        await mn.locator('.t-go').click();
        await page.waitForFunction(() => document.querySelector('[data-widget=minuteur] .t-go')?.textContent === 'Pause');
        if (SHOTS) await page.waitForTimeout(2200);
        await mn.locator('.t-go').click();
        await page.waitForFunction(() => document.querySelector('[data-widget=minuteur] .t-go')?.textContent === 'Reprendre');
      }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/themes-${modele}.png` });
      assert.deepEqual(errors, [], `${modele} : aucune erreur`);
      await page.close();
    }
    // Chill en Pixel : la disposition du canvas, Bonjour en carte, et des faces qui pilotent les vrais contrôles.
    {
      const C = ['respiration', 'ambiance', 'playlist', 'lecture', 'pause', 'jardin', 'inspiration', 'cinq', 'fenetre', 'puzzle'];
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const db = server.bac('plein', 'thchill');
      const e = db.rows.ecran;
      db.rows.ecran = { ...e, look: { modele: 'pixel' }, widgets: [...new Set([...e.widgets, ...C])], where: { ...e.where, ...Object.fromEntries(C.map(i => [i, 'chill'])) } };
      await page.goto(server.url + '/dashboard.html?profil=plein&bac=thchill&labo=1&pages=1');
      await page.waitForFunction(() => document.documentElement.dataset.modele === 'pixel');
      await goMode(page, 'Chill');
      await page.keyboard.press('Escape');
      for (const id of C) await page.locator(`[data-widget=${id}] > .t-face:not([hidden])`).waitFor();
      // Bonjour quitte le haut du tableau et devient une carte de la grille.
      assert.equal(await page.evaluate(() => document.getElementById('bonjour-banner').parentNode.id), 'board');
      // Les cartes glissent à leur place après le changement de mode : on attend la fin du mouvement.
      const ok = await page.waitForFunction(() => { const [r, a] = ['respiration', 'ambiance'].map(id => document.querySelector(`[data-widget=${id}]`).getBoundingClientRect()); return r.left < a.left && Math.round(r.top) === Math.round(a.top); }, null, { timeout: 5000 }).then(() => true, () => false);
      assert.ok(ok, 'Respiration à gauche d’Ambiance, sur la même ligne, comme le canvas');
      assert.match(await page.locator('[data-widget=lecture] .t-face').textContent(), /Monte-Cristo.*27%/s);
      // Ambiance : une tuile allume le vrai son (la Pluie est déjà allumée par défaut, on prend le Vent).
      const vent = () => page.locator('[data-widget=ambiance] .t-face').getByRole('button', { name: 'Vent', exact: true });
      await page.waitForFunction(() => document.querySelector('[data-widget=ambiance] .t-son[aria-label=Pluie]')?.getAttribute('aria-pressed') === 'true');
      await vent().click();
      await page.waitForFunction(() => document.querySelector('[data-widget=ambiance] .f-sons button[aria-label=Vent]').getAttribute('aria-pressed') === 'true'
        && document.querySelector('[data-widget=ambiance] .t-son[aria-label=Vent]')?.getAttribute('aria-pressed') === 'true');
      assert.match(await page.locator('[data-widget=ambiance] .t-tag').textContent(), /2 sons/);
      await vent().click();
      // Respiration : une durée choisie sur la face devient la vraie durée.
      await page.locator('[data-widget=respiration] .t-face').getByRole('button', { name: '5 MIN' }).click();
      await page.waitForFunction(() => [...document.querySelectorAll('[data-widget=respiration] .body button')].find(b => b.textContent.trim() === '5 min')?.getAttribute('aria-pressed') === 'true');
      assert.deepEqual(errors, [], 'Chill Pixel : aucune erreur');
      await page.close();
    }
    for (const [modele, mode] of [['glow'], ['minimal'], ['glass', 'dark'], ['glass', 'light'], ['nuit', 'dark'], ['nuit', 'light']]) {
      // Study en Glow, Minimal Dark, Classic (glass) et Encre (nuit), en sombre et en clair : chaque widget a sa face, Bonjour est une carte, cocher une tâche coche la vraie.
      const S = ['minuteur', 'compte', 'vol', 'cahier', 'semaine', 'taches', 'revisions', 'cartes', 'habitudes', 'notes', 'quiz', 'raccourcis', 'heure', 'guide'];
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const db = server.bac('plein', `th${modele}${mode ?? ''}`);
      const e = db.rows.ecran;
      db.rows.ecran = { ...e, look: { modele, ...(mode && { theme: mode }) }, widgets: [...new Set([...S, ...e.widgets])], where: { ...e.where, ...Object.fromEntries(S.map(i => [i, 'study'])) } };
      await page.goto(server.url + `/dashboard.html?profil=plein&bac=th${modele}${mode ?? ''}&labo=1&pages=1`);
      await page.waitForFunction(m => document.documentElement.dataset.modele === m, modele);
      for (const id of S) await page.locator(`[data-widget=${id}] > .t-face:not([hidden])`).waitFor();
      assert.equal(await page.evaluate(() => document.getElementById('bonjour-banner').parentNode.id), 'board');
      await page.locator('#bonjour-banner > .t-face :is(.t-big2,.t-bubble,.e-big,.c-carte)').first().waitFor();
      const avant = await page.locator('[data-widget=taches] .t-face :is(.t-tache,button.c-rang)').count();
      assert.ok(avant > 0, 'Tâches Glow : la liste est affichée');
      await page.locator('[data-widget=taches] .t-face :is(.t-tache,button.c-rang)').first().click();
      await page.waitForFunction(n => document.querySelectorAll('[data-widget=taches] .t-face :is(.t-tache,button.c-rang)').length < n || /2\//.test(document.querySelector('[data-widget=taches] .t-face').textContent), avant);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/themes-study-${modele}${mode ? `-${mode}` : ''}.png` });
      assert.deepEqual(errors, [], `Study ${modele} : aucune erreur`);
      await page.close();
    }
    for (const [modele, mode] of [['glow'], ['minimal'], ['glass', 'dark'], ['glass', 'light'], ['nuit', 'dark'], ['nuit', 'light']]) {
      // Chill en Glow, Minimal Dark, Classic et Encre : chaque widget a sa face, une pastille allume le vrai son, une durée choisie devient la vraie.
      const C = ['respiration', 'ambiance', 'playlist', 'lecture', 'pause', 'jardin', 'inspiration', 'cinq', 'fenetre', 'puzzle'];
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const db = server.bac('plein', `thchill${modele}${mode ?? ''}`);
      const e = db.rows.ecran;
      db.rows.ecran = { ...e, look: { modele, ...(mode && { theme: mode }) }, widgets: [...new Set([...e.widgets, ...C])], where: { ...e.where, ...Object.fromEntries(C.map(i => [i, 'chill'])) } };
      await page.goto(server.url + `/dashboard.html?profil=plein&bac=thchill${modele}${mode ?? ''}&labo=1&pages=1`);
      await page.waitForFunction(m => document.documentElement.dataset.modele === m, modele);
      await goMode(page, 'Chill');
      await page.keyboard.press('Escape');
      for (const id of C) await page.locator(`[data-widget=${id}] > .t-face:not([hidden])`).waitFor();
      assert.match(await page.locator('[data-widget=lecture] .t-face').textContent(), /(?=.*Monte-Cristo)(?=.*27 ?%)/s);
      await page.locator('[data-widget=ambiance] .t-face').getByRole('button', { name: 'Vent', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('[data-widget=ambiance] :is(.t-gson,.e-son)[aria-label=Vent],[data-widget=ambiance] .c-tuile[aria-pressed=true]')?.getAttribute('aria-pressed') === 'true');
      await page.locator('[data-widget=ambiance] .t-face').getByRole('button', { name: 'Vent', exact: true }).click();
      if (modele !== 'nuit') { // Encre : la durée se choisit dans la vue agrandie
        await page.locator('[data-widget=respiration] .t-face').getByRole('button', { name: '5 min' }).click();
        await page.waitForFunction(() => [...document.querySelectorAll('[data-widget=respiration] .body button')].find(b => b.textContent.trim() === '5 min')?.getAttribute('aria-pressed') === 'true');
      }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/themes-chill-${modele}${mode ? `-${mode}` : ''}.png` });
      assert.deepEqual(errors, [], `Chill ${modele} : aucune erreur`);
      await page.close();
    }
    // Hors labo, les thèmes sont proposés aussi (publics depuis le 20 déc. 2026). Un compte enregistré en glass s'ouvre dans son style, affiché « Classic ».
    const page = await browser.newPage(), ancien = server.bac('plein', 'thancien');
    ancien.rows.ecran = { ...ancien.rows.ecran, look: { modele: 'glass', theme: 'dark' } };
    await page.goto(server.url + '/dashboard.html?profil=plein&bac=thancien&labo=0');
    await page.waitForSelector('#look-modele', { state: 'attached' });
    assert.equal(await page.locator('#look-modele [data-value=pixel]').count(), 1);
    assert.match(await page.locator('#look-modele [data-value=glass]').textContent(), /Classic/);
    assert.match(await page.locator('#look-modele [data-value=nuit]').textContent(), /Encre/);
    await page.waitForFunction(() => document.documentElement.dataset.modele === 'glass' && document.documentElement.dataset.theme === 'dark');
    console.log('themes : ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
