import Link from "next/link";
import { Logo } from "@/components/Bits";
import PixelFond from "@/components/landing/PixelFond";
import { ETUDIANT, adresse, cheminDe, type Chemin, type Langue } from "@/lib/langue";

// Pied de page commun (accueil, tarifs, à venir) : liens produit, compte et légal, puis « Folva » en pixels (PixelFond).
// Liens légaux vers les sections de site/legal.html (en français pour l'instant).
const TXT: Record<Langue, { phrase: string; colonnes: { titre: string; liens: [string, string][] }[]; droits: string; nav: string }> = {
  fr: {
    phrase: "Tout ton quotidien, sur un seul écran.", nav: "Pied de page", droits: "Folva",
    colonnes: [
      { titre: "Produit", liens: [["Accueil", adresse("", "fr")], ["Tableau étudiant", adresse(ETUDIANT, "fr")], ["Tarifs", adresse("/tarifs", "fr")], ["À venir", adresse("/bientot", "fr")]] },
      { titre: "Compte", liens: [["Connexion", "/login.html"], ["Créer mon espace", "/login.html"], ["Accéder à mon espace", "/dashboard.html"]] },
      { titre: "Légal", liens: [["Mentions légales", "/legal.html#mentions"], ["Conditions de vente", "/legal.html#cgv"], ["Droit de rétractation", "/legal.html#retractation"], ["Confidentialité", "/legal.html#confidentialite"], ["Cookies", "/legal.html#navigateur"]] },
    ],
  },
  en: {
    phrase: "Your whole day, on one screen.", nav: "Footer", droits: "Folva",
    colonnes: [
      { titre: "Product", liens: [["Home", adresse("", "en")], ["Student dashboard", adresse(ETUDIANT, "en")], ["Pricing", adresse("/tarifs", "en")], ["Coming soon", adresse("/bientot", "en")]] },
      { titre: "Account", liens: [["Log in", "/login.html"], ["Create my space", "/login.html"], ["Go to my space", "/dashboard.html"]] },
      { titre: "Legal", liens: [["Legal notice", "/legal.html#mentions"], ["Terms of sale", "/legal.html#cgv"], ["Right of withdrawal", "/legal.html#retractation"], ["Privacy", "/legal.html#confidentialite"], ["Cookies", "/legal.html#navigateur"]] },
    ],
  },
};

// chemin : la page en cours, pour que « English / Français » y reste. L'adresse /fr ou /en vaut choix (site/dash/ouvrir-espace.js).
export default function PiedDePage({ lang, chemin = "" }: { lang: Langue; chemin?: Chemin }) {
  const t = TXT[lang];
  return (
    <footer className="pied">
      <div className="pied-haut">
        <div className="pied-marque">
          <Link href={adresse("", lang)} className="fz-mark" aria-label="Folva"><Logo className="fz-logo" /><span>Folva</span></Link>
          <p>{t.phrase}</p>
        </div>
        <nav className="pied-cols" aria-label={t.nav}>
          {t.colonnes.map((c) => (
            <div key={c.titre}>
              <h2>{c.titre}</h2>
              <ul>{c.liens.map(([nom, href]) => (
                <li key={nom} data-invite={href === "/login.html" ? "" : undefined} data-espace={href === "/dashboard.html" ? "" : undefined}>{href.startsWith("/") && !href.includes(".html") ? <Link href={href}>{nom}</Link> : <a href={href} data-espace={href === "/dashboard.html" ? "" : undefined} data-connexion={nom === "Connexion" || nom === "Log in" ? "" : undefined}>{nom}</a>}</li>
              ))}</ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="pied-droits">
        <p>© 2026 {t.droits}</p>
        <nav className="pied-langues" aria-label="Language / Langue">
          {([["en", "English"], ["fr", "Français"]] as const).map(([l, nom]) => (
            <a key={l} href={`/${l}${cheminDe(chemin, l)}`} lang={l} hrefLang={l} aria-current={l === lang ? "true" : undefined}>{nom}</a>
          ))}
        </nav>
      </div>
      <PixelFond />
    </footer>
  );
}
