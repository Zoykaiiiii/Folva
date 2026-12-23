// Fond des panneaux de l'accueil : une couleur (ou un fond peint), des pixels blancs qui bougent près des bords,
// et un changement de fond qui part du centre, case par case, en 0,9 s. Dessiné à ~20 images/s, seulement à l'écran.
export const COULEURS = { widgets: "#2f5bea", study: "#0f7a55", focus: "#e4572e" };
const DUREE = 0.9;

/** `fond` rend une couleur, ou « mur-<style> » pour un fond peint de site/landing/tour/. Rend la fonction d'arrêt. */
export function lancer(cv: HTMLCanvasElement, cs: number, fond: () => string, graine: number) {
  const g = cv.getContext("2d")!, calme = matchMedia("(prefers-reduced-motion: reduce)");
  let L = 0, H = 0, X = 0, Y = 0, hasard = new Float32Array(0), murs: Record<string, CanvasPattern> = {};
  const photos: Record<string, HTMLImageElement> = {};
  let de = fond(), vers = de, t0 = -9, image = 0, avant = 0, vu = false, refaire = true;

  const plein = (k: string): string | CanvasPattern => {
    if (!k.startsWith("mur-")) return k;
    if (murs[k]) return murs[k];
    const im = photos[k];
    if (!im?.complete || !im.naturalWidth) return "#1b1b20";
    const q = document.createElement("canvas"); q.width = L * 1.5; q.height = H * 1.5;
    const z = Math.max(q.width / im.naturalWidth, q.height / im.naturalHeight), l = im.naturalWidth * z, h = im.naturalHeight * z;
    q.getContext("2d")!.drawImage(im, (q.width - l) / 2, (q.height - h) / 2, l, h);
    const motif = g.createPattern(q, "no-repeat")!;
    motif.setTransform(new DOMMatrix().scale(1 / 1.5));
    return (murs[k] = motif);
  };
  // Les fonds peints se chargent quand le canvas arrive à l'écran, avant qu'on en ait besoin.
  const charger = () => {
    for (const t of ["glass", "minimal", "glow", "pixel"]) {
      const im = (photos[`mur-${t}`] ??= new Image());
      if (!im.src) { im.onload = () => { refaire = true; }; im.src = `/landing/tour/mur-${t}.webp`; }
    }
  };
  const dessin = (ms: number) => {
    const s = ms / 1000, p = (s - t0) / DUREE, change = p < 1.3;
    g.fillStyle = plein(change ? de : vers); g.fillRect(0, 0, L, H);
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
      const u = (x + 0.5) / X * 2 - 1, v = (y + 0.5) / Y * 2 - 1, r = hasard[y * X + x];
      const front = p * 1.25 - Math.hypot(u, v) / 1.42 - r * 0.22;
      if (change && front > 0) { g.fillStyle = plein(vers); g.fillRect(x * cs, y * cs, cs + 0.5, cs + 0.5); }
      const bord = L < 500 ? Math.abs(v) * 0.96 : Math.max(Math.abs(u), Math.abs(v) * 1.04);
      let k = 0;
      if (change && front > 0 && front < 0.12) k = 1;
      else if (bord >= 0.72) {
        const n = Math.sin(x * 0.37 + graine + s * 0.55 + Math.sin(y * 0.29 + graine * 2 - s * 0.33) * 1.9)
          + Math.sin(y * 0.43 - s * 0.42 + Math.sin(x * 0.23 + graine * 3 + s * 0.27) * 2.1) + (r - 0.5) * 0.9;
        k = n > 1.8 ? 1 : n > 1.6 ? 0.6 : n > 1.45 ? 0.28 : 0;
      }
      if (!k) continue;
      g.globalAlpha = k; g.fillStyle = "#fff";
      g.fillRect(x * cs + 1.5, y * cs + 1.5, cs - 3, cs - 3); g.globalAlpha = 1;
    }
  };
  const pas = (ms: number) => {
    image = vu ? requestAnimationFrame(pas) : 0;
    if (!L || ms - avant < 48) return;
    const c = fond();
    if (c !== vers) { de = vers; vers = c; t0 = calme.matches ? -9 : ms / 1000; refaire = true; }
    if (calme.matches && !refaire) return;
    avant = ms; refaire = false;
    dessin(calme.matches ? 4000 : ms);
  };
  const taille = new ResizeObserver(() => {
    L = cv.clientWidth; H = cv.clientHeight; if (!L) return;
    X = Math.ceil(L / cs); Y = Math.ceil(H / cs);
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = L * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    hasard = Float32Array.from({ length: X * Y }, () => Math.random()); murs = {};
    dessin(4000);
  });
  const vue = new IntersectionObserver((es) => {
    vu = es[es.length - 1].isIntersecting;
    if (!vu) return;
    if (cv.dataset.murs !== undefined) charger();
    if (!image) image = requestAnimationFrame(pas);
  }, { rootMargin: "200px" });
  taille.observe(cv); vue.observe(cv);
  return () => { taille.disconnect(); vue.disconnect(); cancelAnimationFrame(image); };
}
