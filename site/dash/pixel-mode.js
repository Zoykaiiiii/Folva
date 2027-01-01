// Changement de mode en pixels (maquette « V4 » validée par Damien le 20 déc.) :
// l'écran de départ reste net, le mode suivant s'ouvre depuis le milieu en gros carrés et devient net du centre vers les bords.
// La barre latérale reste nette par-dessus (le calque passe sous elle).
// Le navigateur ne sait pas photographier une page : les pixels du nouveau mode viennent d'un dessin approché dans un canvas
// (fond, fonds des blocs, textes, dessins). Pixelisé à 6 px ou plus, il ne se distingue pas du vrai ; une fois net, c'est le vrai écran.
(() => {
  const GROS = 48;
  // Les photos de fond sont chargées dès qu'elles s'affichent : au changement de mode, l'écran de départ se dessine sans attendre.
  const images = new Map(), pretes = new Map();
  const charge = src => {
    if (!images.has(src)) images.set(src, new Promise(ok => { const i = new Image(); i.onload = () => { pretes.set(src, i); ok(i); }; i.onerror = () => ok(null); i.src = src; }));
    return images.get(src);
  };
  const suivre = async () => {
    const couches = [...document.getElementById('wall')?.children ?? []], src = couches.at(-1)?.dataset.src;
    for (const c of couches) if (c.dataset.src) charge(c.dataset.src);
    if (src) await charge(src);
    await videoPrete(couches.at(-1), 8000);
    clearTimeout(relire); relire = setTimeout(couleurs, 600); // une fois le fond posé
  };
  let relire;
  // Une vidéo de fond n'a pas encore d'image quand le mode change : on l'attend un peu, sinon pas de couleurs à lire.
  const videoPrete = (couche, delai) => {
    const v = couche?.querySelector('video');
    return !v || v.readyState >= 2 ? null : new Promise(ok => { v.addEventListener('loadeddata', ok, { once: true }); setTimeout(ok, delai); });
  };
  // Les couleurs du fond affiché, pour la vague fondue et pour la prochaine ouverture (gardées sur l'appareil).
  // Fond illisible, comme une vidéo pas encore prête : rien, la vague en prend au hasard.
  function couleurs() {
    let p;
    try {
      const couche = posee(), src = couche?.dataset.src, video = couche?.querySelector('video');
      if ((!src || pretes.has(src)) && !(video && video.readyState < 2)) {
        const x = Object.assign(document.createElement('canvas'), { width: 64, height: 40 }).getContext('2d', { willReadFrequently: true });
        fond(x, 64, 40);
        p = window.folvaVague?.couleurs(x.getImageData(0, 0, 64, 40).data);
      }
    } catch {}
    try { if (p) localStorage.setItem('flowzvi:fond', JSON.stringify(p)); else localStorage.removeItem('flowzvi:fond'); } catch {}
    return p;
  }
  addEventListener('DOMContentLoaded', () => { const w = document.getElementById('wall'); if (w) { new MutationObserver(suivre).observe(w, { childList: true }); suivre(); } });
  // La couche du fond en place : celle qui s'en va perd sa classe « on » mais reste encore 0,8 s.
  const posee = () => [...document.getElementById('wall').children].filter(c => c.classList.contains('on')).at(-1);
  const vide = c => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);

  // Le fond (#wall) : la photo en « cover », la vidéo telle qu'elle est, sinon la couleur unie.
  function fond(x, W, H) {
    const wall = document.getElementById('wall'), couche = posee();
    x.fillStyle = getComputedStyle(wall).backgroundColor;
    x.fillRect(0, 0, W, H);
    const video = couche?.querySelector('video');
    if (video?.readyState >= 2) return couvrir(x, video, video.videoWidth, video.videoHeight, W, H);
    const src = couche?.dataset.src, img = pretes.get(src);
    if (!img) return;
    // La photo, déjà mise à la taille de l'écran une fois pour toutes : la redimensionner coûte jusqu'à 150 ms.
    const cadre = couche.dataset.cadre ?? 50, cle = `${src}|${W}x${H}|${cadre}`;
    if (!ajustees.has(cle)) {
      const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
      couvrir(c.getContext('2d'), img, img.naturalWidth, img.naturalHeight, W, H, cadre / 100);
      ajustees.set(cle, c);
    }
    x.drawImage(ajustees.get(cle), 0, 0);
  }
  const ajustees = new Map();
  function couvrir(x, img, w, h, W, H, cadre = .5) {
    const s = Math.max(W / w, H / h);
    x.drawImage(img, (W - w * s) * cadre, (H - h * s) * cadre, w * s, h * s);
  }

  // Le contenu (#app) : fonds de couleur des blocs (arrondis), textes, canvas et images, dans l'ordre du document.
  // sauf : l'élément qui s'en va, à ne pas dessiner dans l'écran d'arrivée.
  function contenu(x, W, H, app, sauf) {
    // Un élément caché est sauté avec tout ce qu'il contient.
    const parcours = document.createTreeWalker(app, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, n =>
      n === sauf ? NodeFilter.FILTER_REJECT : n.nodeType === Node.TEXT_NODE || !n.checkVisibility || n.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT);
    for (let n = parcours.nextNode(); n; n = parcours.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) {
        const t = n.data.trim(); // le texte affiché ; textContent rendrait le français (dash/anglais.js)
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

  function scene(W, H, sauf) {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
    fond(x, W, H);
    contenu(x, W, H, document.getElementById('app'), sauf);
    return c;
  }

  // Pixelise : réduit l'image (le navigateur fait la moyenne des couleurs). Chaque niveau part du précédent :
  // une seule grosse réduction (vers 6 px), les suivantes sont minuscules.
  function reduire(src, NIV, W, H) {
    let avant = src;
    return NIV.map(px => {
      const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(W / px), height: Math.ceil(H / px) });
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'medium';
      x.drawImage(avant, 0, 0, c.width, c.height);
      avant = c;
      return c;
    });
  }
  const frame = () => new Promise(requestAnimationFrame);

  // L'écran de départ, figé et net : une copie du fond et du contenu, posée par-dessus pendant que le vrai écran change dessous.
  // Les dessins (canvas) et les défilements sont recopiés ; les lecteurs intégrés (iframes) ne le sont pas, ils restent vides.
  function figer() {
    const boite = Object.assign(document.createElement('div'), { className: 'fv-fige' });
    boite.setAttribute('aria-hidden', 'true');
    boite.inert = true;
    const app = document.getElementById('app'), r = app.getBoundingClientRect();
    const fond = document.getElementById('wall').cloneNode(true), copie = app.cloneNode(true);
    // Les id restent (le style en dépend) : la copie est ajoutée en dernier, getElementById trouve toujours l'original.
    for (const f of copie.querySelectorAll('iframe')) f.replaceWith(document.createElement('div'));
    Object.assign(copie.style, { position: 'absolute', margin: '0', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
    boite.append(fond, copie);
    document.body.append(boite);
    const a = app.querySelectorAll('*'), b = copie.querySelectorAll('*');
    if (a.length === b.length) a.forEach((n, i) => {
      if (n.scrollTop || n.scrollLeft) { b[i].scrollTop = n.scrollTop; b[i].scrollLeft = n.scrollLeft; }
      if (n instanceof HTMLCanvasElement && n.width && n.height) try { b[i].getContext('2d')?.drawImage(n, 0, 0); } catch {}
    });
    return boite;
  }

  // V4 (validée par Damien le 20 déc.) : le mode suivant s'ouvre depuis le milieu en carrés de 48 px ;
  // chaque carré passe par 24, 12 et 6 px avant d'être net, donc le milieu est net pendant que les bords sont encore en pixels.
  // OUVRE = PALIER × niveaux : le dernier carré s'ouvre quand le premier devient net. La copie figée, alors toute couverte,
  // est retirée à ce moment-là, sans jamais être découpée (la redécouper à chaque image coûtait ~130 ms par image).
  const PALIER = 90, NIVEAUX = [GROS, 24, 12, 6], OUVRE = PALIER * NIVEAUX.length;
  // L'autre style (Damien, 1er janv. 2027) : une grande vague floue surgit du bas et monte jusqu'en haut. Quand elle couvre tout,
  // la copie figée s'en va ; la vague redescend et laisse le nouveau mode. Une petite toile agrandie en douceur : d'où le flou, et presque rien à dessiner.
  const BALAYAGE = 1500, NUIT = [13, 13, 14], BAS = 1.16, HAUT = -.24;
  let palette = Math.floor(Math.random() * 6); // si le fond ne se laisse pas lire
  function balayer(calque, couvert) {
    const X = calque.width = Math.ceil(innerWidth / 14), Y = calque.height = Math.ceil(innerHeight / 14), x = calque.getContext('2d'), img = x.createImageData(X, Y);
    const [vif, pale] = window.folvaVague.teinte(couleurs() ?? (palette = (palette + 1) % window.folvaVague.nombre));
    const doux = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    // La couleur selon la distance au bord de la vague : pâle au bord, vive, puis sombre au cœur.
    const tons = Array.from({ length: 101 }, (_, i) => { const d = i / 100; return d < .36 ? mix(pale, vif, doux(d / .36)) : mix(vif, mix(NUIT, vif, .2), doux((d - .36) / .64)); });
    let plein = false;
    return new Promise((ok, ko) => {
      let avant = 0, passe = 0;
      const boucle = now => {
        try {
          // Une image en retard ralentit la vague au lieu de la faire sauter.
          passe += avant && Math.min(40, Math.max(0, now - avant)); avant = now;
          const t = passe / BALAYAGE, s = passe / 1000;
          // Le bord de la vague, de BAS (sous l'écran) à HAUT (tout est couvert) : il monte vite (0 à .42), puis redescend calmement (.5 à 1).
          const k = Math.min(1, Math.max(0, (t - .5) / .5));
          const bord = t < .42 ? HAUT + (BAS - HAUT) * (1 - t / .42) ** 3 : HAUT + (BAS - HAUT) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
          for (let i = 0; i < X; i++) {
            const u = i / X, a = bord + .065 * Math.sin(u * 5.2 + s * 2.4) + .032 * Math.sin(u * 9.6 - s * 1.9);
            for (let y = 0; y < Y; y++) {
              const d = (y + .5) / Y - a, q = (y * X + i) * 4, c = tons[Math.round(Math.min(1, Math.max(0, d / .62)) * 100)];
              img.data[q] = c[0]; img.data[q + 1] = c[1]; img.data[q + 2] = c[2]; img.data[q + 3] = 255 * doux(d / .075);
            }
          }
          x.putImageData(img, 0, 0);
          if (!plein && t >= .42) { plein = true; couvert(); }
          t < 1 ? requestAnimationFrame(boucle) : ok();
        } catch (e) { ko(e); }
      };
      requestAnimationFrame(boucle);
    });
  }
  let enCours = false;
  // changer() fait le vrai changement de mode (et peut rendre une promesse : la page est prête quand elle se résout).
  // depart (facultatif) : l'élément affiché à remplacer (le funnel), à la place de la copie figée de l'écran ; il est retiré à la fin.
  window.folvaPixelMode = async (changer, depart) => {
    if (enCours || matchMedia('(prefers-reduced-motion: reduce)').matches) return changer();
    enCours = true;
    const fondu = !depart && window.folvaVague?.style() === 'fondu';
    const W = innerWidth, H = innerHeight;
    const calque = Object.assign(document.createElement('canvas'), { width: W, height: H, className: 'fv-pixels' });
    calque.setAttribute('aria-hidden', 'true');
    const x = calque.getContext('2d');
    let change = null, fige = null;
    // Avant la copie : deux écrans de cartes floutées l'un sur l'autre, c'était le plus gros à-coup.
    document.body.classList.add('en-mouvement');
    try {
      fige = depart ? Object.assign(depart, { inert: true }) : figer();
      document.body.append(calque);
      // Le vrai changement se fait tout de suite, sous la copie : le mode est à jour même si l'animation est coupée.
      // Sans fondu du fond ni arrivée des widgets, sinon on dessinerait un écran à moitié posé.
      document.body.classList.add('fv-pixels-on');
      change = Promise.resolve(changer());
      await change;
      // Les glissements de la vue Pages (Web Animations) vont directement à la fin : le vrai écran est posé quand il se dévoile.
      const app = document.getElementById('app');
      for (const anim of document.getAnimations()) if (app.contains(anim.effect?.target) && !depart?.contains(anim.effect.target)) try { anim.finish(); } catch {}
      const src = [...document.getElementById('wall').children].at(-1)?.dataset.src;
      if (src) await charge(src);
      if (fondu) await videoPrete([...document.getElementById('wall').children].at(-1), 500);
      await frame(); await frame();
      if (fondu) return await balayer(calque, () => fige.remove());
      const apres = scene(W, H, depart);
      const petits = reduire(apres, [...NIVEAUX].reverse(), W, H).reverse(); // 48, 24, 12, 6
      if (depart) depart.style.zIndex = '38'; // sous le calque de pixels, comme la copie figée ; au dernier moment, pour que la barre n'arrive pas avant
      x.imageSmoothingEnabled = false;
      // Ordre d'ouverture : distance au centre, un peu de hasard pour que le bord reste « pixel ».
      const cases = [], cols = Math.ceil(W / GROS), rows = Math.ceil(H / GROS);
      let dmax = 0;
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const d = Math.hypot((k + .5) * GROS - W / 2, (r + .5) * GROS - H / 2);
        dmax = Math.max(dmax, d);
        cases.push({ k, r, d, j: Math.abs(Math.sin(k * 12.9898 + r * 78.233) * 43758.5453 % 1) });
      }
      for (const q of cases) q.o = Math.min(1, q.d / dmax * .85 + q.j * .15);
      const fin = OUVRE + PALIER * NIVEAUX.length;
      await new Promise((ok, ko) => {
        const t0 = performance.now();
        const boucle = now => {
          try {
            const t = Math.max(0, now - t0);
            x.clearRect(0, 0, W, H);
            for (const q of cases) {
              const u = t - q.o * OUVRE;
              if (u < 0) continue;
              const X = q.k * GROS, Y = q.r * GROS;
              const n = Math.floor(u / PALIER);
              const px = NIVEAUX[n];
              if (px) x.drawImage(petits[n], X / px, Y / px, GROS / px, GROS / px, X, Y, GROS, GROS); // sinon : net, le vrai écran se voit
            }
            if (t >= OUVRE && fige.isConnected) fige.remove();
            t < fin + OUVRE * .15 ? requestAnimationFrame(boucle) : ok();
          } catch (e) { ko(e); }
        };
        requestAnimationFrame(boucle);
      });
    } catch (e) {
      console.error(e);
      if (!change) change = changer(); // l'animation a échoué : le mode change quand même
    } finally {
      calque.remove();
      fige?.remove();
      // Sinon l'arrivée des widgets, retenue pendant la transition, se jouerait à la fin.
      for (const b of document.querySelectorAll('#app .widget.arrive')) b.classList.remove('arrive');
      document.body.classList.remove('fv-pixels-on', 'en-mouvement');
      enCours = false;
    }
  };
})();
