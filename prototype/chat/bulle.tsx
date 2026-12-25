// La bulle de Zvi : elle sort de lui, trois pixels d'attente, le texte s'écrit lettre par lettre, puis les boutons arrivent.
import React from "react";

type Etat = "attend" | "parle" | "fini" | "part";
const ATTENTE = 650, LETTRE = 26, SOUFFLE = 220; // ms ; SOUFFLE : pause après une ponctuation
const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Bulle({ texte, action, ferme, onParle, onFin }: {
  texte: string; action?: { libelle: string; faire: () => void };
  ferme: boolean; // vrai : la bulle s'en va, puis prévient par onFin
  onParle: (parle: boolean) => void; onFin: () => void;
}) {
  const [etat, setEtat] = React.useState<Etat>(() => calme() ? "fini" : "attend");
  const [partie, setPartie] = React.useState(false);
  const phrase = React.useRef<HTMLParagraphElement>(null);
  const quitter = () => { if (calme()) onFin(); else setPartie(true); };
  React.useEffect(() => { if (ferme) quitter(); }, [ferme]);

  React.useEffect(() => {
    if (etat !== "attend") return;
    const t = window.setTimeout(() => setEtat("parle"), ATTENTE);
    return () => clearTimeout(t);
  }, [etat]);

  // Les lettres à venir sont rendues transparentes par un surlignage : la phrase reste un seul morceau, donc
  // les mots ne sautent pas de ligne, les lecteurs d'écran la lisent entière et la traduction du site fonctionne. Navigateur ancien : texte d'un coup.
  React.useLayoutEffect(() => {
    if (etat !== "parle") return;
    if (!("highlights" in CSS)) { setEtat("fini"); return; }
    let n = 0, t = 0;
    const ecrire = () => {
      const noeud = phrase.current?.firstChild as Text | null, long = noeud?.length ?? 0; // le texte affiché, traduit ou non
      if (!noeud || n >= long) { setEtat("fini"); return; }
      const reste = document.createRange();
      reste.setStart(noeud, n);
      reste.setEnd(noeud, long);
      CSS.highlights.set("zvi-a-venir", new Highlight(reste));
      const pause = /[.,?!]/.test(noeud.data[n - 1] ?? "");
      n++;
      t = window.setTimeout(ecrire, pause ? SOUFFLE : LETTRE);
    };
    ecrire();
    onParle(true);
    return () => { clearTimeout(t); CSS.highlights.delete("zvi-a-venir"); onParle(false); };
  }, [etat]);

  return (
    <div className="chat-ia-rappel" data-etat={partie ? "part" : etat}
      onAnimationEnd={e => { if (e.animationName === "zvi-bulle-part") onFin(); }}>
      <div className="chat-ia-rappel-pli chat-ia-rappel-texte"><p ref={phrase}>{texte}</p></div>
      <span aria-hidden="true" className="chat-ia-rappel-points"><i /><i /><i /></span>
      <div className="chat-ia-rappel-pli chat-ia-rappel-actions"><div>
        {action && <button type="button" onClick={() => { action.faire(); quitter(); }}>{action.libelle}</button>}
        <button type="button" onClick={quitter}>{action ? "Plus tard" : "D’accord"}</button>
      </div></div>
    </div>
  );
}
