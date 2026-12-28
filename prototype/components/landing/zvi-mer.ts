// La mer de pixels de la partie Zvi : une case = un pixel de canvas, agrandi par le navigateur (presque rien à dessiner).
// Du plus foncé au plus clair ; la dernière couleur est l'accent. Mêmes palettes que site/dash/vague.js.
export const PALETTES = [
  ["#071a3a", "#0c2f66", "#13509f", "#2280d3", "#56b0ea", "#a9dbf3", "#f7b83d"], // 0 Lagune
  ["#220808", "#520f0d", "#921c13", "#d13a19", "#f26d2d", "#f9a951", "#f8dfb8"], // 1 Braise
  ["#1b1145", "#3d1f80", "#7430b4", "#bb3fa3", "#ee5c7c", "#ff8d60", "#ffc987"], // 2 Crépuscule
  ["#052a21", "#094b3b", "#0e7557", "#1ba273", "#55cf92", "#b0eec8", "#ffd43b"], // 3 Menthe
  ["#0a0a14", "#14153f", "#1f2391", "#2f43ee", "#6484ff", "#b3c4ff", "#ff6a3d"], // 4 Électrique
  ["#4a0d2e", "#7d1546", "#b82463", "#e8488a", "#f98ab4", "#fdc4d8", "#ffb35c"], // 5 Rose (funnel)
  ["#4a2a00", "#8a4b00", "#cf7a00", "#f5a81c", "#ffcb4d", "#ffe8a6", "#ff7a4d"], // 6 Soleil (funnel)
  ["#04282c", "#07474d", "#0b7078", "#14a3a6", "#5ccfc9", "#b4ebe4", "#ff8a5c"], // 7 Turquoise (funnel)
].map((p) => p.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))));

export const borne = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
export const mix = (a: number, b: number, q: number) => a + (b - a) * q;
export const doux = (q: number) => q * q * (3 - 2 * q);
export const freine = (q: number) => 1 - (1 - q) ** 3;

/** La houle seule, en cases, à la colonne u. */
export const houle = (u: number, t: number) => Math.sin(u * 0.13 + t * 0.9) * 1.5 + Math.sin(u * 0.29 - t * 1.25) * 0.8 + Math.sin(u * 0.06 - t * 0.5) * 1.6;

export function creerMer(cv: HTMLCanvasElement) {
  const g = cv.getContext("2d")!;
  let X = 0, Y = 0, cs = 1, img: ImageData, bruit: Float32Array, etat: Float32Array, lignes: Float32Array;
  return {
    /** l, h : taille à couvrir en px ; c : côté d'une case. */
    taille(l: number, h: number, c: number) {
      cs = c; X = Math.ceil(l / c); Y = Math.ceil(h / c);
      cv.width = X; cv.height = Y; cv.style.width = `${X * c}px`; cv.style.height = `${Y * c}px`;
      img = g.createImageData(X, Y);
      bruit = Float32Array.from({ length: X * Y }, () => Math.random());
      etat = new Float32Array(X * Y * 3).fill(-1); lignes = new Float32Array(Y);
    },
    /** crete(x) : hauteur de l'eau en px depuis le bas. melange : 0 = palette a, 1 = palette b. fond : le dessous se dissout aussi. */
    peindre(t: number, dt: number, crete: (x: number) => number, a: number, b = a, melange = 0, fond = false) {
      if (!X) return;
      const d = img.data, A = PALETTES[a], B = PALETTES[b], f = 1 - Math.exp(-dt / 0.11);
      // Ce qui ne dépend que de la ligne ou de la colonne est calculé une fois : deux fois moins de sinus par case.
      for (let y = 0; y < Y; y++) lignes[y] = Math.sin(y * 0.14 - t * 0.35) * 1.7;
      for (let x = 0; x < X; x++) {
        const c = crete((x + 0.5) * cs), dessous = fond ? 2.6 + houle(x + 40, -t) * 0.6 : 0;
        const col = x * 0.17 + t * 0.5, onde = Math.sin(x * 0.11 + t * 0.28) * 1.9 - t * 0.42;
        const debut = Math.max(0, Math.floor(Y - c / cs - 4)); // au-dessus de l'eau : rien à calculer
        for (let y = 0; y < Math.min(debut, Y); y++) { const n = y * X + x; if (d[n * 4 + 3]) { d[n * 4 + 3] = 0; etat[n * 3] = -1; } }
        for (let y = debut; y < Y; y++) {
          const n = y * X + x, j = n * 4, z = n * 3, r = bruit[n];
          let prof = (c - (Y - y - 0.5) * cs) / cs; // en cases sous la crête
          if (fond) prof = Math.min(prof, Y - y - dessous);
          if (prof < 1.6 && r >= borne(prof, -2.2, 1.6)) { d[j + 3] = 0; etat[z] = -1; continue; }
          const v = Math.sin(col + lignes[y]) + Math.sin(y * 0.16 + onde) + (r - 0.5) * 0.35;
          const q = prof < 1.2 && r > 0.86 ? 6 : Math.min(6, Math.max(0, (v + 2) / 4 * 4.6 + Math.max(0, 1.9 - prof * 0.22)));
          const pal = r < melange ? B : A, bas = Math.floor(q), m = doux(borne(q - bas, 0.5, 1)), neuf = etat[z] < 0;
          for (let k = 0; k < 3; k++) {
            const but = mix(pal[bas][k], pal[Math.min(6, bas + 1)][k], m);
            etat[z + k] = neuf ? but : etat[z + k] + (but - etat[z + k]) * f;
            d[j + k] = etat[z + k];
          }
          d[j + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    },
  };
}

/** Appelle image(secondes, écart) à chaque image tant que `el` est à l'écran. Mouvement réduit : une seule image. */
export function animer(el: Element, image: (t: number, dt: number) => void) {
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let demande = 0, avant = 0;
  const pas = (ms: number) => {
    demande = requestAnimationFrame(pas);
    const dt = avant ? Math.min(0.1, Math.max(0, (ms - avant) / 1000)) : 0.016;
    avant = ms;
    image(ms / 1000, dt);
  };
  const vue = new IntersectionObserver((es) => {
    const vu = es[es.length - 1].isIntersecting;
    if (calme) { if (vu) image(1, 1); return; }
    if (vu && !demande) { avant = 0; demande = requestAnimationFrame(pas); }
    if (!vu && demande) { cancelAnimationFrame(demande); demande = 0; }
  });
  vue.observe(el);
  return () => { vue.disconnect(); cancelAnimationFrame(demande); };
}
