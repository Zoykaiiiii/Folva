import type { Metadata } from "next";
import { AccountLink } from "@/components/landing/AccountLink";
import Eventail from "@/components/landing/Eventail";
import Tour from "@/components/landing/Tour";
import ZviScene from "@/components/landing/ZviScene";
import EnTete from "@/components/landing/EnTete";
import { INTEGRATIONS, LogoIntegration } from "@/components/landing/integrations";
import PiedDePage from "@/components/landing/PiedDePage";
import Fin, { TXT as FAQ } from "@/components/landing/Fin";
import { inter, mona } from "@/components/landing/polices";
import { SITE, adresse, langueDe, metaPage, type Langue } from "@/lib/langue";
import HeroVideo from "@/components/landing/HeroVideo";
import { PixelFleche, Point } from "@/components/landing/Pixels";
import "./accueil.css";
import "./pixels.css";


// Textes de l'accueil en français et en anglais (la langue vient de proxy.ts, d'après le navigateur).
const TXT = {
  fr: {
    titreOnglet: "Folva — Tableau de bord personnel : tâches, notes, focus, cours",
    resume: "Ton tableau de bord personnel tout-en-un : tâches, notes, agenda, habitudes, minuteur focus, musique et flashcards IA sur un seul écran. Une offre gratuite pour commencer.",
    sauter: "Aller au contenu",
    creer: "Créer mon espace", acceder: "Accéder à mon espace",
    news: "Prix de lancement : Pro à 7,99 € par mois",
    h1: "Tout ton quotidien, sur un seul écran.",
    lead: "Folva réunit tes cours, tes révisions, ton minuteur, tes tâches, tes notes et ta musique dans un tableau de bord personnel que tu composes avec des widgets.",
    voirTarifs: "Voir les tarifs",
    altHero: "Tableau de bord étudiant Folva : tâches, minuteur, notes, partiel, habitudes et Marée de focus, avec Zvi qui rappelle quoi faire",
    s2: ["Organise,", "révise,", "et concentre-toi."],
    tour: [
      { id: "widgets", titre: "Widgets", alt: "Widget Objectif de l’année : 71 courses sur 100, puis 72", texte: "Choisis tes widgets, et compose ton tableau comme tu veux." },
      { id: "study", titre: "Study", alt: "Widgets Folva pour réviser : cours, notes, flashcards, révisions, partiel, tâches et minuteur", texte: "Importe tes cours, l’IA en fait des flashcards, et tu révises au bon moment." },
      { id: "focus", titre: "Focus", alt: "Une Marée de focus Folva : la mer monte pendant la session, avec les minutes restantes, et le temps de focus de la semaine : 4 h 10", texte: "Tu lances une session et la mer monte. À marée haute, c’est fini, et ton temps de focus s’ajoute." },
      { id: "perso", titre: "Personnalisation", alt: "Le même tableau Folva dans quatre styles : Classic, Minimal, Glow et Pixel", texte: "Choisis un style et un fond : tout ton tableau change d’un coup." },
    ],
    choixStyle: "Style du tableau",
    integrations: "Intégrations",
    s3: ["Tout en un,", "sans changer d'appli."],
    s3texte: "Tes cours, ton agenda, tes notes et ta musique arrivent dans ton tableau.",
    cartes: { "Google Drive": ["Google Drive", "Tes cours en PDF"], "Google Agenda": ["Google Agenda", "Tes rendez-vous"], Notion: ["Notion", "Tes notes et tes tâches"], Spotify: ["Spotify", "Ta playlist"], "Emploi du temps": ["Emploi du temps", "Tes heures de cours"] },
    s3plans: "La playlist Spotify marche avec tous les plans. Les autres font partie de Worker.",
    gmail: "Gmail est en bêta pour quelques testeurs.",
    bientot: "Bientôt :", et: "et",
  },
  en: {
    titreOnglet: "Folva — Personal Dashboard for Tasks, Notes, Focus & Study",
    resume: "Your all-in-one personal dashboard: tasks, notes, calendar, habits, focus timer, music and AI flashcards, all on one screen. Free plan to start.",
    sauter: "Skip to content",
    creer: "Create my space", acceder: "Go to my space",
    news: "Launch price: Pro at €7.99 a month",
    h1: "Your whole day, on one screen.",
    lead: "Folva brings your classes, study sessions, timer, tasks, notes and music into one personal dashboard you build with widgets.",
    voirTarifs: "See pricing",
    altHero: "Folva student dashboard: tasks, timer, notes, midterm, habits and Focus tide, with Zvi’s reminders",
    s2: ["Plan,", "study,", "and focus."],
    tour: [
      { id: "widgets", titre: "Widgets", alt: "Year goal widget: 71 runs out of 100, then 72", texte: "Pick your widgets and build your board the way you want." },
      { id: "study", titre: "Study", alt: "Folva study widgets: classes, notes, flashcards, reviews, midterm, tasks and timer", texte: "Import your classes, AI turns them into flashcards, and you review at the right time." },
      { id: "focus", titre: "Focus", alt: "A Folva Focus tide: the sea rises during the session, with the minutes left, and this week’s focus time: 4 h 10", texte: "Start a session and the sea rises. At high tide you’re done, and your focus time adds up." },
      { id: "perso", titre: "Customization", alt: "The same Folva board in four styles: Classic, Minimal, Glow and Pixel", texte: "Pick a style and a wallpaper: your whole board changes at once." },
    ],
    choixStyle: "Board style",
    integrations: "Integrations",
    s3: ["All in one,", "no app switching."],
    s3texte: "Your classes, calendar, notes and music, right in your board.",
    cartes: { "Google Drive": ["Google Drive", "Your class PDFs"], "Google Agenda": ["Google Calendar", "Your events"], Notion: ["Notion", "Your notes and tasks"], Spotify: ["Spotify", "Your playlist"], "Emploi du temps": ["Class schedule", "Your class times"] },
    s3plans: "Spotify playlists work on every plan. The others come with Worker.",
    gmail: "Gmail is in beta for a few testers.",
    bientot: "Coming soon:", et: "and",
  },
} as const satisfies Record<Langue, unknown>;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = await langueDe(params), t = TXT[lang];
  return metaPage(lang, "", t.titreOnglet, t.resume);
}

