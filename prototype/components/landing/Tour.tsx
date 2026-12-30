"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Langue } from "@/lib/langue";
import { COULEURS, lancer } from "./tour-pixels";
import "./tour.css";

// Deuxième partie de l'accueil (canvas « Landing : les 4 images », série D, choisie par Damien le 23 déc. 2026).
// PC : une liste et un seul grand panneau dont le fond change pixel par pixel. Téléphone : quatre panneaux l'un sous l'autre.
// Les widgets sont des photos des vrais widgets : site/landing/tour/ en français, site/landing/tour/en/ en anglais (outils/photos-accueil-en.cjs).
const Dossier = createContext("/landing/tour/");
type Etape = { id: "widgets" | "study" | "focus" | "perso"; titre: string; texte: string; alt: string };
const STYLES = [["glass", "Classic"], ["minimal", "Minimal"], ["glow", "Glow"], ["pixel", "Pixel"]] as const;

/** Tailles en pixels de la maquette ; tour.css les réduit à la largeur du panneau. */
const cote = (l: number, h: number, x?: number, y?: number) => ({ "--l": l, "--h": h, "--x": x, "--y": y }) as CSSProperties;

/** Un widget ; `puis` : son état d'après, qui apparaît par-dessus. `pc` : trop petit pour le téléphone, donc absent. */
function W({ nom, puis, l, h, x, y, rayon = 28, flotte, pc, className = "" }:
  { nom: string; puis?: string; l: number; h: number; x?: number; y?: number; rayon?: number; flotte?: number; pc?: boolean; className?: string }) {
  const dossier = useContext(Dossier);
  const photo = (n: string, c?: string) => <img className={c} src={`${dossier}${n}.webp`} alt="" loading="lazy" />;
  return (
    <div className={`tw ${flotte === undefined ? "" : "tw-flotte"} ${pc ? "tw-pc" : ""} ${className}`} style={{ ...cote(l, h, x, y), "--r": rayon, "--d": `-${flotte ?? 0}s` } as CSSProperties}>
      {photo(nom)}{puis && photo(puis, "tw-apres")}
    </div>
  );
}

export function Pixels({ fond, taille, graine, murs, className }: { fond: () => string; taille: number; graine: number; murs?: boolean; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null), lire = useRef(fond);
  useEffect(() => { lire.current = fond; });
  useEffect(() => lancer(ref.current!, taille, () => lire.current(), graine), [taille, graine]);
  return <canvas ref={ref} className={className} data-murs={murs ? "" : undefined} aria-hidden="true" />;
}

