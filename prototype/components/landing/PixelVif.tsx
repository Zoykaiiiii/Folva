"use client";

import { useEffect, useRef } from "react";

// Bande de pixels entre une partie claire et la partie noire : une vague de pixels noirs qui monte et descend sans arrêt.
// Chaque case a son seuil ; elle s'allume quand la vague la dépasse. Canvas à ~30 images/s, seulement à l'écran ; mouvement réduit : image fixe.
const CASE = 12, RANGS = 12;

/** sens « noir » : le noir est en bas ; « retour » : le noir est en haut. */
export default function PixelVif({ sens }: { sens: "noir" | "retour" }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d")!;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let largeur = 0, cols = 0, seuils = new Float32Array(0), visible = false, image = 0, avant = 0;

    const dessiner = (t: number) => {
      const s = t / 1000;
      ctx.clearRect(0, 0, largeur, RANGS * CASE);
      for (let x = 0; x < cols; x++) {
        const vague = 0.5 + 0.2 * Math.sin(x * 0.075 + s * 0.9) + 0.13 * Math.sin(x * 0.19 - s * 1.3) + 0.06 * Math.sin(x * 0.47 + s * 2.1);
        for (let y = 0; y < RANGS; y++) {
          const fond = (y + 1) / RANGS; // 1 = contre la partie noire
          const k = fond === 1 ? 1 : Math.min(1, Math.max(0, (fond - vague + seuils[y * cols + x]) * 6));
          if (!k) continue;
          // Un pixel isolé garde un jour autour de lui ; la dernière rangée touche le noir sans trait.
          const c = fond === 1 ? CASE : 10 * k, rang = sens === "noir" ? y : RANGS - 1 - y;
          ctx.fillRect(x * CASE + (CASE - c) / 2, rang * CASE + (CASE - c) / 2, c, c);
        }
      }
    };
    const preparer = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      largeur = canvas.clientWidth; cols = Math.ceil(largeur / CASE);
      canvas.width = Math.round(largeur * dpr); canvas.height = RANGS * CASE * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seuils = Float32Array.from({ length: cols * RANGS }, () => (Math.random() - 0.5) * 0.5);
      dessiner(performance.now());
    };
    const pas = (t: number) => {
      image = 0;
      if (!visible) return;
      if (t - avant > 30) { avant = t; dessiner(t); }
      image = requestAnimationFrame(pas);
    };
    const vue = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !calme && !image) image = requestAnimationFrame(pas);
    });
    const taille = new ResizeObserver(preparer);
    vue.observe(canvas); taille.observe(canvas);
    return () => { vue.disconnect(); taille.disconnect(); cancelAnimationFrame(image); };
  }, [sens]);

  return <canvas ref={ref} className={`px-bande px-bande-${sens}`} aria-hidden="true" />;
}
