// La vague de pixels de Folva : page de connexion (six palettes qui s'enchaînent) et ouverture du tableau (une palette au hasard).
// Un pixel de canvas par case, agrandi par le navigateur (image-rendering: pixelated) : presque rien à dessiner, donc 60 images par seconde.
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

  // Le dessin seul, sans la page : il sert ici et dans le fil séparé. Rend dessin(secondes, secondes depuis l'image d'avant).
  const peintre = (cv, { l, h, s, palette }) => {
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
      const ici = PALETTES[palette ?? n], apres = PALETTES[(n + 1) % PALETTES.length], k = dt ? 1 - Math.exp(-dt / FONDU) : 1;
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

  // palette : son numéro ; sans elle, les six s'enchaînent. taille(largeur) : côté d'une case en px.
  // fil : dessine aussi dans un fil séparé, pour rester fluide pendant que la page charge. Rend la fonction d'arrêt.
  const fichier = document.currentScript.src;
  window.folvaVague = (cv, { palette, fil = false, taille = l => Math.ceil(l / 24) } = {}) => {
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
      const s = taille(l), cadrer = c => { c.style.width = `${Math.ceil(l / s) * s}px`; c.style.height = `${Math.ceil(h / s) * s}px`; };
      dessin = peintre(cv, { l, h, s, palette }); cadrer(cv); dessin(temps(), 0);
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
        o.postMessage({ cv: hors, debut, l, h, s, palette }, [hors]);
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
  window.folvaVague.nombre = PALETTES.length;
  const connexion = document.getElementById('vague');
  if (connexion) window.folvaVague(connexion);
})();
