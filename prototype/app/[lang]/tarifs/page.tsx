import type { Metadata } from "next";
import { PricingSection, type PricingPlan } from "@/components/ui/pricing";
import EnTete from "@/components/landing/EnTete";
import { INTEGRATIONS, LogoIntegration } from "@/components/landing/integrations";
import PiedDePage from "@/components/landing/PiedDePage";
import Comparaison from "@/components/landing/Comparaison";
import { inter, mona } from "@/components/landing/polices";
import "../accueil.css";
import "./pricing.css";


import { langueDe, metaPage, type Langue } from "@/lib/langue";

// Textes de /tarifs en français et en anglais (langue choisie par proxy.ts d'après le navigateur). Prix TTC, en euros dans les deux langues.
const TXT = {
  fr: {
    titreOnglet: "Tarifs Folva — Gratuit, Pro et Worker | Tableau de bord personnel", resume: "Tarifs Folva TTC : Gratuit à 0 €, Pro à 7,99 € et Worker à 14,99 € par mois. Flashcards IA, minuteur focus et planning de révisions.",
    titre: "Choisis ton offre",
    description: "Prix de lancement, TTC.\nLes abonnements payants ouvriront bientôt : rien n’est débité aujourd’hui.",
    mois: "mois", creer: "Créer mon espace", commencer: "Commencer gratuitement", gratuit: "Gratuit",
    descGratuit: "Organise ton quotidien.", descPro: "Révise tes cours avec l’IA.", descWorker: "Pour les gros volumes de cours.", lancementPro: { mois: "Prix de lancement · 9,99 € / mois à partir du 1er mars 2027", an: "Prix de lancement, jusqu’au 28 février 2027" }, lancementWorker: { mois: "Prix de lancement · 19,99 € / mois à partir du 1er mars 2027. Abonné avant : 14,99 € à vie.", an: "Prix de lancement jusqu’au 28 février 2027. Abonné avant : ton prix à vie." },
    fGratuit: ["Minuteur, tâches, notes et habitudes", "1 page de widgets par mode, autant qu’il en tient", "1 cours (PDF de 10 pages au plus), flashcards et révisions du jour", "10 cartes faites par l’IA pour essayer", "Modes et fonds d’écran"],
    fPro: ["Tout le plan Gratuit", "Jusqu’à 5 cours et 4 pages de widgets par mode", "Cartes, quiz et résumés à partir de tes cours", "200 crédits IA par mois, 10 messages à Zvi pour essayer", "Schémas et espace Study", "Polices perso et fond d’écran en vidéo"],
    fWorker: ["Tout le plan Pro", "Zvi, l’assistant de ton tableau", "800 crédits IA par mois", "Cours illimités, 12 pages par mode", "PDF jusqu’à 300 pages"],
    locale: "fr-FR", integrations: "Intégrations", gmail: "Gmail : bêta, sur demande",
  },
  en: {
    titreOnglet: "Folva Pricing — Free, Pro & Worker Plans | Personal Dashboard", resume: "Folva pricing, tax included: Free at €0, Pro at €7.99 and Worker at €14.99 a month. AI flashcards, focus timer and study planner.",
    titre: "Choose your plan",
    description: "Launch prices, tax included.\nPaid plans open soon: nothing is charged today.",
    mois: "month", creer: "Create my space", commencer: "Start for free", gratuit: "Free",
    descGratuit: "Organize your day.", descPro: "Study your classes with AI.", descWorker: "For heavy course loads.", lancementPro: { mois: "Launch price · €9.99 / month from March 1, 2027", an: "Launch price, until February 28, 2027" }, lancementWorker: { mois: "Launch price · €19.99 / month from March 1, 2027. Subscribe before: €14.99 for life.", an: "Launch price until February 28, 2027. Subscribe before: your price for life." },
    fGratuit: ["Timer, tasks, notes and habits", "1 widget page per mode, as many as fit", "1 class (PDF up to 10 pages), flashcards and daily review", "10 AI flashcards to try", "Modes and wallpapers"],
    fPro: ["Everything in Free", "Up to 5 classes and 4 widget pages per mode", "Flashcards, quizzes and summaries from your classes", "200 AI credits a month, 10 messages to try Zvi", "Diagrams and Study space", "Custom fonts and video wallpaper"],
    fWorker: ["Everything in Pro", "Zvi, your board's assistant", "800 AI credits a month", "Unlimited classes, 12 pages per mode", "PDFs up to 300 pages"],
    locale: "en-US", integrations: "Integrations", gmail: "Gmail: beta, on request",
  },
} satisfies Record<Langue, unknown>;

export async function generateMetadata({ params }: PageProps<"/[lang]/tarifs">): Promise<Metadata> {
  const lang = await langueDe(params), t = TXT[lang];
  return metaPage(lang, "/tarifs", t.titreOnglet, t.resume);
}

// Carte Worker : les logos de toutes les intégrations (demande de Damien, 12 déc.) ; Gmail marqué bêta, sur demande.
function Integrations({ t }: { t: (typeof TXT)["fr"] }) {
  const tous = [...INTEGRATIONS, { nom: "Gmail", src: "/landing/logos/gmail.png" }];
  return (
    <div className="prix-integ">
      <p>{t.integrations}</p>
      <ul>{tous.map((g) => <li key={g.nom}><LogoIntegration g={g} />{!g.src && <span className="fz-masque">{g.nom === "Emploi du temps" && t.locale === "en-US" ? "Class schedule" : g.nom}</span>}</li>)}</ul>
      <small>{t.gmail}</small>
    </div>
  );
}

const offres = (t: (typeof TXT)["fr"]): PricingPlan[] => [
  {
    name: t.gratuit,
    price: "0",
    yearlyPrice: "0",
    period: t.mois,
    description: t.descGratuit,
    features: t.fGratuit,
    buttonText: t.creer,
    href: "/login.html",
  },
  {
    name: "Pro",
    price: "7.99",
    yearlyPrice: "6.39",
    annualTotal: "76.70",
    period: t.mois,
    description: t.descPro,
    lancement: t.lancementPro,
    features: t.fPro,
    buttonText: t.commencer,
    href: "/login.html",
    isPopular: true,
  },
  {
    name: "Worker",
    price: "14.99",
    yearlyPrice: "11.99",
    annualTotal: "143.90",
    period: t.mois,
    description: t.descWorker,
    lancement: t.lancementWorker,
    features: t.fWorker,
    buttonText: t.commencer,
    href: "/login.html",
    extra: <Integrations t={t} />,
  },
];

// Même habillage que l'accueil (barre du haut, polices, couleurs) ; sous les cartes, le tableau de comparaison.
export default async function TarifsPage({ params }: PageProps<"/[lang]/tarifs">) {
  const lang = await langueDe(params), t = TXT[lang];
  return (
    <div className={`fz ${inter.variable} ${mona.variable}`}>
      <EnTete lang={lang} actif="tarifs" />
      <main className="pricing-reference text-foreground">
        <PricingSection
          plans={offres(t)}
          title={t.titre}
          description={t.description}
          currency="EUR"
          locale={t.locale}
        />
        <Comparaison lang={lang} />
      </main>
      <PiedDePage lang={lang} />
    </div>
  );
}
