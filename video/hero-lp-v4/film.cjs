// Trois propositions de vidéo pour le haut de l'accueil (22 déc. 2026) : le VRAI dashboard de démo, thème Classic (identifiant glass), Zvi à sa vraie place.
// Usage : NODE_PATH=~/pw/node_modules node video/hero-lp-v4/film.cjs posee|entre|dynamique|courte|calme|accueil|vol [apercu]
// LANGUE=en : le même film, tableau et données en anglais, sortie en-<version>.mp4 (réglé pour « accueil »).
// apercu : une image toutes les 0,5 s sur une planche, sans vidéo. Horloge figée : chaque image tombe pile à 1/30 s.
// Seuls réglages propres au film : Zvi parle après 1 ou 3 s au lieu de 8, et peut enchaîner deux rappels sans attendre une heure.
const { chromium } = require('playwright');
const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const { start } = require('../../tests/demo.cjs');
const [, , VERSION, APERCU] = process.argv;
const EN = process.env.LANGUE === 'en', dire = (fr, en) => EN ? en : fr, NOM = `${EN ? 'en-' : ''}${VERSION}`;
const W = 1440, H = 840, FPS = 30, SORTIE = 1920;
const TRAJET = 24.9 * 6e4; // ms de session passées en accéléré
const jour = n => new Date(new Date('2026-12-11T15:10:00').getTime() + n * 864e5).toLocaleDateString('sv');

const STUDY = { bonjour: [0, 0, 4, 3], minuteur: [4, 0, 2, 3], heure: [6, 0, 2, 3], taches: [8, 0, 4, 3], notes: [0, 3, 4, 3], semaine: [4, 3, 4, 3], compte: [8, 3, 4, 3], habitudes: [0, 6, 4, 3], vol: [4, 6, 4, 3], raccourcis: [8, 6, 4, 3] };
const CHILL = { respiration: [0, 0, 4, 6], ambiance: [4, 0, 4, 3], lecture: [8, 0, 4, 3], bonjour: [4, 3, 4, 3], pause: [8, 3, 2, 3], cinq: [10, 3, 2, 3] };
const range = m => ({ g: 2, k: 'dessin2', n: 1, d: Object.fromEntries(Object.entries(m).map(([id, [c, r, w, h]]) => [id, { p: 0, c, r, w, h }])) });
const NOTE = dire('Droit des contrats, chapitre 4\n— offre et acceptation : l’accord se forme à la rencontre\n— vices du consentement : erreur, dol, violence\n',
  'Contract law, chapter 4\n— offer and acceptance: the deal is made when they meet\n— what voids consent: mistake, fraud, duress\n');

const CURSEUR = `
#cur{position:fixed;inset:auto;left:0;top:0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;width:28px;height:28px;transform-origin:4px 3px}
#cur svg{display:block;filter:drop-shadow(0 2px 4px rgb(0 0 0/.35))}
body>div:has(>.flowzvi-cookie-ui),#credit{visibility:hidden!important}
:focus-visible{outline-color:transparent!important}
#flight:not([hidden]){animation:film-fondu .6s ease both}@keyframes film-fondu{from{opacity:0}}
dialog.mode-wheel[data-state=open]::backdrop{animation:mw-veil .5s ease-in-out both!important}
dialog.mode-wheel[data-state=closing]::backdrop{animation:film-voile .16s ease both!important}@keyframes film-voile{to{opacity:0}}
.fv-fige #app{margin-top:-8px!important}
.fv-fige{z-index:34!important}`;
// #flight : dans le produit, le passage en plein écran fait cette transition. Les lignes suivantes adoucissent le changement de mode, dans le film seulement
// (voile du menu posé en deux images et retiré d'un coup, copie du tableau 8 px trop bas, Zvi et nom du mode effacés net) : à revoir le jour où le produit est corrigé.
const SVG = '<svg width="28" height="28" viewBox="0 0 28 28"><path d="M5 3l16 13.2-7.1.6 4.3 8.4-3.3 1.6-4.2-8.5L5 23.4z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';

