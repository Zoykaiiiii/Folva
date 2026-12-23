import Link from "next/link";
import { Logo } from "@/components/Bits";
import PixelFond from "@/components/landing/PixelFond";
import { ETUDIANT, type Langue } from "@/lib/langue";

// Pied de page commun (accueil, tarifs, à venir) : liens produit, compte et légal, puis « Folva » en pixels (PixelFond).
// Liens légaux vers les sections de site/legal.html (en français pour l'instant).
const TXT: Record<Langue, { phrase: string; colonnes: { titre: string; liens: [string, string][] }[]; droits: string; nav: string }> = {
  fr: {
    phrase: "Tout ton quotidien, sur un seul écran.", nav: "Pied de page", droits: "Folva",
    colonnes: [
      { titre: "Produit", liens: [["Accueil", "/"], ["Tableau étudiant", `/fr${ETUDIANT.fr}`], ["Tarifs", "/tarifs"], ["À venir", "/bientot"]] },
      { titre: "Compte", liens: [["Connexion", "/login.html"], ["Créer mon espace", "/login.html"]] },
      { titre: "Légal", liens: [["Mentions légales", "/legal.html#mentions"], ["Conditions de vente", "/legal.html#cgv"], ["Droit de rétractation", "/legal.html#retractation"], ["Confidentialité", "/legal.html#confidentialite"], ["Cookies", "/legal.html#navigateur"]] },
    ],
  },
  en: {
    phrase: "Your whole day, on one screen.", nav: "Footer", droits: "Folva",
    colonnes: [
      { titre: "Product", liens: [["Home", "/"], ["Student dashboard", `/en${ETUDIANT.en}`], ["Pricing", "/tarifs"], ["Coming soon", "/bientot"]] },
      { titre: "Account", liens: [["Log in", "/login.html"], ["Create my space", "/login.html"]] },
      { titre: "Legal", liens: [["Legal notice", "/legal.html#mentions"], ["Terms of sale", "/legal.html#cgv"], ["Right of withdrawal", "/legal.html#retractation"], ["Privacy", "/legal.html#confidentialite"], ["Cookies", "/legal.html#navigateur"]] },
    ],
  },
};

export default function PiedDePage({ lang }: { lang: Langue }) {
  const t = TXT[lang];
  return (
    <footer className="pied">
      <div className="pied-haut">
        <div className="pied-marque">
          <Link href="/" className="fz-mark" aria-label="Folva"><Logo className="fz-logo" /><span>Folva</span></Link>
          <p>{t.phrase}</p>
        </div>
        <nav className="pied-cols" aria-label={t.nav}>
          {t.colonnes.map((c) => (
            <div key={c.titre}>
              <h2>{c.titre}</h2>
              <ul>{c.liens.map(([nom, href]) => (
                <li key={nom}>{href.startsWith("/") && !href.includes(".html") ? <Link href={href}>{nom}</Link> : <a href={href}>{nom}</a>}</li>
              ))}</ul>
            </div>
          ))}
        </nav>
      </div>
      <p className="pied-droits">© 2026 {t.droits}</p>
      <PixelFond />
    </footer>
  );
}
