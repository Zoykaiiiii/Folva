"use client";

import { useEffect, useRef } from "react";

// Fond du pied de page en pixels : une grille de petits carrés qui scintillent, et « Folva » en très gros, dessiné en pixels.
// Canvas, ~24 images/s seulement quand le pied de page est visible ; mouvement réduit : image fixe. Couleur = --ink de .fz.
// Taille d'un pixel (plus petite sur téléphone pour garder le mot lisible) et espace entre deux.
const cote = (largeur: number) => largeur < 600 ? 5 : 8, JEU = 2;

export default function PixelFond() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d")!;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let CASE = 8, largeur = 0, hauteur = 0, cols = 0, rangs = 0, mot = new Uint8Array(0), eclat = new Float32Array(0);
    let couleur = "#fff", visible = false, image = 0, avant = 0;

    const preparer = () => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (!r.width || !r.height) return; // pas encore de place : ResizeObserver rappelle
      largeur = r.width; hauteur = r.height; CASE = cote(largeur);
      canvas.width = Math.round(largeur * dpr); canvas.height = Math.round(hauteur * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(largeur / CASE); rangs = Math.ceil(hauteur / CASE);
      couleur = getComputedStyle(canvas).getPropertyValue("--ink").trim() || "#fff";
      // « Folva » dessiné en petit hors écran, puis lu case par case : 1 = pixel du mot.
      const off = document.createElement("canvas"); off.width = cols; off.height = rangs;
      const o = off.getContext("2d")!;
      // Le mot prend 92 % de la largeur, sans dépasser la hauteur.
      const police = getComputedStyle(canvas).fontFamily;
      o.font = `600 100px ${police}`;
      const taille = Math.min((cols * 0.92 * 100) / o.measureText("Folva").width, rangs * 1.05);
      o.font = `600 ${taille}px ${police}`;
      o.textAlign = "center"; o.textBaseline = "alphabetic";
      o.fillText("Folva", cols / 2, rangs - Math.max(2, rangs * 0.08));
      const d = o.getImageData(0, 0, cols, rangs).data;
      mot = new Uint8Array(cols * rangs);
      for (let i = 0; i < mot.length; i++) mot[i] = d[i * 4 + 3] > 110 ? 1 : 0;
      eclat = new Float32Array(cols * rangs);
      for (let i = 0; i < eclat.length; i++) eclat[i] = Math.random();
    };

    const dessiner = () => {
      ctx.clearRect(0, 0, largeur, hauteur);
      ctx.fillStyle = couleur;
      for (let y = 0; y < rangs; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        // Le mot est net ; autour, une poussière de pixels plus dense vers le bas.
        const a = mot[i] ? 0.55 + 0.45 * eclat[i] : eclat[i] > 0.985 - (y / rangs) * 0.05 ? 0.12 + 0.25 * eclat[i] : 0;
        if (!a) continue;
        ctx.globalAlpha = a;
        ctx.fillRect(x * CASE, y * CASE, CASE - JEU, CASE - JEU);
      }
      ctx.globalAlpha = 1;
    };

    const pas = (t: number) => {
      image = 0;
      if (!visible) return;
      if (t - avant > 42) {
        avant = t;
        // Quelques pixels changent d'éclat à chaque image : scintillement léger.
        for (let k = 0; k < eclat.length * 0.02; k++) eclat[(Math.random() * eclat.length) | 0] = Math.random();
        dessiner();
      }
      image = requestAnimationFrame(pas);
    };

    preparer(); dessiner();
    // La police du mot (Mona Sans) arrive après coup : redessiner une fois chargée.
    document.fonts?.ready.then(() => { preparer(); dessiner(); });
    const vue = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !calme && !image) image = requestAnimationFrame(pas);
    });
    vue.observe(canvas);
    const taille = new ResizeObserver(() => { preparer(); dessiner(); });
    taille.observe(canvas);
    const theme = matchMedia("(prefers-color-scheme: dark)");
    const recolorer = () => { couleur = getComputedStyle(canvas).getPropertyValue("--ink").trim() || couleur; dessiner(); };
    theme.addEventListener("change", recolorer);
    return () => { vue.disconnect(); taille.disconnect(); theme.removeEventListener("change", recolorer); cancelAnimationFrame(image); };
  }, []);

  return <canvas ref={ref} className="pied-pixels" aria-hidden="true" />;
}