(async () => {
  const demo = await start(0), bac = `hero4${EN ? 'en' : ''}${VERSION}`, { rows } = demo.bac('plein', bac);
  demo.bac('plein', bac).abonnement = { plan: 'worker', statut: 'actif' };
  Object.assign(rows, {
    taches: { items: [{ id: 'a', text: dire('Écrire mes notes de droit', 'Write my law notes'), done: false }, { id: 'c', text: dire('Fiches de procédure civile', 'Civil procedure cards'), done: false }, { id: 'd', text: dire('Appeler la scolarité', 'Email my tutor'), done: false }, { id: 'b', text: dire('Envoyer le dossier de stage', 'Send the internship form'), done: true }, { id: 'e', text: dire('Rendre le livre à la BU', 'Return the library book'), done: true }] },
    notes: { text: NOTE },
    ambiance: { vol: { pluie: 0, vent: 0, feu: 0, cabine: 0, blanc: 0 }, master: 100 }, // rien d'allumé : on voit le son se mettre
    compte: { items: [{ id: 'c1', title: dire('Partiel civil', 'Law midterm'), date: jour(12) }] },
    minuteur: { length: 25, day: jour(0), minutes: 50, log: Object.fromEntries([50, 100, 75, 50, 25, 75, 100].map((m, i) => [jour(-i), m])) },
    habitudes: { items: [{ id: 'h', name: dire('Lire', 'Read'), days: [0, -1, -2, -3, -5].map(jour) }, { id: 'i', name: dire('Marcher', 'Walk'), days: [-1, -2, -4].map(jour) }, { id: 'j', name: dire('Réviser', 'Study'), days: [0, -1, -3, -4].map(jour) }] },
  });
  Object.assign(rows.ecran, {
    wallpaper: 'lagune', look: { modele: 'glass', theme: 'light' },
    pages: [{ id: 'study', name: 'Study', wall: 'lagune' }, { id: 'chill', name: 'Chill', wall: 'aube' }],
    widgets: [...Object.keys(STUDY), ...Object.keys(CHILL)].filter(id => id !== 'bonjour'),
    where: Object.fromEntries([...Object.keys(STUDY).map(id => [id, 'study']), ...Object.keys(CHILL).map(id => [id, 'chill'])]),
    vues: { v: 1, page: {}, places: { pages: { study: range(STUDY), chill: range(CHILL) } } },
  });
  if (EN) {
    rows.raccourcis = { items: [{ id: 'l1', label: 'Online classes', url: 'https://moodle.example.com/my-class' }, { id: 'l2', label: 'University library', url: 'https://library.example.com' }] };
    rows.lecture = { book: { title: 'The Count of Monte Cristo', author: 'Alexandre Dumas', pages: 1200, page: 320 }, quotes: [{ id: 'q', text: 'Wait and hope.', book: 'The Count of Monte Cristo' }], finished: [] };
  }
  const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }); // sur la carte graphique du Mac, sinon des minutes de calcul
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, locale: dire('fr-FR', 'en-US') })).newPage();
  page.setDefaultTimeout(20000); page.setDefaultNavigationTimeout(60000);
  const cdp = await page.context().newCDPSession(page);
  const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  await page.route('**/dash/chat-ia.js*', async r => {
    const rep = await r.fetch(), js = await rep.text(), vif = js.replace(/=8e3,(\w+=3e4)/, `=${['calme', 'accueil'].includes(VERSION) ? 3e3 : 1e3},$1`);
    if (vif === js) erreurs.push('délai de Zvi introuvable dans chat-ia.js');
    await r.fulfill({ response: rep, body: vif });
  });
  if (EN) await page.addInitScript(() => localStorage.setItem('renzvi:language', 'en'));
  await page.addInitScript(() => { delete Element.prototype.requestFullscreen; }); // le film garde sa taille
  await page.addInitScript(k => { // l'échéance a déjà été dite ce matin : Zvi parle d'abord des tâches
    localStorage.setItem(`flowzvi:zvi-rappels:${k}`, JSON.stringify({ jour: '2026-12-11', vus: [{ cle: 'echeance', t: 480 }] }));
    localStorage.setItem(`flowzvi:zvi-phrases:${k}`, JSON.stringify({ accueil: '2026-12-11', dernier: '2026-12-11', t: 0 })); // bonjour déjà dit
  }, `demo-plein-${bac}`);
  // Premier passage à vide : images et scripts en cache, pour que l'entrée ne dure pas plus que dans la vraie vie.
  await page.clock.install({ time: new Date('2026-12-11T15:10:00') });
  const adresse = `${demo.url}/dashboard.html?profil=plein&pages=1&bac=${bac}${EN ? '&langue=auto' : ''}`;
  await page.goto(adresse); await page.waitForSelector('.chat-ia-launch .zvi');
  await page.clock.pauseAt(new Date('2026-12-11T15:12:00'));
  await page.goto(adresse, { waitUntil: 'load' });
  await page.addStyleTag({ content: CURSEUR });
  await page.evaluate(svg => {
    const c = Object.assign(document.createElement('div'), { id: 'cur', innerHTML: svg });
    c.setAttribute('popover', 'manual'); document.body.append(c); c.showPopover();
  }, SVG);

  // --- moteur image par image ---
  const dossier = path.join(__dirname, 'sorties'); fs.mkdirSync(dossier, { recursive: true });
  const FF = execFileSync('python3', ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())']).toString().trim();
  const planche = [], mp4 = path.join(dossier, `${NOM}.mp4`);
  const ff = APERCU ? null : spawn(FF, ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0',
    '-vf', `scale=${SORTIE}:1120:flags=lanczos`, '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-threads', '2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  // Une image du film = un seul tour de requestAnimationFrame, à l'heure exacte : l'horloge figée avance sinon par pas de 16 ms et le mouvement hoquette.
  await page.evaluate(() => {
    let id = 1e9; const file = new Map(), annuler = window.cancelAnimationFrame;
    window.requestAnimationFrame = f => { file.set(++id, f); return id; };
    window.cancelAnimationFrame = i => { if (!file.delete(i)) annuler(i); };
    window.filmTour = () => { const t = performance.now(); for (const [i, f] of [...file]) if (file.delete(i)) try { f(t); } catch (e) { reportError(e); } };
    for (const a of document.getAnimations()) if (a.playState === 'finished') a.id = 'avant'; // déjà jouées : elles ne repartent pas
  });
  // tempo étire les gestes, les pauses et la caméra ; ralenti étire les transitions en pixels (1 = vitesse du produit).
  let tempo = 1, ralenti = 1, muet = false, n = 0, cur = { x: W + 40, y: H * .62 }, appui = 1, cam = { x: W / 2, y: H / 2, z: 1 }, vol = null;
  const lisse = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  async function image() {
    const dt = Math.round((n + 1) * 1000 / FPS) - Math.round(n * 1000 / FPS), pas = Math.round(dt * ralenti);
    await page.clock.runFor(pas);
    if (vol) { const u = lisse(Math.min(1, ++vol.i / vol.k)); for (const c of 'xyz') cam[c] = vol.de[c] + (vol.a[c] - vol.de[c]) * u; if (vol.i >= vol.k) vol = null; }
    await page.evaluate(([dt, x, y, s]) => {
      window.filmTour();
      for (const a of document.getAnimations()) {
        if (a.id === 'avant' || a.id !== 'manuel' && a.playState === 'paused') continue;
        if (a.id !== 'manuel') { a.id = 'manuel'; a.pause(); a.currentTime = 0; } // elle vient de naître : le temps passé à calculer l'image ne compte pas
        const fin = a.effect?.getComputedTiming().endTime ?? Infinity, t = (a.currentTime ?? 0) + dt;
        if (t >= fin) a.finish(); else a.currentTime = t;
      }
      const c = document.getElementById('cur');
      c.hidePopover(); c.showPopover(); // reste au-dessus d'un widget ouvert entre-temps
      c.style.transform = `translate(${x - 4}px,${y - 3}px) scale(${s})`;
    }, [pas, cur.x, cur.y, appui]);
    if (muet) return; // le temps passe sans être filmé
    if (!APERCU || n % 15 === 0) {
      const w = W / cam.z, h = H / cam.z, borne = (v, t, max) => Math.min(max - t, Math.max(0, v - t / 2));
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true,
        clip: { x: borne(cam.x, w, W), y: borne(cam.y, h, H), width: w, height: h, scale: (APERCU ? 480 : SORTIE) / w } });
      if (APERCU) planche.push([n / FPS, data]);
      else if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    }
    n++;
  }
  const attendre = async ms => { for (let i = 0; i < Math.round(ms * tempo * FPS / 1000); i++) await image(); };
  const jusqua = async (sel, max = 6000) => { for (let i = 0; i < max * FPS / 1000; i++) { if (await page.locator(sel).count()) return; await image(); } throw new Error(`jamais vu : ${sel}`); };
  const camera = (x, y, z, ms) => { vol = { de: { ...cam }, a: { x, y, z }, i: 0, k: Math.round(ms * tempo * FPS / 1000) }; };
  async function aller(cible, ms, dx, dy) {
    const b = typeof cible === 'string' ? await page.locator(cible).locator('visible=true').first().boundingBox() : cible.boundingBox ? await cible.locator('visible=true').first().boundingBox() : null;
    const fin = b ? { x: b.x + (dx ?? b.width / 2), y: b.y + (dy ?? b.height / 2) } : cible;
    const dep = { ...cur }, k = Math.round(ms * tempo * FPS / 1000);
    const ctrl = { x: (dep.x + fin.x) / 2 + (fin.y - dep.y) * .14, y: (dep.y + fin.y) / 2 - (fin.x - dep.x) * .14 };
    for (let i = 1; i <= k; i++) {
      const t = lisse(i / k), u = 1 - t;
      cur = { x: u * u * dep.x + 2 * u * t * ctrl.x + t * t * fin.x, y: u * u * dep.y + 2 * u * t * ctrl.y + t * t * fin.y };
      await page.mouse.move(cur.x, cur.y); await image();
    }
  }
  async function clic() { appui = .86; await page.mouse.down(); await image(); await image(); appui = 1; await page.mouse.up(); await image(); }
  async function taper(texte, pas) { for (const ch of texte) { await page.keyboard.type(ch); for (let i = 0; i < pas; i++) await image(); } }
  const w = id => `section.widget[data-widget="${id}"]`;
  const ouvrir = async (id, ms) => { await aller(`${w(id)} .t-face`, ms, 90, 30); await clic(); };
  const fermer = async ms => { await aller('.widget.zoomed .zoom-back', ms); await clic(); };
  const finNote = () => page.evaluate(() => { const t = document.querySelector('section.widget.zoomed textarea'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); });
  const oublier = cle => page.evaluate(cle => { // l'heure entre deux rappels est considérée comme passée
    for (const k of Object.keys(localStorage)) if (k.startsWith('flowzvi:zvi-rappels:')) localStorage.setItem(k, JSON.stringify({ jour: '2026-12-11', vus: [{ cle, t: 480 }] }));
  }, cle);
  const entree = async () => { for (let i = 0; i < 240 && await page.locator('#dashboard-entrance').count(); i++) await image(); };
  const entreePixels = async () => { // sans le logo ni le mot Folva : le film commence quand les pixels ouvrent le tableau
    await page.addStyleTag({ content: '#dashboard-entrance>*{visibility:hidden!important} #bar,#bar-mode{transition:opacity .5s!important} html[data-ouvre] :is(#bar,#bar-mode){opacity:0!important}' });
    await page.evaluate(() => { document.documentElement.dataset.ouvre = ''; }); // la barre et le nom du mode, blancs sur blanc, arrivent après les pixels
    muet = true; await jusqua('.fv-pixels', 10000); muet = false; await entree();
    await page.evaluate(() => { delete document.documentElement.dataset.ouvre; });
  };
  const changerMode = async (nom, sansMenu) => { // sansMenu : le menu n'est pas filmé, on passe droit aux pixels
    const vu = { ...cur }; muet = !!sansMenu; await aller('#bar-mode', 600); if (VERSION === 'calme') ralenti = .7; await clic(); await attendre(350);
    await aller(`dialog.mode-wheel .mw-name:text-is("${nom}")`, 400); ralenti = VERSION === 'calme' ? .35 : .5; await clic();
    await jusqua('.fv-pixels'); ralenti = .6; if (sansMenu) cur = vu; muet = false; while (await page.locator('.fv-pixels').count()) await image(); ralenti = 1;
  };
  const BULLE = '.chat-ia-rappel';
  const bulleFinie = () => page.locator(`${BULLE} button`, { hasText: dire('Plus tard', 'Later') }).evaluate(b => b.click()); // la bulle s'en va comme dans le produit, sans attendre ses 30 s
  const fonduBlanc = async ms => { // la boucle repart du blanc de la page
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'fin'; d.setAttribute('popover', 'manual'); d.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;margin:0;border:0;background:#fff;opacity:0'; document.body.append(d); d.showPopover(); });
    for (let i = 1, k = Math.round(ms * FPS / 1000); i <= k; i++) { await page.evaluate(o => { document.getElementById('fin').style.opacity = o; }, lisse(i / k)); await image(); }
  };

  // court : gestes plus rapides, attentes réduites. calme : gestes lents, cadre fixe. accueil : gestes rapides, cadre fixe.
  const decollage = async rythme => {
    const calme = rythme === 'calme', fixe = calme || rythme === 'accueil', court = fixe ? !calme : rythme === 'court';
    const v = (long, bref) => court ? bref : long;
    if (!fixe) camera(720, 700, 1.5, v(600, 500)); await aller(`${w('vol')} :is(.t-go,.c-go)`, v(650, 550)); await attendre(v(150, 80)); await clic();
    if (!fixe) camera(W / 2, H / 2, 1, 350);
    tempo = calme ? 1.4 : 1; await jusqua('#flight-run:not([hidden])'); await aller({ x: W * .8, y: H + 60 }, v(900, 600));
    // La marée monte, puis « Réduire » la remet dans sa carte, où elle finit. La session est accélérée, dans le film seulement.
    const passer = async (part, ms) => {
      const k = Math.round(ms * FPS / 1000);
      for (let i = 0; i < k; i++) { await page.clock.setSystemTime(new Date(await page.evaluate(() => Date.now()) + TRAJET * part / k * 2 * Math.sin(Math.PI * (i + .5) / k) ** 2)); await image(); }
    };
    await attendre(v(1500, 1000)); await passer(.56, v(4500, 3800)); await attendre(200);
    await aller('#flight-petit', v(800, 600)); await clic(); await jusqua('.maree-vive'); await aller({ x: W * .8, y: H + 60 }, v(900, 700));
    await passer(.44, v(4500, 3600)); await jusqua('.maree-fin'); await attendre(fixe ? 1500 : v(1800, 1300));
  };

  // --- les trois versions ---
  const scenes = {
    async posee() {
      await entree(); await attendre(900);
      await jusqua(`${BULLE}[data-etat=fini]`); await attendre(1500);
      await ouvrir('notes', 1500); await attendre(900); await finNote();
      await taper(dire('— à revoir : la nullité', '— to review: void deals'), 2); await attendre(900);
      await fermer(1200); await attendre(400);
      await aller({ x: W + 40, y: H * .5 }, 1100); await attendre(1200);
    },
    async entre() {
      await entree(); await attendre(300);
      await jusqua(`${BULLE}[data-etat=fini]`); await attendre(700);
      await ouvrir('notes', 900); await attendre(600); await finNote();
      await taper(dire('— à revoir : la nullité', '— to review: void deals'), 1); await attendre(500);
      await fermer(700); await attendre(450);
      await aller('button[aria-label^="Cocher « Écrire mes notes"]', 700); await clic(); await attendre(500);
      await oublier('reste'); await page.locator('.chat-ia-rappel button', { hasText: dire('Plus tard', 'Later') }).click().catch(() => {});
      await attendre(500); await jusqua(`${BULLE}[data-etat=fini]`); await attendre(500);
      await aller('.chat-ia-rappel button:has-text("Lancer 25 min")', 900); await clic();
      await aller({ x: W * .72, y: H * .8 }, 700); await attendre(1900);
    },
    async dynamique() {
      tempo = 1.6; cam = { x: W / 2, y: H / 2, z: 1.12 }; ralenti = .35; await entreePixels(); ralenti = 1; camera(W / 2, H / 2, 1, 700);
      await jusqua(BULLE); camera(W, H, 1.7, 700); await jusqua(`${BULLE}[data-etat=fini]`); await attendre(500);
      camera(W / 2, H / 2, 1, 600); await ouvrir('notes', 550); await attendre(350); await finNote();
      await taper(dire('— à revoir : la nullité', '— to review: void deals'), 2); await attendre(200);
      await fermer(400); await attendre(150);
      camera(1150, 250, 1.6, 600); await aller('button[aria-label^="Cocher « Écrire mes notes"]', 550); await clic(); await attendre(250);
      camera(W / 2, H / 2, 1, 600); await changerMode('Chill'); await attendre(1000);
      await changerMode('Study'); await attendre(250);
      await decollage();
    },
    async courte() { // celle de l'accueil : sans la note, retour en Study sans revoir le menu
      cam = { x: W / 2, y: H / 2, z: 1.12 }; ralenti = .45; await entreePixels(); ralenti = 1.3; camera(W / 2, H / 2, 1, 500);
      await jusqua(BULLE); camera(W, H, 1.7, 600); await jusqua(`${BULLE}[data-etat=fini]`); ralenti = 1; await attendre(500);
      camera(1150, 250, 1.6, 700); await aller('button[aria-label^="Cocher « Écrire mes notes"]', 750); await clic(); await attendre(450);
      camera(W / 2, H / 2, 1, 500); await changerMode('Chill'); await attendre(1100);
      await changerMode('Study', true); await attendre(100);
      await decollage('court');
    },
    async calme() { // rythme de l'accueil de Notion (boucle de 40 s mesurée le 22 déc. 2026) : cadre fixe, une action à la fois, un temps d'arrêt après chacune
      ralenti = .35; await entreePixels(); ralenti = 1; tempo = 1.5;
      await jusqua(`${BULLE}[data-etat=fini]`); await attendre(900);
      await aller('button[aria-label^="Cocher « Écrire mes notes"]', 1000); await attendre(100); await clic(); await attendre(250);
      await bulleFinie(); await attendre(750);
      await changerMode('Chill'); await attendre(600);
      await aller(`${w('ambiance')} .t-face >> role=button[name="${dire('Feu', 'Fire')}"]`, 750); await clic(); await attendre(1000);
      await changerMode('Study', true); await attendre(700);
      await decollage('calme'); await fonduBlanc(1000);
    },
    async accueil() { // celle de l'accueil, 35 s (demande de Damien, 22 déc. 2026) : sans zoom depuis le 24 déc. ; rappel de Zvi, note, tâches, Chill et son, Marée de focus
      ralenti = .4; await entreePixels(); ralenti = 1; // le tableau entier se voit presque une seconde avant le rappel
      await jusqua(BULLE); ralenti = 1.4; await jusqua(`${BULLE}[data-etat=fini]`); ralenti = 1; await attendre(1400);
      await bulleFinie(); ralenti = .6; await ouvrir('notes', 800); await attendre(550); ralenti = 1; await finNote(); // la bulle part avant : cachée par la note, elle rejouerait sa sortie à la fermeture
      await taper(dire('— à revoir : la nullité', '— to review: void deals'), 2); await attendre(250);
      ralenti = .4; await fermer(550); await attendre(400); ralenti = 1;
      for (let i = 0; i < 3; i++) { await aller(`${w('taches')} .t-face >> button[aria-label^="${dire('Cocher «', 'Check “')}"] >> nth=0`, i ? 200 : 700, 12); await clic(); await attendre(i < 2 ? 450 : 750); } // la liste remonte : même endroit
      await changerMode('Chill'); await attendre(350);
      await aller(`${w('ambiance')} .t-face >> role=button[name="${dire('Pluie', 'Rain')}"]`, 650); await clic(); await attendre(250);
      await aller(`${w('ambiance')} .t-face >> role=button[name="${dire('Feu', 'Fire')}"]`, 350); await clic(); await attendre(900);
      await changerMode('Study', true); await attendre(250);
      await decollage('accueil'); await fonduBlanc(700);
    },
    async vol() { await entree(); tempo = 1.6; await decollage(); }, // la marée seule, pour la régler
  };
  try { await scenes[VERSION](); } catch (e) { erreurs.push(e.message); }
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  else {
    const q = await browser.newPage({ viewport: { width: 1960, height: 1000 } });
    await q.setContent('<body style="margin:4px;background:#444;display:flex;flex-wrap:wrap;gap:4px">' + planche.map(([t, d]) => `<div style="position:relative"><img width=480 src="data:image/jpeg;base64,${d}"><b style="position:absolute;left:6px;bottom:6px;background:#000;color:#ff0;font:16px sans-serif">${t.toFixed(1)}</b></div>`).join(''));
    await q.screenshot({ path: path.join(APERCU === 'apercu' ? dossier : APERCU, `${NOM}-planche.jpg`), type: 'jpeg', quality: 80, fullPage: true });
  }
  await browser.close(); await demo.close();
  console.log(VERSION, (n / FPS).toFixed(1), 's', ff ? (fs.statSync(mp4).size / 1e6).toFixed(1) + ' Mo' : 'planche', erreurs.length ? 'ERREURS ' + erreurs.join(' | ') : 'sans erreur');
  if (erreurs.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
