import type { ReactNode } from "react";

// Touches pixels de l'accueil (planche « Landing V2 » du canvas, 21 déc. 2026) : pixels de 9 px sur une grille de 12 px,
// la signature de Folva. Fixes pour l'instant (les animations viendront plus tard). Jamais derrière du texte.
// Motifs : site/landing/pixels/*.svg, servis comme masques et colorés en CSS (suivent le thème clair ou sombre). Styles : pixels.css.

const grille = (lignes: string[]) => lignes.join("").split("").map((c, i) => <i key={i} className={c === "x" ? undefined : "v"} />);

/** Champ de pixels sur les deux côtés d'une partie ; sa largeur (--px-l) se règle en CSS pour ne jamais passer sous le texte. */
export function PixelChamp({ variante = "champ" }: { variante?: "champ" | "zvi" }) {
  return (
    <div className={`px-champ px-champ-${variante}`} aria-hidden="true">
      <i className="px-g" /><i className="px-g px-d" /><i className="px-e" /><i className="px-e px-d" />
    </div>
  );
}

/** Bande de pixels entre deux parties : vers le noir (noir), retour du noir (retour), ou sous l'image du haut (clair). */
export function PixelBande({ sorte }: { sorte: "noir" | "retour" | "clair" }) {
  return <div className={`px-bande px-bande-${sorte}`} aria-hidden="true" />;
}

/** Remplace le point final d'un titre par un pixel. Le « . » reste dans le texte (lecteurs d'écran, copier-coller). */
export function Point({ children }: { children: string }) {
  const sans = children.replace(/\.$/, "");
  return sans === children ? <>{children}</> : <>{sans}<span className="px-point">.</span></>;
}

/** Petit carré de 3 × 3 pixels (badge du haut). */
export const PixelGlyphe = () => <span className="px-glyphe" aria-hidden="true">{grille(["xxxxxxxxx"])}</span>;

/** Flèche en pixels (bouton principal). */
export const PixelFleche = () => <span className="px-fleche" aria-hidden="true">{grille(["x...", ".x..", "..x.", ".x..", "x..."])}</span>;

/** Étiquette au-dessus d'un titre de partie, avec son pixel. */
export const PixelEtiquette = ({ children }: { children: ReactNode }) => (
  <p className="px-eti"><i aria-hidden="true" />{children}</p>
);
