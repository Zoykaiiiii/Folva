import type { Metadata } from "next";
import EnTete from "@/components/landing/EnTete";
import Offres from "@/components/landing/Offres";
import PiedDePage from "@/components/landing/PiedDePage";
import { inter, mona } from "@/components/landing/polices";
import { langueDe, metaPage, type Langue } from "@/lib/langue";
import "../accueil.css";
import "./pricing.css";

// Titre et résumé de /tarifs, en français et en anglais (langue choisie par proxy.ts d'après le navigateur).
const TXT: Record<Langue, { titreOnglet: string; resume: string }> = {
  fr: { titreOnglet: "Tarifs Folva — Gratuit, Pro et Worker | Tableau de bord personnel", resume: "Tarifs Folva TTC : Gratuit à 0 €, Pro à 7,99 € et Worker à 14,99 € par mois. Flashcards IA, minuteur focus et planning de révisions." },
  en: { titreOnglet: "Folva Pricing — Free, Pro & Worker Plans | Personal Dashboard", resume: "Folva pricing, tax included: Free at €0, Pro at €7.99 and Worker at €14.99 a month. AI flashcards, focus timer and study planner." },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/tarifs">): Promise<Metadata> {
  const lang = await langueDe(params), t = TXT[lang];
  return metaPage(lang, "/tarifs", t.titreOnglet, t.resume);
}

// Même habillage que l'accueil (barre du haut, polices, couleurs) ; sous les cartes, le tableau de comparaison.
export default async function TarifsPage({ params }: PageProps<"/[lang]/tarifs">) {
  const lang = await langueDe(params);
  return (
    <div className={`fz ${inter.variable} ${mona.variable}`}>
      <EnTete lang={lang} actif="tarifs" />
      <main className="pricing-reference"><Offres lang={lang} /></main>
      <PiedDePage lang={lang} chemin="/tarifs" />
    </div>
  );
}
