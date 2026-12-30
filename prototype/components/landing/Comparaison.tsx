import type { ReactNode } from "react";
import { VENTE } from "./achat";
import type { Langue } from "@/lib/langue";

// Tableau « Comparer les offres » sous les cartes de /tarifs. Uniquement ce que les offres annoncent déjà
// (PLANS de site/dashboard.html, repris dans Offres.tsx) : rien d'inventé.
// true = inclus, false = non inclus, texte = valeur.
type Ligne = [string, boolean | string, boolean | string, boolean | string];
type Groupe = { titre: string; lignes: Ligne[] };

const TXT: Record<Langue, { titre: string; offre: string; offres: [string, string, string]; mois: string; inclus: string; non: string; groupes: Groupe[]; note: string }> = {
  fr: {
    titre: "Comparer les offres", offre: "Offre", offres: ["Gratuit", "Pro", "Worker"], mois: "/ mois",
    inclus: "Inclus", non: "Non inclus",
    groupes: [
      { titre: "Ton tableau", lignes: [
        ["Widgets", "9", "42", "42"],
        ["Modes", "1", "6", "6"],
        ["Pages de widgets par mode", "1", "4", "12"],
        ["Objectifs de l’année", false, "3", "3"],
        ["Thèmes et fonds d’écran", true, true, true],
        ["Fond d’écran en vidéo", false, true, true],
        ["Tes propres polices", false, true, true],
        ["Dictée, widgets Chill et Quotidien", false, true, true],
        ["Intégrations : Notion, Google Agenda, Outlook, Google Drive", false, false, true],
      ] },
      { titre: "Study", lignes: [
        ["Chapitres de cours", "1", "5", "Illimités"],
        ["Pages par PDF", "10", "60", "300"],
        ["Flashcards", true, true, true],
        ["Révisions du jour", false, true, true],
        ["Quiz et Schémas", false, true, true],
      ] },
      { titre: "IA", lignes: [
        ["IA sur tes cours : cartes, quiz et résumés", "3 cartes, une fois", true, true],
        ["Crédits IA par mois", false, "200", "800"],
        ["Zvi, l’assistant de ton tableau", false, "10 messages", "1 crédit par message"],
      ] },
    ],
    note: VENTE.ouverte ? "Prix de lancement, TTC." : "Prix de lancement, TTC. Les abonnements payants ouvriront bientôt : rien n’est débité aujourd’hui.",
  },
  en: {
    titre: "Compare plans", offre: "Plan", offres: ["Free", "Pro", "Worker"], mois: "/ month",
    inclus: "Included", non: "Not included",
    groupes: [
      { titre: "Your board", lignes: [
        ["Widgets", "9", "42", "42"],
        ["Modes", "1", "6", "6"],
        ["Widget pages per mode", "1", "4", "12"],
        ["Yearly goals", false, "3", "3"],
        ["Themes and wallpapers", true, true, true],
        ["Video wallpaper", false, true, true],
        ["Your own fonts", false, true, true],
        ["Dictation, Chill and Everyday widgets", false, true, true],
        ["Integrations: Notion, Google Calendar, Outlook, Google Drive", false, false, true],
      ] },
      { titre: "Study", lignes: [
        ["Class chapters", "1", "5", "Unlimited"],
        ["Pages per PDF", "10", "60", "300"],
        ["Flashcards", true, true, true],
        ["Daily review", false, true, true],
        ["Quizzes and Diagrams", false, true, true],
      ] },
      { titre: "AI", lignes: [
        ["AI on your classes: flashcards, quizzes and summaries", "3 cards, once", true, true],
        ["AI credits per month", false, "200", "800"],
        ["Zvi, your board's assistant", false, "10 messages", "1 credit per message"],
      ] },
    ],
    note: VENTE.ouverte ? "Launch prices, tax included." : "Launch prices, tax included. Paid plans open soon: nothing is charged today.",
  },
};

function Case({ v, t }: { v: boolean | string; t: (typeof TXT)["fr"] }) {
  if (typeof v === "string") return <td>{v}</td>;
  return <td>{v
    ? <svg className="cmp-oui" viewBox="0 0 24 24" role="img" aria-label={t.inclus}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    : <span className="cmp-non" role="img" aria-label={t.non}>—</span>}</td>;
}

export default function Comparaison({ lang, prix, facture }: { lang: Langue; prix: ReactNode[]; facture: string }) {
  const t = TXT[lang];
  return (
    <section className="cmp" aria-labelledby="cmp-titre">
      <h2 id="cmp-titre">{t.titre}</h2>
      <table>
        <thead>
          <tr>
            <th scope="col"><span className="fz-masque">{t.offre}</span><span className="cmp-rythme">{facture}</span></th>
            {t.offres.map((o, i) => <th key={o} scope="col"><b>{o}</b><span>{prix[i]} <small>{t.mois}</small></span></th>)}
          </tr>
        </thead>
        {t.groupes.map((g) => (
          <tbody key={g.titre}>
            <tr className="cmp-groupe"><th scope="colgroup" colSpan={4}>{g.titre}</th></tr>
            {g.lignes.map(([nom, ...v]) => (
              <tr key={nom}><th scope="row">{nom}</th>{v.map((x, i) => <Case key={i} v={x} t={t} />)}</tr>
            ))}
          </tbody>
        ))}
      </table>
      <p className="cmp-note">{t.note}</p>
    </section>
  );
}
