// Pixels de l'accueil, la signature de Folva, à trois endroits seulement (Damien, 23 déc. 2026 : « beaucoup trop de pixels ») :
// la vidéo du haut, les deux bandes autour de la partie noire (PixelVif.tsx) et le « Folva » du pied de page (PixelFond.tsx).
// Ici, les deux petites touches qui restent : le point des titres et la flèche du bouton. Styles : pixels.css.

const FLECHE = ["x...", ".x..", "..x.", ".x..", "x..."].join("").split("");

/** Remplace le point final d'un titre par un pixel. Le « . » reste dans le texte (lecteurs d'écran, copier-coller). */
export function Point({ children }: { children: string }) {
  const sans = children.replace(/\.$/, "");
  return sans === children ? <>{children}</> : <>{sans}<span className="px-point">.</span></>;
}

/** Flèche en pixels (bouton principal). */
export const PixelFleche = () => <span className="px-fleche" aria-hidden="true">{FLECHE.map((c, i) => <i key={i} className={c === "x" ? undefined : "v"} />)}</span>;
