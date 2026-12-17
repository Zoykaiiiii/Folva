// Panneau de la page de connexion, en pixels blancs sur fond noir (même style que le pied de page de la landing).
// Choix de Damien (17 déc.) : simple. Le logo et « Folva » en pixels au milieu, jamais figés : une vague les fait
// onduler en continu, et à chaque nouvelle phrase leurs pixels s'écartent puis se remettent en place ; en bas, des phrases qui s'écrivent
// lettre par lettre, restent un moment, s'effacent, puis la suivante s'écrit. Rien d'autre.
// Derrière, une poussière de pixels qui scintille, comme le pied de page.
// Phrases en français si la langue choisie (sélecteur Langue, sinon le navigateur) est le français, sinon en anglais.
// Pixels blancs en mode sombre, presque noirs en mode clair (suit le réglage de l'appareil, comme le CSS de la page).
// 30 images/s, seulement quand le panneau est affiché et l'onglet visible ; mouvement réduit : la 1re phrase, fixe.
(() => {
  const canvas = document.querySelector('.art .pixels');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clair = matchMedia('(prefers-color-scheme: light)');
  const TEXTES = {
    fr: ['Le dashboard de ton quotidien', 'Tous tes outils, au même endroit', 'Révise. Cours. Lis.', 'Une vie mieux rangée'],
    en: ['The dashboard for your daily life', 'All your tools, in one place', 'Study. Run. Read.', 'Better life with Folva'],
  };
  // Même clé que dash/language.js ; ensuite on suit l'attribut lang qu'il pose à chaque changement.
  const langue = () => {
    let l = '';
    try { l = localStorage.getItem('renzvi:language') || ''; } catch {}
    return (l || (navigator.languages || [navigator.language])[0] || 'fr').slice(0, 2) === 'fr' ? 'fr' : 'en';
  };
  let PHRASES = TEXTES[langue()];
  const CASE = 4, JEU = 1, FPS = 30;
  const TAPE = 0.05, GARDE = 2.2, EFFACE = 0.025, BLANC = 0.5; // secondes : par lettre, phrase entière, par lettre, vide
  let cols = 0, rangs = 0, largeur = 0, hauteur = 0, pad = 0, taille = 0, logo = [], dejaVu = new Map(), poussiere = new Float32Array(0);

  const police = () => getComputedStyle(document.body).fontFamily;
  // Dessine hors écran à la taille de la grille et relit les cases allumées [x, y].
  const cases = dessin => {
    const o = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    o.canvas.width = cols; o.canvas.height = rangs; o.fillStyle = '#fff'; dessin(o);
    const d = o.getImageData(0, 0, cols, rangs).data, l = [];
    for (let i = 0; i < cols * rangs; i++) if (d[i * 4 + 3] > 110) l.push([i % cols, (i / cols) | 0]);
    return l;
  };

  // Coupe une phrase en lignes qui tiennent dans la largeur ; les lignes sont figées pour la phrase entière,
  // pour que le texte ne saute pas pendant qu'il s'écrit.
  const couper = (o, phrase, larg) => phrase.split(' ').reduce((l, mot) => {
    const essai = l.length ? l[l.length - 1] + ' ' + mot : mot;
    if (l.length && o.measureText(essai).width <= larg) l[l.length - 1] = essai; else l.push(mot);
    return l;
  }, []);

  // Les n premières lettres de la phrase k, plus le curseur si demandé ; mis en cache.
  const texte = (k, n, curseur) => {
    const cle = `${k}/${n}/${curseur}`;
    if (dejaVu.has(cle)) return dejaVu.get(cle);
    const l = cases(o => {
      o.font = `700 ${taille}px ${police()}`; o.textBaseline = 'alphabetic';
      const lignes = couper(o, PHRASES[k], cols - pad * 2), haut = taille * 1.15;
      let reste = n, x = pad, y = rangs - pad - (lignes.length - 1) * haut;
      lignes.forEach((ligne, i) => {
        if (reste < 0) return;
        const morceau = ligne.slice(0, reste);
        o.fillText(morceau, pad, rangs - pad - (lignes.length - 1 - i) * haut);
        if (reste <= ligne.length) { x = pad + o.measureText(morceau).width; y = rangs - pad - (lignes.length - 1 - i) * haut; }
        reste -= ligne.length + 1; // +1 pour l'espace qui sépare les lignes
      });
      if (curseur) o.fillRect(Math.round(x) + 1, Math.round(y - taille * 0.75), 2, Math.round(taille * 0.85));
    });
    dejaVu.set(cle, l);
    return l;
  };

  const preparer = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    largeur = r.width; hauteur = r.height;
    if (!largeur) return;
    canvas.width = Math.round(largeur * dpr); canvas.height = Math.round(hauteur * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(largeur / CASE); rangs = Math.ceil(hauteur / CASE);
    pad = Math.round(28 / CASE); taille = Math.max(10, Math.min(16, Math.round(cols / 9.5)));
    dejaVu = new Map();
    poussiere = new Float32Array(cols * rangs).map(Math.random);
    // Logo (trois barres arrondies, proportions du SVG 100×100) et « Folva » dessous, au milieu du panneau.
    const l = Math.round(Math.min(cols * 0.4, rangs * 0.22)), s = l / 88, mot = l * 0.42;
    const y0 = rangs * 0.42 - (76 * s + mot * 1.4) / 2, x0 = cols / 2 - l / 2;
    logo = cases(o => {
      [[0, 88], [28.5, 60.5], [57, 33]].forEach(([y, w]) => { o.beginPath(); o.roundRect(x0, y0 + y * s, w * s, 19 * s, 9.5 * s); o.fill(); });
      o.font = `700 ${mot}px ${police()}`; o.textAlign = 'center'; o.textBaseline = 'top';
      o.fillText('Folva', cols / 2, y0 + 76 * s + mot * 0.45);
    }).map(([x, y]) => ({ x, y, r: Math.random(), a: Math.random() * Math.PI * 2 }));
  };

  // Où en est la machine à écrire au temps t : phrase k, n lettres visibles, curseur allumé ou non.
  let DUREES = [], TOTAL = 0;
  const durees = () => { DUREES = PHRASES.map(p => p.length * TAPE + GARDE + p.length * EFFACE + BLANC); TOTAL = DUREES.reduce((a, b) => a + b, 0); };
  durees();
  const etat = t => {
    let s = t % TOTAL, k = 0;
    while (s >= DUREES[k]) s -= DUREES[k++];
    const L = PHRASES[k].length, tape = L * TAPE, efface = L * EFFACE;
    const n = s < tape ? Math.floor(s / TAPE) : s < tape + GARDE ? L : s < tape + GARDE + efface ? L - Math.floor((s - tape - GARDE) / EFFACE) : 0;
    const bouge = s < tape || (s >= tape + GARDE && s < tape + GARDE + efface);
    return [k, n, bouge || Math.floor(t * 2) % 2 === 0, s]; // le curseur clignote seulement à l'arrêt
  };

  const image = t => {
    ctx.clearRect(0, 0, largeur, hauteur);
    ctx.fillStyle = clair.matches ? '#111113' : '#fff';
    // Poussière : quelques cases pâles, un peu plus denses vers le bas ; 1 % changent à chaque image.
    if (!calme) for (let k = 0; k < poussiere.length * 0.01; k++) poussiere[(Math.random() * poussiere.length) | 0] = Math.random();
    for (let i = 0; i < poussiere.length; i++) {
      const y = (i / cols) | 0, v = poussiere[i];
      if (v < 0.985 - (y / rangs) * 0.02) continue;
      ctx.globalAlpha = 0.08 + (v - 0.965) * 6;
      ctx.fillRect((i % cols) * CASE, y * CASE, CASE - JEU, CASE - JEU);
    }
    ctx.globalAlpha = 1;
    const [k, n, curseur, s] = etat(t);
    // Écart des pixels du logo au début de chaque phrase : ils sortent puis reviennent en 1,4 s, chacun à son rythme.
    for (const p of logo) {
      const q = Math.min(1, Math.max(0, (s - p.r * 0.3) / 1.1)), e = calme ? 0 : Math.sin(Math.PI * q) * (3 + p.r * 7);
      // Vague continue qui fait onduler le logo comme un drapeau, et une lumière qui le traverse en diagonale.
      const vague = calme ? 0 : Math.sin(t * 2.4 - p.x * 0.2);
      const x = Math.round(p.x + Math.cos(p.a) * e), y = Math.round(p.y + vague * 1.2 + Math.sin(p.a) * e);
      ctx.globalAlpha = calme ? 1 : 0.8 + 0.2 * Math.sin(t * 3 - (p.x + p.y) * 0.15);
      ctx.fillRect(x * CASE, y * CASE, CASE - JEU, CASE - JEU);
    }
    ctx.globalAlpha = 1;
    for (const [x, y] of texte(k, n, curseur)) ctx.fillRect(x * CASE, y * CASE, CASE - JEU, CASE - JEU);
  };

  const depart = performance.now();
  let avant = 0;
  const boucle = now => {
    requestAnimationFrame(boucle);
    if (document.hidden || !cols || !canvas.clientWidth || now - avant < 1000 / FPS - 2) return;
    avant = now;
    image(Math.max(0, now - depart) / 1000); // l'horodatage de la 1re image peut précéder « depart »
  };
  const demarrer = () => {
    preparer();
    if (cols && calme) image(PHRASES[0].length * TAPE + 0.1); // 1re phrase entière, sans mouvement
  };
  new ResizeObserver(demarrer).observe(canvas);
  document.addEventListener('renzvi:language', () => {
    PHRASES = TEXTES[document.documentElement.lang.startsWith('fr') ? 'fr' : 'en']; durees(); dejaVu = new Map();
    if (calme) demarrer();
  });
  clair.addEventListener('change', () => { if (calme) demarrer(); });
  document.fonts?.ready.then(demarrer);
  if (!calme) requestAnimationFrame(boucle);
})();
