"use client";

// Troisième partie de l'accueil : les intégrations en éventail (choix de Damien, 24 déc. 2026, d'après « Integrations Fan Cards », 21st.dev).
// Les cartes s'ouvrent à l'arrivée, puis passent devant une par une. Même fond à pixels que les panneaux de Tour.tsx.
// Seules les intégrations qui marchent ont une carte ; les autres sont citées « Bientôt » sous le panneau.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { INTEGRATIONS, LogoIntegration } from "./integrations";
import { Pixels } from "./Tour";
import { COULEURS } from "./tour-pixels";
import "./eventail.css";

const DISPO = INTEGRATIONS.filter((g) => !g.bientot), MILIEU = (DISPO.length - 1) / 2;

/** `cartes` : nom et phrase de chaque intégration, par nom de `INTEGRATIONS`. `children` : le texte sous l'éventail. */
export default function Eventail({ titre, cartes, children }: { titre: string; cartes: Record<string, readonly [string, string]>; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null), touche = useRef(false);
  const [ferme, setFerme] = useState(false), [devant, setDevant] = useState(Math.floor(MILIEU));

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let vu = false;
    const vue = new IntersectionObserver((es) => { vu = es[es.length - 1].isIntersecting; setFerme(!vu); }, { threshold: 0.25 });
    vue.observe(boite.current!);
    const tour = setInterval(() => { if (vu && !touche.current) setDevant((i) => (i + 1) % DISPO.length); }, 2200);
    return () => { vue.disconnect(); clearInterval(tour); };
  }, []);

  return (
    <div className="ev" ref={boite} data-ferme={ferme || undefined}>
      <Pixels className="ev-fond" taille={14} graine={2.3} fond={() => COULEURS.widgets} />
      <ul className="ev-cartes" aria-label={titre} onPointerLeave={() => { touche.current = false; }}>
        {DISPO.map((g, i) => (
          <li key={g.nom} data-devant={i === devant || undefined} style={{ "--i": i - MILIEU } as CSSProperties}
            onPointerEnter={() => { touche.current = true; setDevant(i); }}>
            <span className="ev-logo" aria-hidden="true"><LogoIntegration g={g} /></span>
            <b>{cartes[g.nom][0]}</b>
            <span>{cartes[g.nom][1]}</span>
          </li>
        ))}
      </ul>
      <div className="ev-texte">{children}</div>
    </div>
  );
}
