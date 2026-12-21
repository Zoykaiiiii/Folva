// Zvi en pixels : quatre formes, sept couleurs, cinq poses propres à chaque animal. Dessins : zvi-dessins.ts, mouvements : chat.css.
import React from "react";
import { DESSINS } from "./zvi-dessins";

export const FORMES = [["original", "Original"], ["chat", "Chat"], ["chien", "Chien"], ["dauphin", "Dauphin"]] as const;
export type Forme = (typeof FORMES)[number][0];
// Corps, ombre, ventre.
export const COULEURS = {
  menthe: ["Menthe", "#7be495", "#3fb765", "#d9f8e1"],
  peche: ["Pêche", "#ffa765", "#e07a35", "#ffe6d1"],
  caramel: ["Caramel", "#e0a868", "#9a6233", "#f8e6cf"],
  ciel: ["Ciel", "#6fb7ff", "#3585dd", "#dceeff"],
  rose: ["Rose", "#ff9ec4", "#e0669a", "#ffe3ee"],
  gris: ["Gris", "#d5d6db", "#9ea1aa", "#f3f3f6"],
  encre: ["Encre", "#3a3a40", "#1d1d20", "#5a5a62"],
} as const;
export type Couleur = keyof typeof COULEURS;
// La couleur que prend une forme tant qu'on n'en a pas choisi une.
export const COULEUR_DE: Record<Forme, Couleur> = { original: "menthe", chat: "peche", chien: "caramel", dauphin: "ciel" };

export type Expression = "idle" | "opened" | "waiting" | "speaking" | "replied" | "error" | "limit" | "focus";
type Pose = "calme" | "content" | "pense" | "alerte" | "dort";
const POSE: Record<Expression, Pose> = {
  idle: "calme", speaking: "calme", opened: "content", replied: "content", waiting: "pense", error: "alerte", limit: "alerte", focus: "dort",
};

export type Perso = { forme: Forme; couleur: Couleur; nom: string; muet: boolean };
export const NOM_MAX = 16;
// Ce qui vient du compte peut être absent ou abîmé : chaque champ invalide reprend sa valeur de départ.
export function lirePerso(brut: unknown): Perso {
  const p = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  const forme = FORMES.find(([id]) => id === p.forme)?.[0] ?? "original";
  return {
    forme,
    couleur: typeof p.couleur === "string" && Object.hasOwn(COULEURS, p.couleur) ? p.couleur as Couleur : COULEUR_DE[forme],
    nom: (typeof p.nom === "string" && p.nom.trim().slice(0, NOM_MAX)) || "Zvi",
    muet: p.muet === true,
  };
}

const images = new Map([...DESSINS.matchAll(/# (\S+ \S+)\n([^#]+)/g)].map(([, cle, dessin]) => [cle, dessin.trimEnd().split("\n")]));
// La bouche ouverte quand il parle (pose calme) : colonne, ligne, largeur.
const BOUCHE: Record<Forme, [number, number, number]> = { original: [5, 9, 2], chat: [6, 9, 2], chien: [6, 8, 2], dauphin: [14, 8, 4] };
const FIXES: Record<string, string> = { p: "#ff8fa8", n: "#1b1b1d", v: "#ffd43b", t: "#ff5470", b: "#a5dcff", g: "#a3a6ae" };

function Image({ dessin, couleur, className }: { dessin: string[]; couleur: Couleur; className: string }) {
  const [, x, s, w] = COULEURS[couleur];
  const fond: Record<string, string> = { ...FIXES, x, s, w, k: couleur === "encre" ? "#fff" : "#1b1b1d" };
  const corps: React.ReactNode[] = [], signal: React.ReactNode[] = [], decor: React.ReactNode[] = [];
  dessin.forEach((ligne, y) => {
    for (const m of ligne.matchAll(/([a-z])\1*/g)) {
      const c = m[1];
      (c === "v" ? signal : c === "b" || c === "g" ? decor : corps)
        .push(<rect key={`${m.index}-${y}`} x={m.index} y={y} width={m[0].length} height="1" fill={fond[c]} />);
    }
  });
  return <g className={className}><g className="zvi-corps">{corps}</g><g className="zvi-signal">{signal}</g><g className="zvi-decor">{decor}</g></g>;
}

// `pixel` : taille d'une case en px, toujours entière pour rester net. La boîte garde la taille de la pose calme et les
// autres poses débordent, pieds au même endroit : rien autour ne bouge quand Zvi change d'humeur.
export function Zvi({ forme, couleur, pixel, expression = "idle" }: { forme: Forme; couleur: Couleur; pixel: number; expression?: Expression }) {
  const pose = POSE[expression];
  const [boite, un, deux] = [`${forme} calme`, `${forme} ${pose}`, `${forme} ${pose}-2`].map(cle => images.get(cle));
  const large = (d: string[]) => Math.max(...d.map(l => l.length));
  const w = large(un!), h = un!.length;
  return (
    <span aria-hidden="true" data-slot="zvi" data-expression={expression} data-pose={pose} data-forme={forme}
      className="zvi" style={{ width: large(boite!) * pixel, height: boite!.length * pixel }}>
      <svg viewBox={`0 0 ${w} ${h}`} width={w * pixel} height={h * pixel} shapeRendering="crispEdges">
        <Image dessin={un!} couleur={couleur} className="zvi-1" />
        {deux && <Image dessin={deux} couleur={couleur} className="zvi-2" />}
        {expression === "speaking" && <rect className="zvi-bouche" x={BOUCHE[forme][0]} y={BOUCHE[forme][1]} width={BOUCHE[forme][2]} height="1" fill="#1b1b1d" />}
      </svg>
    </span>
  );
}
