// Changement de mode en pixels (maquette « V2 » validée par Damien le 20 déc.) :
// tout l'écran se pixelise en gros carrés, le mode suivant s'ouvre depuis le milieu, puis redevient net.
// La barre latérale reste nette par-dessus (le calque passe sous elle).
// Le navigateur ne sait pas photographier une page : on la redessine dans un canvas à partir de ce qui est affiché
// (fond, fonds des blocs, textes, dessins). Pixelisé à partir de 4 px, le dessin approché ne se distingue pas du vrai.
(() => {
  const GROS = 48, MONTE = [4, 8, 16, 28], DESCEND = [28, 16, 8, 4];
  const T_MONTE = 240, T_OUVRE = 320, T_DESCEND = 240;
  // Les photos de fond sont chargées dès qu'elles s'affichent : au changement de mode, l'écran de départ se dessine sans attendre.
  const images = new Map(), pretes = new Map();
  const charge = src => {
    if (!images.has(src)) images.set(src, new Promise(ok => { const i = new Image(); i.onload = () => { pretes.set(src, i); ok(i); }; i.onerror = () => ok(null); i.src = src; }));
    return images.get(src);
  };
  const suivre = () => { for (const c of document.getElementById('wall')?.children ?? []) if (c.dataset.src) charge(c.dataset.src); };
  addEventListener('DOMContentLoaded', () => { const w = document.getElementById('wall'); if (w) { new MutationObserver(suivre).observe(w, { childList: true }); suivre(); } });
  const vide = c => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);

  // Le fond (#wall) : la photo en « cover », la vidéo telle qu'elle est, sinon la couleur unie.
  function fond(x, W, H) {
    const wall = document.getElementById('wall'), couche = [...wall.children].at(-1);
    x.fillStyle = getComputedStyle(wall).backgroundColor;
    x.fillRect(0, 0, W, H);
    const video = couche?.querySelector('video');
    const img = video?.readyState >= 2 ? video : pretes.get(couche?.dataset.src);
    if (!img) return;
    const w = img.videoWidth || img.naturalWidth, h = img.videoHeight || img.naturalHeight, s = Math.max(W / w, H / h);
    x.drawImage(img, (W - w * s) / 2, (H - h * s) / 2, w * s, h * s);
  }

  // Le contenu (#app) : fonds de couleur des blocs (arrondis), textes, canvas et images, dans l'ordre du document.
  function contenu(x, W, H) {
    const app = document.getElementById('app');
    // Un élément caché est sauté avec tout ce qu'il contient.
    const parcours = document.createTreeWalker(app, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, n =>
      n.nodeType === Node.TEXT_NODE || !n.checkVisibility || n.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT);
    for (let n = parcours.nextNode(); n; n = parcours.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) {
        const t = n.textContent.trim();
        if (!t || !n.parentElement) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const rects = [...range.getClientRects()].filter(r => r.width && r.bottom > 0 && r.top < H);
        if (!rects.length) continue;
        const cs = getComputedStyle(n.parentElement);
        x.fillStyle = cs.color;
        if (rects.length === 1) {
          x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          x.textBaseline = 'middle';
          x.fillText(t, rects[0].left, rects[0].top + rects[0].height / 2, rects[0].width);
        } else for (const r of rects) { x.globalAlpha = .55; x.fillRect(r.left, r.top + r.height * .25, r.width, r.height * .5); x.globalAlpha = 1; }
        continue;
      }
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      if (n instanceof HTMLCanvasElement || n instanceof HTMLImageElement || n instanceof HTMLVideoElement) {
        try { x.drawImage(n, r.left, r.top, r.width, r.height); } catch {}
        continue;
      }
      const cs = getComputedStyle(n);
      // Couleur de fond, sinon la première couleur d'un dégradé (cartes Minimal Dark, Glow).
      const couleur = vide(cs.backgroundColor) ? cs.backgroundImage.match(/rgba?\([^)]*\)/)?.[0] : cs.backgroundColor;
      if (vide(couleur)) continue;
      x.fillStyle = couleur;
      x.beginPath();
      x.roundRect(r.left, r.top, r.width, r.height, Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2));
      x.fill();
    }
  }

  function scene(W, H) {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
    fond(x, W, H);
    contenu(x, W, H);
    return c;
  }

  // Pixelise : réduit l'image (le navigateur fait la moyenne des couleurs), puis l'agrandit sans lissage.
  const petit = document.createElement('canvas'), pc = petit.getContext('2d');
  function pixel(x, src, px, W, H) {
    const w = Math.ceil(W / px), h = Math.ceil(H / px);
    petit.width = w; petit.height = h;
    pc.imageSmoothingQuality = 'high';
    pc.drawImage(src, 0, 0, w, h);
    x.imageSmoothingEnabled = false;
    x.drawImage(petit, 0, 0, w, h, 0, 0, w * px, h * px);
  }
  const gros = (src, W, H) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); pixel(c.getContext('2d'), src, GROS, W, H); return c; };
  const frame = () => new Promise(requestAnimationFrame);
  const pas = (liste, p) => liste[Math.min(liste.length - 1, Math.floor(p * liste.length))];
  function joue(duree, dessin) {
    return new Promise((fin, rate) => {
      const t0 = performance.now();
      const boucle = now => {
        const p = Math.max(0, Math.min(1, (now - t0) / duree)); // l’heure du rAF peut précéder t0
        try { dessin(p); } catch (e) { return rate(e); }
        p < 1 ? requestAnimationFrame(boucle) : fin();
      };
      requestAnimationFrame(boucle);
    });
  }

  let enCours = false;
  // changer() fait le vrai changement de mode (et peut rendre une promesse : la page est prête quand elle se résout).
  window.folvaPixelMode = async changer => {
    if (enCours || matchMedia('(prefers-reduced-motion: reduce)').matches) return changer();
    enCours = true;
    const W = innerWidth, H = innerHeight;
    const calque = Object.assign(document.createElement('canvas'), { width: W, height: H, className: 'fv-pixels' });
    calque.setAttribute('aria-hidden', 'true');
    const x = calque.getContext('2d');
    let change = null;
    try {
      const avant = scene(W, H);
      pixel(x, avant, MONTE[0], W, H);
      document.body.append(calque);
      // Le vrai changement se fait tout de suite, sous le calque : le mode est à jour même si l'animation est coupée.
      // Sans fondu du fond ni arrivée des widgets, sinon on dessinerait un écran à moitié posé.
      document.body.classList.add('fv-pixels-on');
      change = Promise.resolve(changer());
      const montee = joue(T_MONTE, p => pixel(x, avant, pas(MONTE, p), W, H));
      await change;
      const src = [...document.getElementById('wall').children].at(-1)?.dataset.src;
      if (src) await charge(src);
      await frame(); await frame();
      const apres = scene(W, H), gB = gros(apres, W, H);
      await montee;
      const gA = gros(avant, W, H);
      x.drawImage(gA, 0, 0);
      // Ouverture depuis le milieu, carré par carré, avec un bord irrégulier.
      const cases = [], cols = Math.ceil(W / GROS), rows = Math.ceil(H / GROS);
      let dmax = 0;
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const d = Math.hypot((k + .5) * GROS - W / 2, (r + .5) * GROS - H / 2);
        dmax = Math.max(dmax, d);
        cases.push({ k, r, d, j: Math.abs(Math.sin(k * 12.9898 + r * 78.233) * 43758.5453 % 1) });
      }
      for (const q of cases) q.o = Math.min(1, q.d / dmax * .85 + q.j * .15);
      await joue(T_OUVRE, p => {
        x.drawImage(gA, 0, 0);
        for (const q of cases) if (q.o <= p) x.drawImage(gB, q.k * GROS, q.r * GROS, GROS, GROS, q.k * GROS, q.r * GROS, GROS, GROS);
      });
      await joue(T_DESCEND, p => pixel(x, apres, pas(DESCEND, p), W, H));
    } catch (e) {
      console.error(e);
      if (!change) change = changer(); // l'animation a échoué : le mode change quand même
    } finally {
      calque.remove();
      document.body.classList.remove('fv-pixels-on');
      enCours = false;
    }
  };
})();
