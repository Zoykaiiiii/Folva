// Gratuit : 9 widgets (et le Guide), un seul mode, le reste derrière un cadenas sans rien effacer ; Pro rend tout.
// NODE_PATH=~/pw/node_modules node tests/offre-gratuite.check.cjs [dossier de captures]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { start } = require('./demo.cjs');
const GRATUITS = ['cahier', 'cartes', 'compte', 'guide', 'heure', 'minuteur', 'notes', 'taches', 'vol'];

(async () => {
  const srv = await start(), nav = await chromium.launch(), dossier = process.argv[2];
  try {
    for (const [nom, viewport] of [['pc', { width: 1440, height: 900 }], ['tel', { width: 390, height: 844 }]]) {
      const bac = `libre${nom}`, b = srv.bac('plein', bac), erreurs = [];
      b.abonnement = null;
      const avant = structuredClone(b.rows);
      const page = await nav.newPage({ viewport, reducedMotion: 'reduce' });
      page.on('pageerror', e => erreurs.push(e.message));
      const ouvrir = async () => { await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}`); await page.waitForFunction(() => document.documentElement.dataset.modes && document.querySelector('.widget[data-widget=taches]')); };
      const etat = () => page.evaluate(() => ({ modes: document.documentElement.dataset.modes, boutons: ['open-modes', 'bar-mode'].filter(i => document.getElementById(i).checkVisibility()),
        visibles: [...document.querySelectorAll('#board .widget')].filter(w => w.checkVisibility()).map(w => w.dataset.widget),
        fermes: [...document.querySelectorAll('#board .widget[data-verrou]')].filter(w => w.checkVisibility()).map(w => w.dataset.widget) }));
      // Le compte rouvre Study, même s'il était resté sur Chill.
      await page.goto(srv.url + '/dashboard.html?profil=plein&bac=' + bac);
      await page.evaluate(() => localStorage.setItem('renzvi:page', 'chill'));
      await ouvrir();
      let e = await etat();
      assert.equal(e.modes, 'un');
      assert.deepEqual(e.boutons, [], `${nom} : aucun bouton de mode`);
      assert.ok(e.visibles.includes('cahier') && !e.visibles.includes('respiration'), `${nom} : ${e.visibles}`);
      assert.deepEqual(e.visibles.filter(id => !GRATUITS.includes(id)).sort(), [...e.fermes].sort(), 'tout ce qui est payant est fermé');
      assert.ok(e.fermes.includes('revisions'));
      if (dossier) await page.screenshot({ path: `${dossier}/gratuit-${nom}.png` });
      // Appui long sur le fond : pas de roue des modes.
      const vide = await page.evaluate(() => { for (let y = innerHeight - 4; y > 4; y -= 8) for (const x of [4, innerWidth - 4]) { const n = document.elementFromPoint(x, y); if (n && !n.closest('.widget,button,nav,header,dialog,#bar')) return [x, y]; } });
      assert.ok(vide); await page.mouse.move(...vide); await page.mouse.down(); await page.waitForTimeout(1200); await page.mouse.up();
      assert.equal(await page.locator('dialog.mode-wheel[open]').count(), 0, `${nom} : pas de roue`);
      // Le catalogue : 9 widgets ouverts, les autres verrouillés.
      const ouverts = await page.evaluate(() => WIDGETS.filter(w => !window.folvaVerrouille(w.id)).map(w => w.id).sort());
      assert.deepEqual(ouverts, GRATUITS, 'Bonjour (dans l’en-tête) + 8 widgets + le Guide');
      await page.locator('#board .widget[data-widget=revisions]').getByRole('button', { name: 'Débloquer' }).click();
      await page.waitForSelector('#paywall[open]');
      assert.match(await page.textContent('#pw-why'), /Révisions du jour/);
      // Rien d'effacé, et Pro rend les widgets et les modes.
      for (const id of Object.keys(avant)) if (id !== 'ecran') assert.deepEqual(b.rows[id], avant[id], id);
      assert.deepEqual(b.rows.ecran.widgets, avant.ecran.widgets); assert.deepEqual(b.rows.ecran.where, avant.ecran.where); assert.deepEqual(b.rows.ecran.pages, avant.ecran.pages);
      b.abonnement = { plan: 'pro', statut: 'actif', fin: null };
      await ouvrir();
      e = await etat();
      assert.equal(e.modes, 'plusieurs'); assert.equal(e.fermes.length, 0); assert.ok(e.boutons.length, 'le bouton de mode revient');
      assert.deepEqual(erreurs, []);
      await page.close();
    }
    console.log('offre gratuite : ok');
  } finally { await nav.close(); await srv.close?.(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
