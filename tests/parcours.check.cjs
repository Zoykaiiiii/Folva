// Parcours du nouveau dashboard, dans un vrai Chromium, sur le serveur de démo (Supabase simulé en mémoire).
// Vérifie : page vide -> galerie -> un toucher pose, un autre retire, aide des premiers pas, changement de mode sans perte,
// vue agrandie, clavier et téléphone. Lancement : NODE_PATH=~/pw/node_modules node tests/parcours.check.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { showMenu, custom, closeCustom, dispose, openMe, goMode, modeNow, wheelShut, options } = require('./menu.cjs');
const { start } = require('./brut.cjs');

(async () => {
  const srv = await start();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle'] });
  const errors = [];
  let n = 0;
  const open = async (profil, viewport = { width: 1440, height: 900 }) => {
    const bac = `t${++n}`;
    const context = await browser.newContext({ locale: 'fr-FR', viewport });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${srv.url}/dashboard.html?profil=${profil}&bac=${bac}`);
    await page.waitForSelector('#board .widget:not([hidden]), #board-empty:not([hidden]), #setup:not([hidden]), .funnel h1');
    return { page, context, db: srv.bac(profil, bac), reload: () => page.reload().then(() => page.waitForSelector('#board .widget:not([hidden]), #board-empty:not([hidden])')) };
  };
  const saved = page => page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');

  // 1. Compte existant, page vide : invitation, galerie, recherche, aperçus sans effet, ajout d'un toucher.
  {
    const { page, context, db, reload } = await open('vide');
    assert.ok(await page.isVisible('#board-empty svg'), 'invitation illustrée');
    assert.match(await page.textContent('#board-empty'), /Ton écran est vide/);
    assert.equal(await page.isVisible('#aide'), false, "pas d'aide avant le premier ajout");
    await page.getByRole('button', { name: 'Choisir un widget' }).click();
    assert.ok(await page.isVisible('#add-dialog'));
    assert.deepEqual(await page.locator('#cat-cats button').allTextContents(), ['Tous', 'Finance', 'Study', 'Quotidien', 'Chill'], 'catégories, sans le labo');
    const noms = () => page.locator('#catalog .cat-item b').allTextContents();
    const savesBefore = db.saves;
    await page.locator('#cat-cats').getByRole('button', { name: 'Finance' }).click();
    assert.deepEqual(await noms(), ['Reste à vivre', 'Mes dépenses', 'Dire une dépense', 'Mes abonnements', 'Jour par jour', 'Ma cagnotte', 'On se doit']);
    await page.fill('#cat-search', 'REVIS');
    assert.ok((await noms()).includes('Révisions du jour') && (await noms()).includes('Flashcards'), 'recherche sans accents ni majuscules, dans toutes les catégories');
    await page.fill('#cat-search', 'zzz');
    assert.match(await page.textContent('#catalog'), /Aucun widget/);
    await page.keyboard.press('Enter');
    // Les tuiles montrent les vrais widgets, avec des exemples jamais enregistrés, et ne répondent à aucun clic.
    await page.fill('#cat-search', 'tâches');
    const vueTaches = page.locator('#catalog .cat-vue').filter({ has: page.locator('.widget[data-widget=taches]') });
    await vueTaches.waitFor();
    assert.equal(await vueTaches.locator('.row').count(), 3, 'aperçu avec des exemples');
    assert.equal(await vueTaches.evaluate(s => s.inert), true, "l'aperçu ne répond à aucun clic");
    await page.waitForTimeout(900);
    assert.equal(db.saves, savesBefore, "les aperçus n'enregistrent rien");
    assert.equal(await page.locator('#board .widget').count(), 0);
    // Entrée pose le premier résultat ; Annuler et un deuxième toucher le retirent ; la galerie reste ouverte.
    await page.fill('#cat-search', 'ambiance sonore');
    await page.keyboard.press('Enter');
    const surTableau = page.locator('#board [data-widget=ambiance]');
    await surTableau.waitFor();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#board .widget').count(), 1, 'Entrée ne pose pas deux fois');
    await page.locator('#add-dialog .retrait-notice').getByRole('button', { name: 'Annuler' }).evaluate(b => b.click()); // le fondu traîne sur une machine de test sans carte graphique
    await surTableau.waitFor({ state: 'detached' });
    const poser = page.getByRole('button', { name: 'Ajouter : Ambiance sonore', exact: true }), retirer = page.getByRole('button', { name: 'Retirer : Ambiance sonore', exact: true });
    await poser.click();
    await retirer.click();
    await surTableau.waitFor({ state: 'detached' });
    await page.locator('#add-dialog .retrait-notice').getByRole('button', { name: 'Annuler' }).evaluate(b => b.click()); // le fondu traîne sur une machine de test sans carte graphique
    await surTableau.waitFor();
    await retirer.waitFor();
    // Un clic sur le tableau ferme la galerie.
    await page.mouse.click(300, 700);
    assert.equal(await page.isVisible('#add-dialog'), false);
    assert.equal(await page.isVisible('#board-empty'), false);
    // L'aide démarre aussi pour un compte existant, première étape cochée.
    assert.ok(await page.isVisible('#aide'));
    assert.deepEqual(await page.locator('#aide li').evaluateAll(l => l.map(x => x.classList.contains('fait'))), [true, false, false]);
    await dispose(page);
    await options(page, 'Ambiance sonore');
    await page.getByRole('group', { name: 'Taille de Ambiance sonore' }).getByRole('button', { name: 'Moyen' }).click();
    await page.click('#custom-done');
    await custom(page);
    await page.locator('#wall-slot [data-wall=lac]').click();
    await closeCustom(page);
    assert.match(await page.textContent('#aide h2'), /terminés/);
    await saved(page);
    assert.deepEqual(db.rows.ecran.widgets, ['ambiance']);
    assert.deepEqual(db.rows.ecran.aide, { add: true, move: true, wall: true });
    await reload();
    assert.equal(await page.locator('#board [data-widget=ambiance]').getAttribute('data-size'), 'm', 'sauvegarde relue');
    assert.ok(await page.evaluate(() => document.body.classList.contains('has-wall')));
    await page.getByRole('button', { name: 'Fermer', exact: true }).click();
    assert.equal(await page.isVisible('#aide'), false);
    await saved(page);
    await reload();
    assert.equal(await page.isVisible('#aide'), false, "l'aide masquée ne revient pas");
    await openMe(page);
    await page.getByRole('button', { name: 'Revoir les premiers pas' }).click();
    assert.ok(await page.isVisible('#aide'), 'on peut la revoir depuis le menu');
    // Retirer : la page redevient vide, avec la même invitation.
    await showMenu(page); await page.click('#open-add');
    await page.getByRole('button', { name: 'Retirer : Ambiance sonore', exact: true }).click();
    await page.locator('#board [data-widget=ambiance]').waitFor({ state: 'detached' });
    await page.keyboard.press('Escape');
    assert.ok(await page.isVisible('#board-empty'));
    await context.close();
  }

  // 2. Changement de mode : rien n'est perdu, le fond suit, la saisie en cours reste.
  {
    const { page, context, db, reload } = await open('plein');
    const pressed = () => modeNow(page);
    const wall = () => page.evaluate(() => document.documentElement.style.getPropertyValue('--wall'));
    assert.equal(await pressed(), 'Study');
    assert.match(await wall(), /bohinj/);
    await page.getByRole('textbox', { name: 'Nouvelle tâche' }).fill('Réviser la procédure');
    await page.getByRole('textbox', { name: 'Nouvelle tâche' }).press('Enter');
    await page.locator('[data-widget=notes] textarea').fill('note gardée');
    await goMode(page, 'Chill');
    assert.equal(await pressed(), 'Chill');
    assert.match(await wall(), /mapourika/);
    await page.waitForFunction(() => document.querySelectorAll('#wall i').length === 1 && document.querySelector('#wall i.on'), null, { timeout: 5000 }); // l'ancien fond est retiré après le fondu
    assert.equal(await page.isVisible('[data-widget=taches]'), false);
    assert.equal(await page.locator('#board .widget:visible').count(), 6);
    assert.equal(await page.locator('#board .widget').count(), 15, 'les widgets de Study restent montés');
    await goMode(page, 'Study');
    assert.equal(await page.locator('[data-widget=taches] .row span[translate=no]').first().textContent(), 'Réviser la procédure');
    assert.equal(await page.locator('[data-widget=notes] textarea').inputValue(), 'note gardée');
    assert.equal(await page.locator('[data-widget=taches] .meta').textContent(), '4 à faire');
    await saved(page);
    assert.equal(db.rows.taches.items[0].text, 'Réviser la procédure');
    await goMode(page, 'Chill');
    await reload();
    assert.equal(await pressed(), 'Chill', 'le mode affiché est retrouvé au rechargement');
    // Clavier : les modes se changent sans souris (ouvrir le menu par son bouton, puis « Changer de mode »).
    await page.locator('#bar-toggle').focus();
    await page.keyboard.press('Enter');
    await page.locator('#open-modes').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('dialog.mode-wheel[open]');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await wheelShut(page);
    assert.equal(await pressed(), 'Study');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'open-modes', 'le focus revient au bouton qui a ouvert la roue');
    assert.equal(await page.locator('#bar-toggle').getAttribute('aria-expanded'), 'true', 'le menu reste ouvert');

    // Vue agrandie : le même widget, au premier plan ; Échap la referme et rend le focus.
    await page.getByRole('button', { name: 'Agrandir Notes' }).click();
    assert.ok(await page.locator('[data-widget=notes]').evaluate(b => b.classList.contains('zoomed')));
    assert.equal(await page.locator('[data-widget=notes] textarea').inputValue(), 'note gardée', 'rien n\'est rechargé');
    assert.equal(await page.locator('[data-widget=taches]').evaluate(b => b.inert), true, 'le reste ne répond plus');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.zoomed').count(), 0);
    assert.equal(await page.locator('[data-widget=taches]').evaluate(b => b.inert), false);
    assert.equal(await page.evaluate(() => document.activeElement.ariaLabel), 'Agrandir Notes');
    await context.close();
  }

  // 3. Téléphone : menu en tiroir, galerie en feuille, Personnaliser d'un seul tenant, pas de défilement horizontal.
  {
    const { page, context } = await open('plein', { width: 390, height: 844 });
    const noOverflow = async label => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `pas de défilement horizontal (${label})`);
    await noOverflow('écran');
    const bar = await page.locator('#bar').boundingBox();
    assert.ok(bar.y < 20 && bar.width < 200, 'une pastille en haut à gauche, pas une barre');
    assert.ok((await page.locator('#bar-toggle').boundingBox()).height >= 44, 'cible de 44 px');
    await showMenu(page);
    assert.ok((await page.locator('#open-modes').boundingBox()).height >= 44, 'cibles de 44 px');
    await showMenu(page); await page.click('#open-add');
    assert.ok(await page.isVisible('#catalog'));
    await page.waitForFunction(() => !document.querySelector('#add-dialog').getAnimations().length);
    const feuille = await page.locator('#add-dialog').boundingBox();
    assert.ok(feuille.y > 200 && feuille.y + feuille.height === 844, 'une feuille en bas, le tableau visible au-dessus');
    assert.ok(await page.locator('#add-dialog button:visible').evaluateAll(l => l.every(b => b.closest('[inert]') || b.getBoundingClientRect().height >= 44)), 'cibles de 44 px');
    await noOverflow('galerie');
    await page.keyboard.press('Escape');
    await custom(page);
    await noOverflow('personnaliser');
    assert.deepEqual(await page.locator('#settings .set-group > h3').allTextContents(), ["Fond d'écran", 'Apparence', 'Typographie', 'Intégrations', 'Disposition', 'Espace actuel']);
    assert.ok(await page.isVisible('#wall-slot .tile'));
    await page.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running'));
    const sheet = await page.locator('#settings').boundingBox();
    assert.ok(sheet.y + sheet.height <= 844 + 1, 'le panneau tient dans l\'écran');
    await context.close();
  }

  // 4. Premier lancement : le funnel (détaillé dans funnel.check.cjs) ; « Passer » donne Study et Chill, puis l'aide accompagne.
  {
    const { page, context, db } = await open('nouveau');
    await page.getByRole('button', { name: 'Passer, je découvre seul' }).click();
    await page.waitForSelector('#board .widget:not([hidden])');
    assert.equal(await page.isVisible('#aide'), false, 'tout est déjà posé : pas de « Premiers pas »');
    await saved(page);
    assert.equal(db.rows.ecran.done, true);
    await context.close();
  }

  assert.deepEqual(errors, [], 'aucune erreur de page');
  await browser.close();
  await srv.close();
  console.log('parcours : OK');
})().catch(e => { console.error(e); process.exit(1); });
