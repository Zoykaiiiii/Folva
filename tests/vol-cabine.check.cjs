// Parcours du vrai billet, avec horloge accélérée et Supabase de démonstration.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, webkit, devices } = require('playwright');
const { start } = require('./demo.cjs');

async function verifyFlight(minutes) {
  const srv = await start();
  const fallback = process.env.FALLBACK === '1';
  const mobile = process.env.WEBKIT === '1';
  const standalone = mobile && process.env.STANDALONE === '1';
  const reduced = mobile && process.env.MOTION !== '1';
  const browser = await (mobile ? webkit : chromium).launch(mobile ? {} : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext(mobile ? { ...devices['iPhone 13'], reducedMotion: reduced ? 'reduce' : 'no-preference' } : { viewport: { width: 1440, height: 900 } });
  if (fallback) await context.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...options) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...options);
    };
  });
  if (standalone) await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  // Advance just the session clock. Rendering and GPU scheduling keep real browser time across reloads.
  await context.addInitScript(() => {
    const wall = Date.now.bind(Date);
    let offset = Number(sessionStorage.getItem('test-flight-offset')) || 0;
    let frozen;
    Date.now = () => frozen ?? wall() + offset;
    window.freezeFlight = time => { frozen = time; dispatchEvent(new Event('visibilitychange')); };
    window.advanceFlight = ms => {
      offset += ms;
      sessionStorage.setItem('test-flight-offset', String(offset));
      dispatchEvent(new Event('visibilitychange'));
    };
  });
  const page = await context.newPage();
  if (standalone) await page.setViewportSize({ width: 390, height: 844 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const bac = mobile ? 'v2phone' : 'v2desktop';
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, minutes + 'min-' + name + '.png') });
  };
  const cabine = page.locator('.flight-cabin');
  const startFlight = async () => {
    await page.getByRole('button', { name: 'Déchirer et décoller' }).click();
    const dial = page.getByRole('slider', { name: 'Durée du vol, en minutes' });
    await dial.fill(String(minutes));
    await page.getByRole('button', { name: 'Déchirer le billet' }).click();
    await page.getByRole('button', { name: 'Place 3C', exact: true }).click();
    await page.locator('#flight-run').waitFor();
    await page.locator('.fv-pixels').waitFor({ state: 'detached' });
    await page.locator('.fb-hello').waitFor({ state: 'detached' });
  };
  try {
    await page.goto(srv.url + '/dashboard.html?profil=plein&bac=' + bac + (standalone ? '&pages=1' : ''));
    const weekly = page.locator('.week-total');
    const initial = await weekly.innerText();
    await startFlight();
    const route = 'Paris → ' + (minutes === 90 ? 'Lisbonne' : 'Nantes') + ' · place 3C';
    if (!fallback) { await cabine.waitFor(); assert.equal(await cabine.getAttribute('aria-label'), route); }
    const session = () => page.evaluate(() => JSON.parse(sessionStorage.getItem(Object.keys(sessionStorage).find(k => k.startsWith('renzvi:vol:')))));
    const { endAt } = await session();
    const startAt = endAt - minutes * 60000;
    const seek = seconds => page.evaluate(time => advanceFlight(time - Date.now()), startAt + seconds * 1000);
    const hud = ['#flight-cancel', '#flight-change', '#flight-clock', '#flight-far'];
    for (const sel of hud) { const b = await page.locator(sel).boundingBox(), v = page.viewportSize(); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width && b.y + b.height <= v.height, sel + ' dans l’écran'); }
    // L'image du hublot change-t-elle ? Lue juste après un dessin, avant que le navigateur vide le canvas.
    const pixels = () => cabine.evaluate(cv => new Promise(ok => {
      const gl = cv.getContext('webgl'), draw = gl.drawArrays;
      gl.drawArrays = function (...args) {
        draw.apply(gl, args);
        if (gl.getParameter(gl.FRAMEBUFFER_BINDING)) return;
        gl.drawArrays = draw;
        const px = new Uint8Array(16 * 16 * 4); gl.readPixels(cv.width * .5, cv.height * .35, 16, 16, gl.RGBA, gl.UNSIGNED_BYTE, px); ok([...px]);
      };
    }));
    const changer = page.getByRole('button', { name: 'Changer de vue' }), nuit = page.locator('.flight-night');
    await shot('01-piste');
    await seek(minutes * 30);
    if (!fallback && !reduced) { const a = await pixels(); assert.ok(a.some((v, i) => i % 4 !== 3 && v > 0)); await page.waitForTimeout(1200); assert.notDeepEqual(await pixels(), a, 'le paysage défile'); }
    await shot('02-croisiere');
    // Dehors puis dedans : le minuteur ne bouge pas de place, rien ne reste derrière.
    const place = await page.locator('#flight-far').boundingBox();
    await changer.click(); await nuit.waitFor(); await page.locator('#flight-view[data-vue=dehors]').waitFor();
    await page.waitForTimeout(1700); await shot('03-dehors');
    assert.deepEqual(await page.locator('#flight-far').boundingBox(), place);
    await changer.click(); await nuit.waitFor({ state: 'detached' });
    if (fallback) { assert.equal(await cabine.count(), 0); assert.deepEqual(errors, []); console.log('Sans WebGL : photo de la cabine, carte de nuit et compteur OK.'); return; }
    // Le navigateur suspend les ticks. L’heure de fin ne change pas au retour.
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange', { bubbles:true }));
    });
    await page.evaluate(() => advanceFlight(3500));
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange', { bubbles:true })); });
    const snapshot = await session();
    assert.equal(snapshot.leftAt, null);
    await page.reload({waitUntil:'domcontentloaded'});
    await cabine.waitFor();
    if (await page.locator('#flight-back').isVisible()) await page.locator('#flight-back').click();
    await page.locator('#flight-alert').waitFor({ state: 'hidden' });
    assert.equal(await cabine.getAttribute('aria-label'), route, 'même place après un rechargement');
    assert.equal((await session()).endAt, snapshot.endAt);
    assert.equal(endAt, snapshot.endAt);
    const clock = await page.locator('#flight-clock').textContent();
    const remaining = await page.evaluate(end => (end-Date.now())/1000, endAt);
    const clockSeconds = clock.split(':').reduce((sum, value) => sum * 60 + Number(value), 0);
    assert.ok(Math.abs(clockSeconds-remaining) <= 2);
    await seek(minutes * 60 - 40);
    await page.reload({waitUntil:'domcontentloaded'});
    await cabine.waitFor();
    if (await page.locator('#flight-back').isVisible()) await page.locator('#flight-back').click();
    await page.locator('#flight-alert').waitFor({ state: 'hidden' });
    await shot('04-approche');
    if (!reduced) {
      await cabine.evaluate(cv => cv.getContext('webgl').getExtension('WEBGL_lose_context').loseContext());
      await cabine.waitFor({ state: 'detached' });
      assert.ok(await page.locator('#flight-run').isVisible(), 'carte graphique perdue : le vol continue sur la photo');
    }
    await page.evaluate(time => freezeFlight(time), endAt - 1);
    assert.equal(await page.locator('#flight-clock').innerText(), '00:01');
    assert.equal(await page.locator('#flight-end').isVisible(), false);
    await page.evaluate(time => freezeFlight(time), endAt);
    assert.ok(await page.locator('#flight-end').isVisible());
    assert.equal(await page.locator('#flight-clock').textContent(), '00:00');
    await page.locator('#flight-close').click();
    await page.locator('#flight').waitFor({ state: 'hidden' });
    const db = srv.bac('plein', bac);
    assert.deepEqual([db.rows.vol.minutes, db.rows.vol.flights, Object.values(db.rows.vol.log)], [minutes, 1, [minutes]]);
    const expected = await page.evaluate(([before, minutes]) => {
      const hours = Number(before.match(/(\d+) h/)?.[1] ?? 0);
      const remainder = Number(before.match(/(\d+) min/)?.[1] ?? 0);
      return focusDurationLabel(hours * 60 + remainder + minutes);
    }, [initial, minutes]);
    assert.equal(await weekly.innerText(), expected);
    const after = await weekly.innerText();
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await weekly.innerText(), after);
    await startFlight();
    const partial = Math.min(30, minutes - 1) + 0.5;
    await page.evaluate(time => freezeFlight(time), (await session()).endAt - (minutes - partial) * 60000);
    await page.locator('#flight-cancel').evaluate(b => { b.click(); b.click(); });
    await page.locator('#flight').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.getElementById('saved').textContent === 'Enregistré');
    assert.deepEqual([db.rows.vol.minutes, db.rows.vol.flights, Object.values(db.rows.vol.log)], [minutes + partial, 1, [minutes + partial]]);
    const total = await weekly.innerText();
    assert.notEqual(total, after);
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await weekly.innerText(), total);
    assert.equal(db.rows.vol.flights, 1);
    assert.equal(await page.locator('.flight-cabin,.flight-night,.fb-hello').count(), 0);
    assert.deepEqual(errors, []);
    console.log((mobile ? 'WebKit iPhone' : 'Chromium desktop') + ' ' + minutes + ' min : deux vues, reprise, semaine et annulation OK');
  } finally {
    await browser.close();
    await srv.close();
  }
}

(async () => {
  // Le vol lui-même, sans navigateur : au sol au départ et à l'arrivée, croisière stable, soleil à l'atterrissage, quelle que soit la durée.
  const { voler } = await import('../site/dash/vol-cabine.js');
  for (const total of [300, 1500, 5400, 10800]) {
    assert.equal(voler(0, total).speed, 0); assert.equal(voler(total, total).speed, 0);
    assert.equal(voler(12, total).air, false); assert.equal(voler(14, total).air, true);
    const haut = voler(total * .4, total); assert.ok(haut.f === 1 && haut.alt > 2.6 && haut.fair === 0, 'croisière au couchant');
    const bas = voler(total - 10, total); assert.ok(bas.fair === 1 && bas.alt < .1 && bas.wet === 0, 'atterrissage au soleil');
    for (let t = 1; t < total; t++) assert.ok(Math.abs(voler(t, total).alt - voler(t - 1, total).alt) < .25, 'pas de saut d’altitude');
  }
  for (const minutes of process.env.FALLBACK === '1' ? [15] : [15, 90]) await verifyFlight(minutes);
})().catch(e => { console.error(e); process.exitCode = 1; });
