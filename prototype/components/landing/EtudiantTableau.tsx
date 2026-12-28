"use client";

// Page étudiante : le choix du style et le grand tableau (photos du vrai produit), puis le bouton « Prendre ce tableau ».
// Le style change tout seul toutes les 3,2 s jusqu'au premier choix ; Pixel passe en dernier (Damien, 24 déc. 2026 : trop de pixels à l'arrivée, et rien ne bougeait).
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Langue } from "@/lib/langue";

const STYLES = [["glass", "Classic"], ["minimal", "Minimal"], ["glow", "Glow"], ["pixel", "Pixel"]] as const;

export function TableauEtudiant({ lang, legende, alt }: { lang: Langue; legende: string; alt: string }) {
  const [style, setStyle] = useState<string>("glass"), choisi = useRef(false), plateau = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let vu = false;
    const vue = new IntersectionObserver((es) => { vu = es[es.length - 1].isIntersecting; });
    vue.observe(plateau.current!);
    const tour = setInterval(() => {
      const images = plateau.current?.querySelectorAll("img") ?? [];
      if (!vu || choisi.current || [...images].some((i) => !i.complete)) return; // jamais vers une photo pas encore arrivée
      setStyle((x) => STYLES[(STYLES.findIndex(([id]) => id === x) + 1) % STYLES.length][0]);
    }, 3200);
    return () => { vue.disconnect(); clearInterval(tour); };
  }, []);

  return (
    <>
      <fieldset className="et-styles">
        <legend className="fz-masque">{legende}</legend>
        {STYLES.map(([id, nom]) => (
          <label key={id}>
            <input type="radio" name="et-style" value={id} checked={style === id} onChange={() => { choisi.current = true; setStyle(id); }} onClick={() => { choisi.current = true; }} /><span>{nom}</span>
          </label>
        ))}
      </fieldset>
      <div className="et-plateau" ref={plateau}>
        {STYLES.map(([id, nom]) => (
          <picture key={id} data-on={style === id || undefined} aria-hidden={style !== id}>
            <source media="(max-width: 820px)" srcSet={`/landing/etudiant/${lang}-${id}-tel.webp`} />
            <img src={`/landing/etudiant/${lang}-${id}.webp`} alt={`${alt} ${nom}`} width={2160} height={1260}
              fetchPriority={id === "glass" ? "high" : "low"} decoding="async" />
          </picture>
        ))}
      </div>
    </>
  );
}

/** Mène à l'inscription en retenant le style choisi : dashboard.html (lancerFunnel) pose ce tableau à la place du questionnaire. */
export function PrendreTableau({ className, children, acceder }: { className: string; children: ReactNode; acceder: string }) {
  const retenir = () => {
    const style = document.querySelector<HTMLInputElement>("input[name=et-style]:checked")?.value ?? "glass";
    try { localStorage.setItem("renzvi:tableau", `etudiant:${style}`); } catch { /* stockage bloqué : questionnaire habituel */ }
  };
  return (
    <>
      <a data-invite="" href="/login.html" className={className} onClick={retenir}>{children}</a>
      <a data-espace="" href="/dashboard.html" className={className}>{acceder}</a>
    </>
  );
}