export default function Tour({ lang, etapes, choixStyle }: { lang: Langue; etapes: readonly Etape[]; choixStyle: string }) {
  const [actif, setActif] = useState(0), [style, setStyle] = useState(0);
  const piste = useRef<HTMLDivElement>(null), boite = useRef<HTMLDivElement>(null), choisi = useRef(false);

  // PC : la section reste bloquée à l'écran (sticky) pendant que la piste défile ; un quart de piste par panneau.
  const course = () => {
    const p = piste.current!, b = boite.current!, haut = parseFloat(getComputedStyle(b).top) || 0;
    return { debut: p.getBoundingClientRect().top + scrollY - haut, long: p.offsetHeight - b.offsetHeight };
  };
  useEffect(() => {
    let prevu = 0;
    const lire = () => {
      prevu = 0;
      const { debut, long } = course();
      if (long > 100) setActif(Math.min(3, Math.max(0, Math.floor((scrollY - debut) / long * 4))));
    };
    const suivre = () => { prevu ||= requestAnimationFrame(lire); };
    addEventListener("scroll", suivre, { passive: true }); addEventListener("resize", suivre);
    suivre();
    return () => { removeEventListener("scroll", suivre); removeEventListener("resize", suivre); cancelAnimationFrame(prevu); };
  }, []);
  // Un clic va au milieu du quart choisi : la section est bloquée, donc rien d'autre ne bouge. Écran trop bas : simple changement.
  const aller = (i: number) => {
    const { debut, long } = course();
    if (long > 100) scrollTo({ top: debut + long * (i + 0.5) / 4, behavior: "instant" });
    setActif(i);
  };

  // Toutes les photos d'avance, avant d'arriver sur la section : un panneau ne s'ouvre jamais sur des widgets vides.
  useEffect(() => {
    const vue = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      vue.disconnect();
      for (const im of piste.current!.querySelectorAll("img")) { im.loading = "eager"; im.decode?.().catch(() => {}); }
    }, { rootMargin: "1500px" });
    vue.observe(piste.current!);
    return () => vue.disconnect();
  }, []);

  // Le style change seul tant que la section est à l'écran et que personne n'a choisi.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let vu = false;
    const vue = new IntersectionObserver((es) => { for (const e of es) vu = e.isIntersecting; });
    vue.observe(boite.current!);
    const b = setInterval(() => { if (vu && !choisi.current) setStyle((i) => (i + 1) % 4); }, 2600);
    return () => { vue.disconnect(); clearInterval(b); };
  }, []);

  const fondDe = (id: Etape["id"]) => id === "perso" ? `mur-${STYLES[style][0]}` : COULEURS[id];
  const cartes: Record<Etape["id"], ReactNode> = {
    widgets: <>
      <W nom="minimala-objectif" puis="minimalb-objectif" l={542} h={237} rayon={30} />
      <svg className="tw-main" aria-hidden="true" viewBox="0 0 22 25"><path d="M2 1.5v18l4.6-4.3 2.9 7.2 3.6-1.5-2.9-7h6.3z" fill="#fff" stroke="#111113" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    </>,
    study: <>
      <W nom="s-glow-cahier" l={542} h={364} flotte={0} />
      <W nom="s-glass-notes" l={263} h={364} flotte={1.2} pc />
      <div className="tw-duo">
        <W nom="s-pixel-cartes" l={263} h={175} rayon={14} flotte={2.1} />
        <W nom="s-glow-revisions" l={263} h={175} flotte={3.4} />
      </div>
      <W nom="s-minimal-compte" l={263} h={175} rayon={30} flotte={4.2} pc />
      <W nom="s-glow-taches" l={542} h={175} flotte={2.8} pc />
      <W nom="s-pixel-minuteur" l={263} h={175} rayon={14} flotte={0.6} pc />
    </>,
    focus: <>
      <W nom="maree-1" puis="maree-2" l={700} h={408} x={0} y={56} rayon={24} className="tw-maree" />
      <W nom="s-pixel-maree" l={394} h={127} x={456} y={0} rayon={10} flotte={0} pc />
      <W nom="glowa-semaine" puis="glowb-semaine" l={450} h={197} x={400} y={337} rayon={24} flotte={2.4} className="tw-semaine" />
    </>,
    perso: STYLES.map(([t], k) => (
      <div key={t} className="tw-style" data-actif={k === style || undefined}>
        {["objectif", "revisions", "compte"].map((w) => (
          <W key={w} nom={`${t}a-${w}`} l={w === "objectif" ? 542 : 263} h={237} rayon={t === "pixel" ? 14 : t === "minimal" ? 30 : 28} />
        ))}
      </div>
    )),
  };

  return (
    <Dossier value={lang === "en" ? "/landing/tour/en/" : "/landing/tour/"}>
    <div className="fz-tour-piste" ref={piste}>
    <div className="fz-tour" ref={boite}>
      <ol className="fz-tour-list">
        {etapes.map((e, i) => (
          <li key={e.id} data-actif={i === actif ? "" : undefined} style={{ "--n": i } as CSSProperties}>
            <h3>{e.titre}</h3>
            <div className="fz-tour-txt"><p>{e.texte}</p></div>
            <button type="button" className="fz-tour-btn" aria-label={e.titre} aria-pressed={i === actif}
              onClick={() => aller(i)} />
          </li>
        ))}
      </ol>
      <div className="fz-panneaux">
        <Pixels className="fz-fond" taille={14} graine={0} murs fond={() => fondDe(etapes[actif].id)} />
        {etapes.map((e, i) => (
          <figure key={e.id} className={`fz-panneau fz-panneau-${e.id}`} data-actif={i === actif ? "" : undefined} style={{ "--n": i } as CSSProperties}>
            <Pixels className="fz-fond-tel" taille={9} graine={i * 1.7} murs={e.id === "perso"} fond={() => fondDe(e.id)} />
            <div className="fz-carte">
              <div className="fz-widgets" role="img" aria-label={e.alt}>{cartes[e.id]}</div>
              {e.id === "perso" && (
                <div className="tw-choix" role="group" aria-label={choixStyle} style={{ "--k": style } as CSSProperties}>
                  {STYLES.map(([t, nom], k) => (
                    <button key={t} type="button" aria-pressed={k === style} onClick={() => { choisi.current = true; setStyle(k); }}>{nom}</button>
                  ))}
                </div>
              )}
            </div>
          </figure>
        ))}
      </div>
    </div>
    </div>
    </Dossier>
  );
}
