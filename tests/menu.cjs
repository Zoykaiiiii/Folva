// Aides communes aux suites : le menu latéral du dashboard (site/dashboard.html).
// Personnaliser ouvre le panneau ; « Disposer les widgets » y passe ; un mode se change par la roue, au clavier.
// Sur tablette et téléphone, le menu est un tiroir : chaque aide l'ouvre d'abord si besoin.
// Ouvre le menu si les libellés ne sont pas déjà visibles, sans déclencher le survol.
const showMenu = async page => {
  const toggle = page.locator('#bar-toggle');
  await toggle.evaluate(button => { if (button.getAttribute('aria-expanded') !== 'true') button.click(); });
  await toggle.and(page.locator('[aria-expanded=true]')).waitFor();
};
const custom = async page => { await showMenu(page); await page.locator('#open-custom').click(); await page.waitForSelector('#settings[open]'); };
const closeCustom = async page => { await page.click('#settings-close'); await page.waitForSelector('#settings', { state: 'hidden' }); };
const dispose = async page => { await custom(page); await page.click('#layout-edit'); await page.waitForSelector('#settings', { state: 'hidden' }); };
// La disposition (Grille, Tableau libre, Pages…) se choisit en haut de Personnaliser.
const choisirVue = async (page, name) => { await custom(page); await page.locator('#vue-pick').getByRole('button', { name, exact: true }).click(); await closeCustom(page);
  // Sur téléphone et tablette, le tiroir du menu reste ouvert : on le referme comme quelqu'un qui a fini.
  await page.locator('#bar-toggle').evaluate(b => { if (innerWidth < 1024 && b.getAttribute('aria-expanded') === 'true') b.click(); });
};
const openMe = async page => { await showMenu(page); await page.locator('#me').click(); };
// Carte du compte : une liste, et des pages qui glissent (Verrouillage, Langue) ; on ouvre la page voulue.
const acctSection = async (page, name) => {
  const go = page.locator('#menu [data-go]', { hasText: name });
  const id = await go.getAttribute('data-go');
  if (await page.locator(`#menu .acct-page[data-page="${id}"]`).isHidden()) await go.click();
  await page.locator(`#menu .acct-page[data-page="${id}"]`).waitFor();
  await page.waitForFunction(() => !document.getElementById('acct-vue').getAnimations({ subtree: true }).length); // fin du glissement
};
const wheelShut = page => page.waitForFunction(() => !document.querySelector('dialog.mode-wheel[open]'));
const openWheel = async page => { await showMenu(page); await page.click('#open-modes'); await page.waitForSelector('dialog.mode-wheel[open] .option-wheel'); };
const modeNames = async page => {
  await openWheel(page);
  const names = await page.locator('dialog.mode-wheel .mw-item:not(.mw-create) .mw-name').allTextContents();
  await page.keyboard.press('Escape');
  await wheelShut(page);
  return names;
};
// Comme quelqu'un qui fait tourner la roue : flèches jusqu'au mode, puis Entrée.
// Par défaut, attend la fin de la transition en pixels (pendant ~0,6 s, une copie figée de l'écran double les id).
const goMode = async (page, name, { attendre = true } = {}) => {
  await openWheel(page);
  const items = page.locator('dialog.mode-wheel .option-wheel__item');
  const names = await items.locator('.mw-name').allTextContents();
  const from = await items.evaluateAll(n => n.findIndex(x => x.getAttribute('aria-selected') === 'true'));
  const to = names.indexOf(name);
  if (to < 0) throw new Error(`mode introuvable : ${name} (${names.join(', ')})`);
  for (let i = 0; i < Math.abs(to - from); i++) await page.keyboard.press(to > from ? 'ArrowDown' : 'ArrowUp');
  await page.keyboard.press('Enter');
  await wheelShut(page);
  if (attendre) await page.waitForFunction(() => !document.querySelector('.fv-fige'), null, { timeout: 5000 });
};
const modeNow = async page => (await page.textContent('#mode-now')).replace(/^Mode : /, '');
// En mode Disposer, l'ordre, la taille et la page d'un widget sont dans son panneau « Options », ouvert à la demande.
const options = async (page, title) => {
  const b = page.getByRole('button', { name: `Options de ${title} : ordre, taille, page` });
  if (await b.getAttribute('aria-expanded') !== 'true') await b.click();
};
module.exports = { showMenu, choisirVue, custom, closeCustom, dispose, openMe, acctSection, openWheel, modeNames, goMode, modeNow, wheelShut, options };
