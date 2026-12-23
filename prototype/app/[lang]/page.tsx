import type { Metadata } from "next";
import { Logo } from "@/components/Bits";
import { AccountLink } from "@/components/landing/AccountLink";
import Tour from "@/components/landing/Tour";
import ZviScene from "@/components/landing/ZviScene";
import EnTete from "@/components/landing/EnTete";
import { INTEGRATIONS, LogoIntegration, type Integration } from "@/components/landing/integrations";
import PiedDePage from "@/components/landing/PiedDePage";
import Fin, { TXT as FAQ } from "@/components/landing/Fin";
import { inter, mona } from "@/components/landing/polices";
import { SITE, langueDe, metaPage, type Langue } from "@/lib/langue";
import HeroVideo from "@/components/landing/HeroVideo";
import { PixelFleche, Point } from "@/components/landing/Pixels";
import PixelVif from "@/components/landing/PixelVif";
import "./accueil.css";
import "./pixels.css";


// Textes de l'accueil en français et en anglais (la langue vient de proxy.ts, d'après le navigateur).
const TXT = {
  fr: {
    titreOnglet: "Folva — Tableau de bord personnel : tâches, notes, focus, cours",
    resume: "Ton tableau de bord personnel tout-en-un : tâches, notes, agenda, habitudes, minuteur focus, musique et flashcards IA sur un seul écran. Gratuit pour commencer.",
    sauter: "Aller au contenu",
    creer: "Créer mon espace", acceder: "Accéder à mon espace",
    news: "Prix de lancement : Pro à 7,99 € par mois",
    h1: "Tout ton quotidien, sur un seul écran.",
    lead: "Tes cours, tes révisions, ton minuteur, tes tâches, tes notes et ta musique, réunis dans un tableau de bord personnel que tu composes avec des widgets.",
    voirTarifs: "Voir les tarifs",
    altHero: "Tableau de bord étudiant Folva : tâches, minuteur, notes, partiel, habitudes et Vol de focus, avec Zvi qui rappelle quoi faire",
    s2: ["Organise,", "révise,", "et concentre-toi."],
    tour: [
      { id: "widgets", titre: "Widgets", alt: "Widget Objectif de l’année : 71 courses sur 100, puis 72", texte: "Choisis tes widgets, et compose ton tableau comme tu veux." },
      { id: "study", titre: "Study", alt: "Widgets Folva pour réviser : cours, notes, flashcards, révisions, partiel, tâches et minuteur", texte: "Importe tes cours, l’IA en fait des flashcards, et tu révises au bon moment." },
      { id: "focus", titre: "Focus", alt: "Un vol de focus Folva de Paris à Lyon, et le temps de focus de la semaine : 4 h 10", texte: "Travailler devient un vol : tu décolles, tu atterris, et ton temps de focus s’ajoute." },
      { id: "perso", titre: "Personnalisation", alt: "Le même tableau Folva dans quatre styles : Glass, Minimal, Glow et Pixel", texte: "Choisis un style et un fond : tout ton tableau change d’un coup." },
    ],
    choixStyle: "Style du tableau",
    integrations: "Intégrations", emploi: "Emploi du temps",
    s3: ["Tout en un,", "sans changer d'appli."],
    s3texte: "Ton tableau se branche aux outils que tu utilises déjà : tes cours sur Google Drive, ton agenda, ton emploi du temps, tes notes Notion et ta musique sur Spotify.",
    gmail: "Gmail est en bêta pour quelques testeurs.",
    bientot: "Bientôt :", et: "et",
  },
  en: {
    titreOnglet: "Folva — Personal Dashboard for Tasks, Notes, Focus & Study",
    resume: "Your all-in-one personal dashboard: tasks, notes, calendar, habits, focus timer, music and AI flashcards, all on one screen. Free to start.",
    sauter: "Skip to content",
    creer: "Create my space", acceder: "Go to my space",
    news: "Launch price: Pro at €7.99 a month",
    h1: "Your whole day, on one screen.",
    lead: "Your classes, study sessions, timer, tasks, notes and music, all in one personal dashboard you build with widgets.",
    voirTarifs: "See pricing",
    altHero: "Folva student dashboard: tasks, timer, notes, midterm, habits and Focus flight, with Zvi’s reminders",
    s2: ["Plan,", "study,", "and focus."],
    tour: [
      { id: "widgets", titre: "Widgets", alt: "Year goal widget: 71 runs out of 100, then 72", texte: "Pick your widgets and build your board the way you want." },
      { id: "study", titre: "Study", alt: "Folva study widgets: classes, notes, flashcards, reviews, midterm, tasks and timer", texte: "Import your classes, AI turns them into flashcards, and you review at the right time." },
      { id: "focus", titre: "Focus", alt: "A Folva focus flight from Paris to Lyon, and this week’s focus time: 4 h 10", texte: "Work becomes a flight: you take off, you land, and your focus time adds up." },
      { id: "perso", titre: "Customization", alt: "The same Folva board in four styles: Glass, Minimal, Glow and Pixel", texte: "Pick a style and a wallpaper: your whole board changes at once." },
    ],
    choixStyle: "Board style",
    integrations: "Integrations", emploi: "Class schedule",
    s3: ["All in one,", "no app switching."],
    s3texte: "Your board connects to the tools you already use: your classes on Google Drive, your calendar, your class schedule, your Notion notes and your music on Spotify.",
    gmail: "Gmail is in beta for a few testers.",
    bientot: "Coming soon:", et: "and",
  },
} as const satisfies Record<Langue, unknown>;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = await langueDe(params), t = TXT[lang];
  return metaPage(lang, "", t.titreOnglet, t.resume);
}