// Deuxième partie : components/landing/Tour.tsx. Zvi a sa propre section, la dernière. Textes : TXT.tour.

// Troisième partie : components/landing/Eventail.tsx. Sources et règles des logos : components/landing/integrations.tsx.
// bientot : pas encore ouverte ; citée sous le panneau à côté de Gmail, jamais en carte (pas de promesse de ce qui n'existe pas).
const A_VENIR = INTEGRATIONS.filter((g) => g.bientot);

// Données structurées (JSON-LD) pour Google : l'appli et sa FAQ, mot pour mot celle de Fin.tsx.
// Prix TTC repris de app/[lang]/tarifs/page.tsx (offres() : 0, 7.99, 14.99) : les changer aux deux endroits. Aucune note ni avis (rien d'inventé).
const MARQUE = `${SITE}/#organization`;
function DonneesStructurees({ lang, t }: { lang: Langue; t: (typeof TXT)[Langue] }) {
  const offre = (name: string, price: string) => ({ "@type": "Offer", name, price, priceCurrency: "EUR", url: `${SITE}${adresse("/tarifs", lang)}` });
  const donnees = [
    // Nom du site affiché par Google au-dessus du titre (sinon il écrit « folva.app »).
    { "@context": "https://schema.org", "@type": "WebSite", name: "Folva", alternateName: ["Folva app", "folva.app"], url: `${SITE}/`, publisher: { "@id": MARQUE } },
    // La marque : Google corrige « Folva » en « Flova » (31 déc. 2026). Ajouter sameAs avec les vrais comptes sociaux quand ils sont connus.
    { "@context": "https://schema.org", "@type": "Organization", "@id": MARQUE, name: "Folva", url: `${SITE}/`, logo: `${SITE}/icons/icon-512.png`, description: t.resume },
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Folva", applicationCategory: "EducationalApplication",
      operatingSystem: "Web", url: `${SITE}${adresse("", lang)}`, inLanguage: lang, description: t.resume,
      publisher: { "@id": MARQUE }, offers: [offre(lang === "fr" ? "Gratuit" : "Free", "0"), offre("Pro", "7.99"), offre("Worker", "14.99")] },
    { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang,
      mainEntity: FAQ[lang].questions.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) },
  ];
  // « < » échappé : un texte ne peut pas fermer la balise script.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />;
}


export default async function Page({ params }: PageProps<"/[lang]">) {
  const lang = await langueDe(params), t = TXT[lang];
  return (
    <div className={`fz ${inter.variable} ${mona.variable}`}>
      <DonneesStructurees lang={lang} t={t} />
      <a href="#contenu" className="fz-skip">{t.sauter}</a>
      <EnTete lang={lang} />

      <main id="contenu">
      <section className="fz-hero">
        <div className="fz-intro">
          <a className="fz-news" href={adresse("/tarifs", lang)}>{t.news} <span aria-hidden="true">→</span></a>
          <h1><Point>{t.h1}</Point></h1>
          <p className="fz-lead">{t.lead}</p>
          <div className="fz-act">
            <AccountLink className="fz-btn" acceder={t.acceder}>{t.creer}<PixelFleche /></AccountLink>
            <a className="fz-btn fz-btn-2" href={adresse("/tarifs", lang)}>{t.voirTarifs}</a>
          </div>
        </div>
        <div className="px-cadre">
          <HeroVideo lang={lang} alt={t.altHero} />
        </div>
      </section>

      <section className="fz-s2" aria-labelledby="fz-s2-titre">
        <h2 id="fz-s2-titre">{t.s2[0]}<br /> {t.s2[1]}<br /> <Point>{t.s2[2]}</Point></h2>
        <Tour lang={lang} etapes={t.tour} choixStyle={t.choixStyle} />
      </section>

      <section className="fz-s3" aria-labelledby="fz-s3-titre">
        <Eventail titre={t.integrations} cartes={t.cartes}>
          <h2 id="fz-s3-titre">{t.s3[0]}<br /> <Point>{t.s3[1]}</Point></h2>
          <p>{t.s3texte}</p>
          <AccountLink className="fz-btn" acceder={t.acceder}>{t.creer}</AccountLink>
        </Eventail>
        <div className="fz-s3-notes">
          <p>{t.s3plans}</p>
          <p><img src="/landing/logos/gmail.png" alt="" width={20} height={20} loading="lazy" />{t.gmail}</p>
          <p><span className="fz-s3-logos" aria-hidden="true">{A_VENIR.map((g) => <LogoIntegration key={g.nom} g={g} />)}</span>
            {t.bientot} {A_VENIR.map((g) => g.nom).join(", ").replace(/, ([^,]*)$/, ` ${t.et} $1`)}.</p>
        </div>
      </section>

      {/* Dernière partie : Zvi sur sa vague de pixels, puis les quatre Zvi (components/landing/ZviScene.tsx). */}
      <ZviScene lang={lang} />
      {/* FAQ et appel final (components/landing/Fin.tsx). */}
      <Fin lang={lang} />
      </main>
      <PiedDePage lang={lang} />
    </div>
  );
}
