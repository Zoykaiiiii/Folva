// La vague de pixels de Folva : page de connexion (six palettes qui s'enchaînent) et ouverture du tableau (une palette au hasard).
// Un pixel de canvas par case, agrandi par le navigateur (image-rendering: pixelated) : presque rien à dessiner, donc 60 images par seconde.
// Deux styles qui alternent (Damien, 31 déc.), ou un seul choisi dans Personnaliser : « pixels », et « fondu », fond noir,
// grande vague floue en bas et la même vague, avec un bord net, dans le nom blanc.
(() => {
  // Du plus foncé au plus clair ; la dernière couleur est l'accent, rare.
  const PALETTES = [
    ['#071a3a', '#0c2f66', '#13509f', '#2280d3', '#56b0ea', '#a9dbf3', '#f7b83d'], // Lagune
    ['#1b1145', '#3d1f80', '#7430b4', '#bb3fa3', '#ee5c7c', '#ff8d60', '#ffc987'], // Crépuscule
    ['#220808', '#520f0d', '#921c13', '#d13a19', '#f26d2d', '#f9a951', '#f8dfb8'], // Braise
    ['#052a21', '#094b3b', '#0e7557', '#1ba273', '#55cf92', '#b0eec8', '#ffd43b'], // Menthe
    ['#0a0a14', '#14153f', '#1f2391', '#2f43ee', '#6484ff', '#b3c4ff', '#ff6a3d'], // Électrique
    ['#0d0d0e', '#1d1d20', '#323237', '#54545b', '#86868e', '#c2c2c8', '#7be495'], // Encre
  ].map(p => p.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))));
  const DUREE = 6, PASSAGE = 2.4; // secondes par palette, dont le passage à la suivante
  const FONDU = .16; // secondes : une case glisse vers sa nouvelle couleur au lieu d'en changer d'un coup
  const hasard = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };

  const doux = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const laquelle = p => Array.isArray(p) ? p : PALETTES[p]; // un numéro, ou des couleurs tirées d'un fond d'écran
  // Vague fondue : la couleur vive et la pâle de la palette du moment, qui glissent vers la suivante.
  const vive = p => p === PALETTES[5] ? p[6] : p[3]; // Encre est grise : son vert à la place
  const teinte = (t, palette) => {
    const n = Math.floor(t / DUREE) % PALETTES.length, a = laquelle(palette ?? n), b = PALETTES[(n + 1) % PALETTES.length];
    const k = palette === undefined ? doux((t % DUREE - (DUREE - PASSAGE)) / PASSAGE) : 0;
    return [mix(vive(a), vive(b), k), mix(a[5], b[5], k)];
  };
  const fondu = {
    // Le fond : une petite image agrandie en douceur par le navigateur, d'où le flou.
    fond: (cv, { l, h, s, palette }) => {
      const g = cv.getContext('2d'), X = cv.width = Math.ceil(l / s), Y = cv.height = Math.ceil(h / s), img = g.createImageData(X, Y);
      img.data.fill(255);
      return t => {
        const [vif] = teinte(t, palette), nuit = [13, 13, 14], creux = mix(nuit, vif, .16);
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
          const u = x / X, v = (y / Y - .5) * 2, i = (y * X + x) * 4, pli = u * 5.6 + v * 1.9 + .4 * Math.sin(v * 2.4 - t * .5);
          const crete = .26 + .2 * Math.cos(u * 6.3 + .3 + .5 * Math.sin(t * .35)) + .11 * Math.sin(pli * 1.5 - t * .6);
          const k = (v - 1 + crete + .07 * Math.sin(pli * 2.7 + t * .5)) / .62 + .38;
          const c = k < .42 ? mix(nuit, vif, doux(k / .4)) : mix(vif, creux, doux((k - .45) / .4));
          img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
        }
        g.putImageData(img, 0, 0);
      };
    },
    // Le nom : blanc partout, sauf la vague. Posé en « darken » sur les lettres blanches, il ne teinte qu'elles, le fond étant déjà plus sombre.
    nom: (cv, { l, h, s, palette }) => {
      const g = cv.getContext('2d'), X = cv.width = Math.ceil(l / s), Y = cv.height = Math.ceil(h / s), img = g.createImageData(X, Y), px = new Uint32Array(img.data.buffer);
      const TONS = 24, H = Y * 2, bandes = new Uint32Array(TONS * H), blanc = [255, 255, 255];
      return t => {
        const [vif, pale] = teinte(t, palette);
        for (let p = 0; p < TONS; p++) for (let y = 0; y < H; y++) {
          const d = (Y - y) / Y; // distance au bord net, en part de la hauteur : la couleur est au-dessus
          const [r, v, b] = d < 0 ? blanc : d < .16 ? mix(mix(vif, pale, p / (TONS - 1)), vif, doux(d / .16)) : mix(vif, blanc, doux((d - .16) / .34));
          bandes[p * H + y] = 255 << 24 | b << 16 | v << 8 | r;
        }
        for (let x = 0; x < X; x++) {
          const u = x / Y, bord = Math.round((.56 + .13 * Math.sin(u * 2.1 - t * 1.3) + .07 * Math.sin(u * 4.3 + t * .9 + 1)) * Y);
          const p = Math.round((.5 + .5 * Math.sin(u * 1.5 - t * .8 + .4)) * (TONS - 1)) * H + Y - bord;
          for (let y = 0; y < Y; y++) px[y * X + x] = bandes[p + y];
        }
        g.putImageData(img, 0, 0);
      };
    },
  };

  // Le dessin seul, sans la page : il sert ici et dans le fil séparé. Rend dessin(secondes, secondes depuis l'image d'avant).
  const peintre = (cv, mesures) => {
    if (mesures.part) return fondu[mesures.part](cv, mesures);
    const { l, h, s, palette } = mesures;
    const g = cv.getContext('2d'), X = Math.ceil(l / s), Y = Math.ceil(h / s);
    cv.width = X; cv.height = Y;
    const img = g.createImageData(X, Y), etat = new Float32Array(X * Y * 4), cases = [];
    img.data.fill(255);
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
      const dx = (x + .5) * s - l / 2, dy = (y + .5) * s - h / 2;
      cases.push({ x, y, bruit: (hasard(x, y) - .5) * .3,
        ombre: 1 - .62 * Math.exp(-((dx / Math.min(l * .46, 340)) ** 4 + (dy / Math.min(l * .2, 150)) ** 2)), // foncé sous le nom, pour qu'il se lise
        rang: Math.hypot(dx, dy) / Math.hypot(l / 2, h / 2) * .7 + hasard(y, x) * .29 });
    }
    return (t, dt) => {
      const n = Math.floor(t / DUREE) % PALETTES.length, passage = palette === undefined ? (t % DUREE - (DUREE - PASSAGE)) / PASSAGE : -1;
      const ici = laquelle(palette ?? n), apres = PALETTES[(n + 1) % PALETTES.length], k = dt ? 1 - Math.exp(-dt / FONDU) : 1;
      for (let i = 0; i < cases.length; i++) {
        const { x, y, bruit, ombre, rang } = cases[i];
        const v = Math.sin(x * .17 + t * .42 + Math.sin(y * .14 - t * .3) * 1.7) + Math.sin(y * .15 - t * .35 + Math.sin(x * .11 + t * .24) * 1.9) + bruit;
        const f = Math.min(6, Math.max(0, (v + 2) / 4 * ombre * 6.9 - .3)), bas = Math.floor(f), u = Math.max(0, (f - bas) * 2 - 1), m = u * u * (3 - 2 * u);
        const p = passage > rang ? apres : ici, a = p[bas], b = p[Math.min(6, bas + 1)];
        for (let c = 0; c < 3; c++) {
          const j = i * 4 + c;
          etat[j] += (a[c] + (b[c] - a[c]) * m - etat[j]) * k;
          img.data[j] = etat[j];
        }
      }
      g.putImageData(img, 0, 0);
    };
  };
  const heure = () => performance.timeOrigin + performance.now(); // la même des deux côtés

  // Dans le fil séparé : dessine jusqu'à ce que la page l'arrête.
  if (typeof document === 'undefined') {
    onmessage = ({ data: { cv, debut, ...mesures } }) => {
      const dessin = peintre(cv, mesures);
      let avant = 0;
      const boucle = () => {
        const t = Math.max(0, heure() - debut) / 1000;
        dessin(t, avant && Math.min(.1, Math.max(0, t - avant)));
        if (!avant) postMessage('pret');
        avant = t;
        requestAnimationFrame(boucle);
      };
      boucle();
    };
    return;
  }

  // palette : son numéro ou ses couleurs ; sans elle, les six s'enchaînent. taille(largeur) : côté d'une case en px. part : « fond » ou « nom » de la vague fondue.
  // fil : dessine aussi dans un fil séparé, pour rester fluide pendant que la page charge. Rend la fonction d'arrêt.
  const fichier = document.currentScript.src;
  const vague = window.folvaVague = (cv, { palette, part, fil = false, taille = l => Math.ceil(l / 24) } = {}) => {
    const calme = matchMedia('(prefers-reduced-motion: reduce)'), debut = heure();
    let dessin, avant = 0, image = 0, ouvrier, dessus;
    const temps = () => calme.matches ? 0 : Math.max(0, heure() - debut) / 1000;
    const rendre = () => { ouvrier?.terminate(); dessus?.remove(); ouvrier = dessus = undefined; };

    const boucle = () => {
      image = requestAnimationFrame(boucle);
      const t = temps();
      dessin?.(t, Math.min(.1, Math.max(0, t - avant))); avant = t;
    };
    const lancer = () => { cancelAnimationFrame(image); if (calme.matches) dessin?.(0, 0); else image = requestAnimationFrame(boucle); };
    const mesurer = () => {
      const l = cv.parentElement?.clientWidth, h = cv.parentElement?.clientHeight;
      if (!l || !h) return;
      const s = taille(l), cadrer = c => { c.style.width = `${Math.ceil(l / s) * s}px`; c.style.height = `${Math.ceil(h / s) * s}px`; if (part) c.style.imageRendering = 'auto'; };
      dessin = peintre(cv, { l, h, s, palette, part }); cadrer(cv); dessin(temps(), 0);
      rendre(); lancer();
      if (!fil || calme.matches || !cv.transferControlToOffscreen) return;
      // La toile du fil se pose sur la première, qui s'arrête dès que l'autre a sa première image. En cas de souci, la première continue.
      try {
        const o = new Worker(fichier), c = document.createElement('canvas');
        ouvrier = o; dessus = c;
        cadrer(c); cv.after(c);
        const hors = c.transferControlToOffscreen();
        o.onmessage = () => { if (ouvrier === o) cancelAnimationFrame(image); };
        o.onerror = () => { if (ouvrier === o) { rendre(); lancer(); } };
        o.postMessage({ cv: hors, debut, l, h, s, palette, part }, [hors]);
      } catch { rendre(); }
    };
    let large = 0, haut = 0;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width === large && height === haut) return;
      const premier = !large; large = width; haut = height;
      if (!premier || !dessin) mesurer();
    });
    mesurer();
    ro.observe(cv.parentElement);
    calme.addEventListener('change', lancer);
    return () => { cancelAnimationFrame(image); rendre(); ro.disconnect(); calme.removeEventListener('change', lancer); };
  };
  vague.nombre = PALETTES.length;
  vague.teinte = p => teinte(0, p); // [vive, pâle] de cette palette
  // Les couleurs d'un fond d'écran (Damien, 31 déc.) : sa teinte la plus présente, du foncé au clair, et la deuxième en accent. rgba : une petite image du fond.
  vague.couleurs = rgba => {
    const CASES = 24, bacs = Array.from({ length: CASES }, () => [0, 0, 0, 0]); // poids, et rouge, vert, bleu pesés
    let gris = 0, total = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      const [r, v, b] = [rgba[i], rgba[i + 1], rgba[i + 2]], M = Math.max(r, v, b), d = M - Math.min(r, v, b);
      total++;
      if (d < 14) { gris++; continue; }
      const h = M === r ? ((v - b) / d + 6) % 6 : M === v ? (b - r) / d + 2 : (r - v) / d + 4, q = bacs[Math.floor(h / 6 * CASES) % CASES], p = Math.sqrt(d / 255); // la place compte plus que l'éclat : un fond vert pâle taché d'orange reste vert
      q[0] += p; q[1] += r * p; q[2] += v * p; q[3] += b * p;
    }
    // Une teinte compte avec ses voisines : un bleu ne perd pas parce qu'il tombe entre deux cases.
    const force = i => bacs[(i + CASES - 1) % CASES][0] + bacs[i][0] + bacs[(i + 1) % CASES][0];
    const ordre = bacs.map((_, i) => i).sort((a, b) => force(b) - force(a)), un = ordre[0];
    if (gris > total * .93) return [...PALETTES[5].slice(0, 6), PALETTES[5][5]]; // fond blanc, noir ou gris : la vague reste en gris
    const loin = i => Math.min((i - un + CASES) % CASES, (un - i + CASES) % CASES), deux = ordre.find(i => loin(i) > 3 && force(i) > force(un) * .08) ?? un;
    // La même teinte, à la clarté voulue, aussi vive ou aussi douce que dans le fond.
    const ton = (i, clair) => {
      const c = [1, 2, 3].map(k => bacs[(i + CASES - 1) % CASES][k] + bacs[i][k] + bacs[(i + 1) % CASES][k]), M = Math.max(...c), m = Math.min(...c), l = (M + m) / 255 / force(i), S = (1 - Math.abs(2 * clair - 1)) * Math.min(.85, Math.max(.25, (M - m) / 255 / force(i) / (1 - Math.abs(l - 1)) * 1.25));
      return c.map(x => Math.round(255 * (clair + S * ((x - m) / (M - m || 1) - .5))));
    };
    return [...[.09, .19, .32, .46, .64, .84].map(k => ton(un, k)), ton(deux, .6)];
  };
  // Celles du dernier fond affiché, gardées par dash/pixel-mode.js pour la prochaine ouverture ; undefined si on ne les a pas.
  vague.fond = () => {
    try { const p = JSON.parse(localStorage.getItem('flowzvi:fond')); if (Array.isArray(p) && p.length === 7 && p.every(c => Array.isArray(c) && c.length === 3 && c.every(Number.isFinite))) return p; } catch {}
  };
  // Le style de cette fois (ouverture, connexion, changement de mode) : celui choisi dans Personnaliser (gardé dans renzvi:look), sinon l'autre que la fois d'avant.
  vague.style = () => {
    try {
      const choix = JSON.parse(localStorage.getItem('renzvi:look') || '{}').entree;
      if (choix === 'pixels' || choix === 'fondu') return choix;
      const style = localStorage.getItem('flowzvi:entree') === 'pixels' ? 'fondu' : 'pixels';
      localStorage.setItem('flowzvi:entree', style);
      return style;
    } catch { return 'pixels'; }
  };
  // La vague fondue : le fond dans cv, et la teinte posée sur le nom (un frère de cv, blanc).
  vague.fondu = (cv, nom, options) => {
    const voile = document.createElement('div'), toile = document.createElement('canvas');
    voile.style.cssText = 'position:absolute;z-index:2;overflow:hidden;mix-blend-mode:darken;pointer-events:none';
    toile.style.cssText = 'position:absolute;left:0;top:0';
    voile.append(toile); cv.parentElement.append(voile);
    const placer = () => {
      const r = document.createRange(); r.selectNodeContents(nom);
      const a = r.getBoundingClientRect(), b = cv.parentElement.getBoundingClientRect();
      Object.assign(voile.style, { left: `${a.left - b.left}px`, top: `${a.top - b.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    };
    placer();
    const arrets = [vague(cv, { ...options, part: 'fond', taille: l => l < 200 ? 3 : l < 728 ? 6 : 12 }), vague(toile, { ...options, part: 'nom', taille: () => 1 / Math.min(2, devicePixelRatio || 1) })];
    const ro = new ResizeObserver(placer); ro.observe(cv.parentElement);
    return () => { arrets.forEach(f => f()); ro.disconnect(); voile.remove(); };
  };
  const connexion = document.getElementById('vague');
  if (connexion) vague.style() === 'fondu' ? vague.fondu(connexion, document.querySelector('.enseigne')) : vague(connexion);
})();