// Deuxième partie : components/landing/Tour.tsx. Zvi a sa propre section, la dernière. Textes : TXT.tour.

// Troisième partie (d'après « Integrations Section » de Tailark, vu sur 21st.dev) : une grappe de tuiles en nid d'abeille
// (2, 3, 2) avec Folva au centre, et le texte à droite. Logos officiels en couleur : Google Drive, Google Agenda, Gmail
// (serveur de marque Google) et Outlook (CDN Microsoft) dans site/landing/logos/ ; Spotify = tracé officiel en vert #1ED760 ;
// Notion = son logo noir sur blanc. Agenda, Notion, Outlook et l'emploi du temps ne sont PAS encore codés : à construire avant
// la mise en ligne (memoire.md §55). Ordre des tuiles : rangée du haut, du milieu (Folva au centre), du bas.
// bientot : pas encore codée ; listée « Bientôt » à côté de Gmail, jamais dans les logos qui défilent (pas de promesse de ce qui n'existe pas).
// Seules les intégrations qui marchent défilent ; celles à venir sont listées à côté de Gmail.
const DISPO = INTEGRATIONS.filter((g) => !g.bientot);
const A_VENIR = INTEGRATIONS.filter((g) => g.bientot);
const RANGEES = [0, 1, 2].map((d) => [...DISPO.slice(d), ...DISPO.slice(0, d)]);
const COPIES = 2; // deux copies couvrent la largeur ; le défilement avance d'une copie

// Données structurées (JSON-LD) pour Google : l'appli et sa FAQ, mot pour mot celle de Fin.tsx.
// Prix TTC repris de app/[lang]/tarifs/page.tsx (offres() : 0, 7.99, 14.99) : les changer aux deux endroits. Aucune note ni avis (rien d'inventé).
function DonneesStructurees({ lang, t }: { lang: Langue; t: (typeof TXT)[Langue] }) {
  const offre = (name: string, price: string) => ({ "@type": "Offer", name, price, priceCurrency: "EUR", url: `${SITE}/${lang}/tarifs` });
  const donnees = [
    // Nom du site affiché par Google au-dessus du titre (sinon il écrit « folva.app »).
    { "@context": "https://schema.org", "@type": "WebSite", name: "Folva", url: `${SITE}/` },
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Folva", applicationCategory: "EducationalApplication",
      operatingSystem: "Web", url: `${SITE}/${lang}`, inLanguage: lang, description: t.resume,
      offers: [offre(lang === "fr" ? "Gratuit" : "Free", "0"), offre("Pro", "7.99"), offre("Worker", "14.99")] },
    { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang,
      mainEntity: FAQ[lang].questions.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) },
  ];
  // « < » échappé : un texte ne peut pas fermer la balise script.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />;
}


