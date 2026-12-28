// Fond des panneaux de l'accueil : une couleur (ou un fond peint), des pixels blancs qui bougent près des bords,
// et un changement de fond qui part du centre, case par case, en 0,9 s. Dessiné à ~30 images/s, seulement à l'écran.
export const COULEURS = { widgets: "#2f5bea", study: "#0f7a55", focus: "#e4572e" };
const DUREE = 0.9;

/** `fond` rend une couleur, ou « mur-<style> » pour un fond peint de site/landing/tour/. Rend la fonction d'arrêt. */
export function lancer(cv: HTMLCanvasElement, cs: number, fond: () => string, graine: number) {
  const g = cv.getContext("2d")!, calme = matchMedia("(prefers-reduced-motion: reduce)");
  let L = 0, H = 0, X = 0, Y = 0, hasard = new Float32Array(0), murs: Record<string, HTMLCanvasElement> = {};
  const photos: Record<string, HTMLImageElement> = {};
  let de = fond(), vers = de, t0 = -9, image = 0, avant = 0, vu = false, refaire = true;
  // Un pixel par case : les cases déjà passées au nouveau fond. `calque` y découpe ce fond.
  const masque = document.createElement("canvas"), m = masque.getContext("2d")!;
  const calque = document.createElement("canvas"), q = calque.getContext("2d")!;

  const prete = (k: string) => !k.startsWith("mur-") || !!(photos[k]?.complete && photos[k].naturalWidth);
  // Peint tout le canvas, en vrais pixels de l'écran. Sans createPattern ni échelle de motif : cause supposée, pas prouvée, du fond peint sur un quart du panneau.
  const peindre = (c: CanvasRenderingContext2D, k: string) => {
    const l = cv.width, h = cv.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (!k.startsWith("mur-") || !prete(k)) { c.fillStyle = k.startsWith("mur-") ? "#1b1b20" : k; c.fillRect(0, 0, l, h); return; }
    if (!murs[k]) {
      const im = photos[k], mur = (murs[k] = document.createElement("canvas")), z = Math.max(l / im.naturalWidth, h / im.naturalHeight);
      mur.width = l; mur.height = h;
      mur.getContext("2d")!.drawImage(im, (l - im.naturalWidth * z) / 2, (h - im.naturalHeight * z) / 2, im.naturalWidth * z, im.naturalHeight * z);
    }
    c.drawImage(murs[k], 0, 0);
  };
  // Les fonds peints se chargent quand le canvas arrive à l'écran, avant qu'on en ait besoin.
  const charger = () => {
    for (const t of ["glass", "minimal", "glow", "pixel"]) {
      const im = (photos[`mur-${t}`] ??= new Image());
      if (!im.src) { im.onload = () => { refaire = true; }; im.src = `/landing/tour/mur-${t}.webp`; }
    }
  };
  const avance = (x: number, y: number, p: number) => p * 1.25 - Math.hypot((x + 0.5) / X * 2 - 1, (y + 0.5) / Y * 2 - 1) / 1.42 - hasard[y * X + x] * 0.22;
  const dessin = (ms: number) => {
    const s = ms / 1000, p = (s - t0) / DUREE, change = p < 1.3;
    const dpr = cv.width / L;
    peindre(g, change ? de : vers);
    if (change && p > 0) {
      m.clearRect(0, 0, X, Y); m.fillStyle = "#000";
      for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (avance(x, y, p) > 0) m.fillRect(x, y, 1, 1);
      q.globalCompositeOperation = "copy"; q.imageSmoothingEnabled = false;
      q.setTransform(dpr, 0, 0, dpr, 0, 0); q.drawImage(masque, 0, 0, X * cs, Y * cs);
      q.globalCompositeOperation = "source-in"; peindre(q, vers);
      g.drawImage(calque, 0, 0);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#fff";
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
      const u = (x + 0.5) / X * 2 - 1, v = (y + 0.5) / Y * 2 - 1, r = hasard[y * X + x];
      const front = change ? avance(x, y, p) : 0;
      const bord = L < 500 ? Math.abs(v) * 0.96 : Math.max(Math.abs(u), Math.abs(v) * 1.04);
      let k = 0;
      if (change && front > 0 && front < 0.12) k = 1;
      else if (bord >= 0.72) {
        const n = Math.sin(x * 0.37 + graine + s * 0.55 + Math.sin(y * 0.29 + graine * 2 - s * 0.33) * 1.9)
          + Math.sin(y * 0.43 - s * 0.42 + Math.sin(x * 0.23 + graine * 3 + s * 0.27) * 2.1) + (r - 0.5) * 0.9;
        k = n > 1.8 ? 1 : n > 1.6 ? 0.6 : n > 1.45 ? 0.28 : 0;
      }
      if (!k) continue;
      g.globalAlpha = k;
      g.fillRect(x * cs + 1.5, y * cs + 1.5, cs - 3, cs - 3); g.globalAlpha = 1;
    }
  };
  const pas = (ms: number) => {
    image = vu ? requestAnimationFrame(pas) : 0;
    if (!L || ms - avant < 30) return;
    const c = fond();
    if (c !== vers && prete(c)) { // le nouveau fond attend sa photo : jamais de panneau à moitié peint
      de = vers; vers = c; t0 = calme.matches ? -9 : ms / 1000; refaire = true; }
    if (calme.matches && !refaire) return;
    avant = ms; refaire = false;
    dessin(calme.matches ? 4000 : ms);
  };
  const taille = new ResizeObserver(() => {
    L = cv.clientWidth; H = cv.clientHeight; if (!L) return;
    X = Math.ceil(L / cs); Y = Math.ceil(H / cs);
    const dpr = Math.min(2, devicePixelRatio || 1);
    calque.width = cv.width = Math.round(L * dpr); calque.height = cv.height = Math.round(H * dpr); masque.width = X; masque.height = Y;
    hasard = Float32Array.from({ length: X * Y }, () => Math.random()); murs = {};
    dessin(4000);
  });
  const vue = new IntersectionObserver((es) => {
    vu = es[es.length - 1].isIntersecting;
    if (!vu) return;
    if (cv.dataset.murs !== undefined) charger();
    if (!image) image = requestAnimationFrame(pas);
  }, { rootMargin: "800px" });
  taille.observe(cv); vue.observe(cv);
  return () => { taille.disconnect(); vue.disconnect(); cancelAnimationFrame(image); };
}
