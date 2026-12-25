import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Bits";
import Paiement from "@/components/landing/Paiement";
import { inter, mona } from "@/components/landing/polices";
import { langueDe } from "@/lib/langue";
import "../accueil.css";
import "../tarifs/pricing.css";
import "./paiement.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/paiement">): Promise<Metadata> {
  return { title: (await langueDe(params)) === "en" ? "Checkout | Folva" : "Paiement | Folva", robots: { index: false } };
}

// La page de paiement (canvas validé par Damien, 25 déc. 2026) : l'offre à gauche, le formulaire Whop à droite.
export default async function PaiementPage({ params }: PageProps<"/[lang]/paiement">) {
  const lang = await langueDe(params);
  return (
    <div className={`fz ${inter.variable} ${mona.variable}`}>
      {/* Le formulaire de Whop est long à venir : le navigateur commence à le charger dès l'ouverture de la page. */}
      <link rel="preconnect" href="https://xjkmztfsyyccveaeyzov.supabase.co" crossOrigin="anonymous" />
      <link rel="preconnect" href="https://api.whop.com" crossOrigin="anonymous" />
      <link rel="preload" as="script" href="https://cdn.whop.com/elements/amber/elements.js" />
      <header className="pay-haut">
        <Link href="/" className="fz-mark" aria-label={lang === "en" ? "Folva, home" : "Folva, accueil"}><Logo className="fz-logo" /><span>Folva</span></Link>
        <Link href={`/${lang}/tarifs`}>{lang === "en" ? "Back to pricing" : "Retour aux tarifs"}</Link>
      </header>
      <Paiement lang={lang} />
    </div>
  );
}