export default async function Page({ params }: PageProps<"/[lang]">) {
  const lang = await langueDe(params), t = TXT[lang];
  const nom = (g: Integration) => g.nom === "Emploi du temps" ? t.emploi : g.nom;
  return (
    <div className={`fz ${inter.variable} ${mona.variable}`}>
      <DonneesStructurees lang={lang} t={t} />
      <a href="#contenu" className="fz-skip">{t.sauter}</a>
      <EnTete lang={lang} />

      <main id="contenu">
      <section className="fz-hero">
        <div className="fz-intro">
          <a className="fz-news" href="/tarifs">{t.news} <span aria-hidden="true">→</span></a>
          <h1><Point>{t.h1}</Point></h1>
          <p className="fz-lead">{t.lead}</p>
          <div className="fz-act">
            <AccountLink className="fz-btn" acceder={t.acceder}>{t.creer}<PixelFleche /></AccountLink>
            <a className="fz-btn fz-btn-2" href="/tarifs">{t.voirTarifs}</a>
          </div>
        </div>
        <div className="px-cadre">
          <HeroVideo lang={lang} alt={t.altHero} />
        </div>
      </section>

      <section className="fz-s2" aria-labelledby="fz-s2-titre">
        <h2 id="fz-s2-titre">{t.s2[0]}<br /> {t.s2[1]}<br /> <Point>{t.s2[2]}</Point></h2>
        <Tour etapes={t.tour} choixStyle={t.choixStyle} />
      </section>

      <section className="fz-s3" aria-labelledby="fz-s3-titre">
        <ul className="fz-grappe" aria-label={t.integrations}>
          {RANGEES.map((rangee, r) => (
            <li key={r} className="fz-grappe-rangee" aria-hidden={r > 0 || undefined}>
              <ul className="fz-defile" style={{ ["--duree" as string]: `${[38, 46, 42][r]}s`, ["--copies" as string]: COPIES }}>
                {Array.from({ length: COPIES }, () => rangee).flat().map((g, i) => (
                  <li key={i} className="fz-tuile" aria-hidden={i >= rangee.length || undefined}><LogoIntegration g={g} />{!g.src && <span className="fz-masque">{nom(g)}</span>}</li>
                ))}
              </ul>
            </li>
          ))}
          <li className="fz-tuile fz-tuile-centre"><Logo className="fz-logo" /><span className="fz-masque">Folva</span></li>
        </ul>
        <div className="fz-s3-texte">
          <h2 id="fz-s3-titre">{t.s3[0]}<br /> <Point>{t.s3[1]}</Point></h2>
          <p>{t.s3texte}</p>
          <p className="fz-s3-beta"><img src="/landing/logos/gmail.png" alt="Logo Gmail" width={20} height={20} loading="lazy" />{t.gmail}</p>
          <p className="fz-s3-beta fz-s3-bientot"><span className="fz-s3-logos" aria-hidden="true">{A_VENIR.filter((g) => g.src || g.d || g.Icone).map((g) => <LogoIntegration key={g.nom} g={g} />)}</span>
            {t.bientot} {A_VENIR.map(nom).join(", ").replace(/, ([^,]*)$/, ` ${t.et} $1`)}.</p>
          <AccountLink className="fz-btn fz-btn-2" acceder={t.acceder}>{t.creer}</AccountLink>
        </div>
      </section>

      {/* Dernière partie : Zvi en scène, sa démo et ce qu'il sait faire (components/landing/ZviScene.tsx). */}
      <PixelVif sens="noir" />
      <ZviScene lang={lang} />
      <PixelVif sens="retour" />
      {/* FAQ et appel final (components/landing/Fin.tsx). */}
      <Fin lang={lang} />
      </main>
      <PiedDePage lang={lang} />
    </div>
  );
}
