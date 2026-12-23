"use client";

// Page étudiante : le choix du style et le grand tableau (photos du vrai produit), puis le bouton « Prendre ce tableau ».
import { useState, type ReactNode } from "react";
import type { Langue } from "@/lib/langue";

const STYLES = [["pixel", "Pixel"], ["glass", "Glass"], ["glow", "Glow"], ["minimal", "Minimal"]] as const;

export function TableauEtudiant({ lang, legende, alt }: { lang: Langue; legende: string; alt: string }) {
  const [style, setStyle] = useState<string>("pixel");
  return (
    <>
      <fieldset className="et-styles">
        <legend className="fz-masque">{legende}</legend>
        {STYLES.map(([id, nom]) => (
          <label key={id}>
            <input type="radio" name="et-style" value={id} checked={style === id} onChange={() => setStyle(id)} /><span>{nom}</span>
          </label>
        ))}
      </fieldset>
      <div className="et-plateau">
        {STYLES.map(([id, nom]) => (
          <picture key={id} data-on={style === id || undefined} aria-hidden={style !== id}>
            <source media="(max-width: 820px)" srcSet={`/landing/etudiant/${lang}-${id}-tel.webp`} />
            <img src={`/landing/etudiant/${lang}-${id}.webp`} alt={`${alt} ${nom}`} width={2160} height={1260}
              fetchPriority={id === "pixel" ? "high" : "low"} decoding="async" />
          </picture>
        ))}
      </div>
    </>
  );
}

/** Mène à l'inscription en retenant le style choisi : dashboard.html (lancerFunnel) pose ce tableau à la place du questionnaire. */
export function PrendreTableau({ className, children, acceder }: { className: string; children: ReactNode; acceder: string }) {
  const retenir = () => {
    const style = document.querySelector<HTMLInputElement>("input[name=et-style]:checked")?.value ?? "pixel";
    try { localStorage.setItem("renzvi:tableau", `etudiant:${style}`); } catch { /* stockage bloqué : questionnaire habituel */ }
  };
  return (
    <>
      <a data-invite="" href="/login.html" className={className} onClick={retenir}>{children}</a>
      <a data-espace="" href="/dashboard.html" className={className}>{acceder}</a>
    </>
  );
}
