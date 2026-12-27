import Link from "next/link";
import { Logo } from "@/components/Bits";
import { AccountLink } from "@/components/landing/AccountLink";
import { adresse, type Langue } from "@/lib/langue";

// Barre du haut, commune à l'accueil et à /tarifs (styles .fz-bar dans app/[lang]/accueil.css).
// Liens Next : passer de l'accueil aux tarifs ne recharge pas la page.
const TXT = {
  fr: { accueil: "Folva, accueil", nav: "Navigation principale", tarifs: "Tarifs", bientot: "À venir", connexion: "Connexion", creer: "Créer mon espace", acceder: "Accéder à mon espace" },
  en: { accueil: "Folva, home", nav: "Main navigation", tarifs: "Pricing", bientot: "Coming soon", connexion: "Log in", creer: "Create my space", acceder: "Go to my space" },
};

export default function EnTete({ lang, actif }: { lang: Langue; actif?: "tarifs" | "bientot" }) {
  const t = TXT[lang];
  return (
    <header className="fz-bar">
      <Link href={adresse("", lang)} className="fz-mark" aria-label={t.accueil}><Logo className="fz-logo" /><span>Folva</span></Link>
      <nav className="fz-links" aria-label={t.nav}>
        <Link href={adresse("/tarifs", lang)} aria-current={actif === "tarifs" ? "page" : undefined}>{t.tarifs}</Link>
        <Link href={adresse("/bientot", lang)} aria-current={actif === "bientot" ? "page" : undefined}>{t.bientot}</Link>
      </nav>
      <div className="fz-bar-act">
        <a data-invite="" className="fz-login" href="/login.html">{t.connexion}</a>
        <AccountLink className="fz-btn fz-btn-sm" acceder={t.acceder}>{t.creer}</AccountLink>
      </div>
    </header>
  );
}
