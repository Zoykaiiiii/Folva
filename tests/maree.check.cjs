// La Marée de focus (site/dash/maree.js + startFlight) avec une horloge accélérée et Supabase de démonstration :
// la mer monte, l'heure s'affiche, la session se réduit dans la carte, survit à un rechargement, et chaque seconde faite est enregistrée une fois.
// Lancement : NODE_PATH=~/pw/node_modules node tests/maree.check.cjs   (WEBKIT=1 : iPhone ; SANS_CANVAS=1 : sans dessin ; SHOTS=dossier)
const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');
const { start } = require('./brut.cjs');
const MINUTES = 15;

(async () => {
  const tel = process.env.WEBKIT === '1', sans = process.env.SANS_CANVAS === '1';
  const srv = await start(), browser = await (tel ? webkit : chromium).launch();
  const context = await browser.newContext({ ...(tel ? devices['iPhone 13'] : { viewport: { width: 1440, height: 900 } }), reducedMotion: sans ? 'reduce' : 'no-preference' });
  if (sans) await context.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  // Seule l'horloge de la session avance ; le dessin garde le vrai temps, même après un rechargement.
  await context.addInitScript(() => {
    const vraie = Date.now.bind(Date);
    let saut = Number(sessionStorage.getItem('test-saut')) || 0, fige;
    Date.now = () => fige ?? vraie() + saut;
    window.figer = t => { fige = t; dispatchEvent(new Event('visibilitychange')); };
    window.avancer = ms => { saut += ms; sessionStorage.setItem('test-saut', String(saut)); dispatchEvent(new Event('visibilitychange')); };
  });
  const page = await context.newPage(), errors = [], bac = `maree${tel ? 'tel' : ''}${sans ? 'sans' : ''}`;
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(12000);
  const shot = nom => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/maree-${bac}-${nom}.png` });
  const db = srv.bac('plein', bac);
  db.rows.vol = { ...db.rows.vol, length: MINUTES };
  const mer = page.locator('#flight-view canvas'), heure = () => page.textContent('#flight-clock');
  const session = () => page.evaluate(() => JSON.parse(sessionStorage.getItem(Object.keys(sessionStorage).find(k => k.startsWith('renzvi:vol:')))));
  const lancer = async () => { await page.locator('[data-widget=vol] .vol-go').click(); await page.locator('#flight-run').waitFor(); };
  // Part de l'écran encore blanche : elle baisse quand la mer monte.
  const blanc = () => mer.evaluate(cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 250 && d[i + 1] > 250) n++; return n / (d.length / 4); });
  const image = () => mer.evaluate(cv => cv.toDataURL());
  try {
    await page.goto(`${srv.url}/dashboard.html?profil=plein&bac=${bac}`);
    // Les minutes, puis les secondes de la dernière minute ; jamais « 0 min » ni un temps négatif.
    assert.deepEqual(await page.evaluate(() => [86400000, 10800000, 3900000, 3600000, 3540000, 1500000, 1499999, 60001, 60000, 1, 0, -5].map(r => folvaMaree.affiche(r).join(' '))),
      ['24H ', '3H ', '1H05 ', '1H ', '59 MIN', '25 MIN', '25 MIN', '2 MIN', '60 SEC', '1 SEC', '0 SEC', '0 SEC']);
    // Les gros poissons : de plus en plus gros, une visite toutes les trois minutes, et ils ne citent que ce qui est sur le tableau.
    const mots = await page.evaluate(() => {
      const { visite, parole } = folvaMaree, d = { taches: [{ text: 'Lire', done: false }, { text: 'Fini', done: true }], objectifs: [{ titre: '12 livres', n: 5, N: 12 }] };
      return { tailles: [0, 2, 4, 6, 7].map(n => visite(n * 180 + 13, 1500).k), avant: visite(2, 1500), dit: visite(13, 1500).dit, muet: visite(75, 1500).dit, courte: visite(13, 300).k,
        vraies: Array.from({ length: 20 }, (_, i) => parole(d, 0, 0, () => i / 20)), vide: parole({}, 0, 4, () => 0), tableau: folvaPoissons() };
    });
    assert.deepEqual([mots.tailles, mots.avant, mots.dit, mots.muet, mots.courte], [[0, 1, 2, 3, 4], null, true, false, 0]);
    assert.ok(mots.vraies.every(m => /« (Lire|12 livres) »/.test(m)) && !mots.vraies.some(m => /Fini/.test(m)), mots.vraies.join(' | '));
    assert.equal(mots.vide, 'Tu es au plus profond. Tout est calme.');
    assert.ok(mots.tableau.taches.length > 0);
    // La police choisie dans Personnaliser ne change ni l'heure ni la molette.
    assert.equal(await page.evaluate(() => { const m = document.querySelector('.molette b'), r = document.documentElement, avant = getComputedStyle(m).fontFamily; r.style.setProperty('--sans', 'Georgia'); r.style.setProperty('--display', 'Georgia'); const ok = getComputedStyle(m).fontFamily === avant && !/Georgia/.test(avant); r.style.removeProperty('--sans'); r.style.removeProperty('--display'); return ok; }), true, 'molette : police fixe');
    const semaine = page.locator('.week-total'), avant = await semaine.innerText();
    await lancer();
    const { endAt } = await session(), debut = endAt - MINUTES * 60000;
    const aller = s => page.evaluate(t => avancer(t - Date.now()), debut + s * 1000);
    assert.equal(await heure(), '15 min');
    assert.match(await page.title(), /^15 min — /);
    const b = await page.locator('#flight-cancel').boundingBox(), v = page.viewportSize();
    assert.ok(b.height >= 44 && b.x >= 0 && b.x + b.width <= v.width && b.y + b.height <= v.height, '« Arrêter » dans l’écran');
    if (sans) {
      assert.equal(await mer.count(), 0);
      assert.ok((await page.locator('#flight-clock').boundingBox()).width > 200, 'sans dessin : l’heure s’affiche en texte');
    } else {
      await page.waitForTimeout(2500);
      const depart = await blanc(), une = await image();
      assert.ok(depart > .6 && depart < .95, `mer basse au départ (${depart.toFixed(2)} de blanc)`);
      await page.waitForTimeout(500);
      assert.notEqual(await image(), une, 'la mer bouge');
      await shot('depart');
      const bulle = page.locator('.maree-parole');
      await aller(15); await bulle.and(page.locator('[data-dit]')).waitFor();
      await page.waitForTimeout(500);
      const r = await bulle.boundingBox();
      assert.ok((await bulle.textContent()).length > 10 && r.x >= 0 && r.x + r.width <= v.width && r.y >= 0 && r.y + r.height <= b.y + 1, 'le poisson parle, dans l’écran et au-dessus des boutons');
      await shot('poisson');
      await aller(MINUTES * 15); await page.waitForTimeout(1500);
      const quart = await blanc();
      assert.ok(quart < depart - .15, `la mer a monté (${depart.toFixed(2)} puis ${quart.toFixed(2)} de blanc)`);
      await shot('quart');
      await aller(MINUTES * 45); await page.waitForTimeout(1500);
      assert.ok(await blanc() < .2, 'sous l’eau');
      await shot('fond');
    }
    // Un aller-retour de quelques secondes, puis un rechargement : la même session continue.
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); dispatchEvent(new Event('visibilitychange')); avancer(3500); delete document.hidden; dispatchEvent(new Event('visibilitychange')); });
    assert.equal((await session()).leftAt, null);
    await page.reload({ waitUntil: 'domcontentloaded' });
    // Elle reprend en petit, dans la carte ; le tableau répond. Un clic l'agrandit, « Réduire » la remet dans la carte, sans rien compter en double.
    const petite = page.locator('[data-widget=vol] > .maree-vive');
    const enPetit = async () => {
      await petite.waitFor();
      assert.equal(await page.isVisible('#flight'), false);
      assert.equal(await page.locator('#app').evaluate(a => a.inert), false, 'le tableau répond');
      assert.equal(await page.evaluate(() => document.fullscreenElement), null);
      assert.match(await petite.getAttribute('aria-label'), /^Agrandir la marée, \d+ min$/);
      assert.equal(await petite.locator('canvas').count(), sans ? 0 : 1);
      assert.equal((await session()).endAt, endAt);
    };
    await enPetit();
    await shot('petit');
    const minutes = await petite.locator('strong').textContent();
    await page.evaluate(() => avancer(60000));
    assert.equal(parseInt(await petite.locator('strong').textContent()), parseInt(minutes) - 1, 'le temps passe dans la carte');
    for (let i = 0; i < 2; i++) {
      await petite.click();
      await page.locator('#flight-petit').waitFor();
      assert.equal(await petite.count(), 0);
      assert.ok(await page.locator('#app').evaluate(a => a.inert));
      await page.locator('#flight-petit').click();
      await enPetit();
    }
    // Chaque style a ses couleurs, sans relancer la session.
    if (!sans) {
      const teinte = () => petite.locator('canvas').evaluate(cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) s[c] += d[i + c] / (d.length / 4); return s; });
      const ecart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
      const vues = [];
      for (const m of ['glass', 'minimal', 'glow', 'pixel']) { // Nuit (nuit) est gris comme Minimal Dark, exprès
        await page.evaluate(m => { document.documentElement.dataset.modele = m; }, m);
        await page.waitForTimeout(3500); // la petite mer ralentit jusqu'à une image toutes les 3 secondes sans carte graphique
        vues.push(await teinte());
      }
      vues.forEach((a, i) => vues.slice(i + 1).forEach(b => assert.ok(ecart(a, b) > 8, `mers différentes : ${vues.map(v => v.map(Math.round))}`)));
    }
    await petite.click();
    await page.locator('#flight-run').waitFor();
    // La dernière minute, puis la fin à la milliseconde près.
    await page.evaluate(t => figer(t), endAt - 1);
    assert.equal(await heure(), '1 sec');
    assert.equal(await page.locator('#flight-end').isVisible(), false);
    await page.evaluate(t => figer(t), endAt);
    assert.equal(await page.textContent('#flight-end-title'), 'Marée haute');
    assert.match(await page.textContent('#flight-end-text'), /^15 min de focus/);
    if (!sans) { // Nuit en clair : message blanc sur l'eau sombre
      const encre = await page.evaluate(() => { const d = document.documentElement.dataset, avant = [d.modele, d.theme]; Object.assign(d, { modele: 'nuit', theme: 'light' }); const c = getComputedStyle(document.getElementById('flight-end-title')).color; [d.modele, d.theme] = avant; return c; });
      assert.equal(encre, 'rgb(255, 255, 255)', 'Marée haute lisible en Nuit clair');
    }
    await shot('fin');
    await page.locator('#flight-close').click();
    await page.locator('#flight').waitFor({ state: 'hidden' });
    assert.equal(await mer.count(), 0, 'mer arrêtée');
    assert.deepEqual([db.rows.vol.minutes, db.rows.vol.flights, Object.values(db.rows.vol.log)], [MINUTES, 1, [MINUTES]]);
    const attendu = await page.evaluate(([t, m]) => focusDurationLabel(Number(t.match(/(\d+) h/)?.[1] ?? 0) * 60 + Number(t.match(/(\d+) min/)?.[1] ?? 0) + m), [avant, MINUTES]);
    assert.equal(await semaine.innerText(), attendu);
    // Arrêtée en route : le temps fait compte, pas la marée ; rien n'est compté deux fois après un rechargement.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await lancer();
    await page.evaluate(t => figer(t), (await session()).endAt - 4.5 * 60000);
    await page.locator('#flight-cancel').evaluate(b => { b.click(); b.click(); });
    await page.locator('#flight').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.deepEqual([db.rows.vol.minutes, db.rows.vol.flights], [MINUTES + 10.5, 1]);
    // Finie en petit : la carte le dit, et un clic rend la carte habituelle.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await lancer();
    await page.locator('#flight-petit').click();
    await petite.waitFor();
    await page.evaluate(t => figer(t), (await session()).endAt);
    assert.match(await petite.innerText(), /^Marée haute\s+15 min de focus/);
    assert.equal(await page.isVisible('#flight'), false);
    await petite.click();
    await page.waitForFunction(() => !document.querySelector('.maree-vive'));
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.deepEqual([db.rows.vol.minutes, db.rows.vol.flights], [2 * MINUTES + 10.5, 2]);
    // Quittée en petit plus de 10 secondes : arrêtée, comme en grand.
    await lancer();
    await page.locator('#flight-petit').click();
    await petite.waitFor();
    await page.evaluate(() => { delete window.figer; Object.defineProperty(document, 'hidden', { configurable: true, value: true }); dispatchEvent(new Event('visibilitychange')); });
    await page.evaluate(t => { Date.now = () => t; delete document.hidden; dispatchEvent(new Event('visibilitychange')); }, (await session()).leftAt + 11000);
    await page.waitForFunction(() => !document.querySelector('.maree-vive'));
    assert.match(await page.textContent('.vol-said'), /quittée plus de 10 secondes/);
    const total = await semaine.innerText();
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await semaine.innerText(), total);
    assert.deepEqual(errors, []);
    console.log(`maree (${bac}) : montée, petit et grand, reprise, fin, arrêt et enregistrement OK`);
  } catch (e) { console.error('erreurs de la page :', errors); throw e; } finally { await browser.close(); await srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
