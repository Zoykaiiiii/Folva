import type { Metadata } from "next";
import { Logo } from "@/components/Bits";
import { AccountLink } from "@/components/landing/AccountLink";
import TourActif from "@/components/landing/TourActif";
import Visuel from "@/components/landing/Visuel";
import ZviScene from "@/components/landing/ZviScene";
import EnTete from "@/components/landing/EnTete";
import { INTEGRATIONS, LogoIntegration, type Integration } from "@/components/landing/integrations";
import PiedDePage from "@/components/landing/PiedDePage";
import Fin, { TXT as FAQ } from "@/components/landing/Fin";
import { inter, mona } from "@/components/landing/polices";
import { SITE, langueDe, metaPage, type Langue } from "@/lib/langue";
import { PixelBande, PixelChamp, PixelEtiquette, PixelFleche, PixelGlyphe, Point } from "@/components/landing/Pixels";
import "./accueil.css";
import "./pixels.css";


// Textes de l'accueil en français et en anglais (la langue vient de proxy.ts, d'après le navigateur).
const TXT = {
  fr: {
    titreOnglet: "Folva — espace d’études IA, flashcards et tableau de bord étudiant",
    resume: "Folva, l’espace d’études étudiant : planning de révisions, flashcards IA, minuteur focus, notes et musique réunis sur un seul tableau. Gratuit.",
    sauter: "Aller au contenu",
    creer: "Créer mon espace", acceder: "Accéder à mon espace",
    news: "Prix de lancement : Pro à 7,99 € par mois",
    h1: "Tout ton quotidien, sur un seul écran.",
    lead: "Tes cours, tes révisions, ton minuteur, tes tâches, tes notes et ta musique, réunis dans un tableau que tu composes avec des widgets.",
    voirTarifs: "Voir les tarifs",
    altHero: "Tableau de bord étudiant Folva : widgets minuteur focus, tâches, notes, flashcards et musique sur un fond d'écran",
    s2: ["Organise,", "révise,", "et concentre-toi."],
    tour: [
      { id: "widgets", titre: "Widgets", alt: "Widgets Folva déplacés et agrandis sur le tableau, rangés en pages et en modes", texte: "Compose ton tableau : déplace, agrandis et range tes widgets en pages et en modes, avec ton fond et ta couleur." },
      { id: "study", titre: "Study", alt: "Un cours PDF ouvert dans le Cahier Folva, à côté de ses flashcards de révision", texte: "Importe tes cours en PDF, lis-les dans le Cahier, fais-en des flashcards et révise au bon moment." },
      { id: "focus", titre: "Focus", alt: "Minuteur focus Folva en cours, avec le temps de concentration du jour", texte: "Lance un minuteur ou un vol de focus. Ton temps de concentration est compté à la seconde." },
      { id: "perso", titre: "Personnalisation", alt: "Réglages de personnalisation Folva : thème, couleur, fond d'écran et police", texte: "Tout se règle à ton goût : thème, couleur, fond d'écran, et même ta propre police. Ton tableau ne ressemble à aucun autre." },
    ],
    etiS2: "Ton tableau", integrations: "Intégrations", emploi: "Emploi du temps",
    s3: ["Tout en un,", "sans changer d'appli."],
    s3texte: "Ton tableau se branche aux outils que tu utilises déjà : tes cours sur Google Drive, ton agenda, ton emploi du temps, tes notes Notion et ta musique sur Spotify.",
    gmail: "Gmail est en bêta pour quelques testeurs.",
    bientot: "Bientôt :", et: "et",
  },
  en: {
    titreOnglet: "Folva — AI Study Workspace, Flashcards & Student Dashboard",
    resume: "Folva is the student workspace with a study planner, AI flashcards, a focus timer, notes and music, all on one dashboard. Free to start.",
    sauter: "Skip to content",
    creer: "Create my space", acceder: "Go to my space",
    news: "Launch price: Pro at €7.99 a month",
    h1: "Your whole day, on one screen.",
    lead: "Your classes, study sessions, timer, tasks, notes and music, all in one board you build with widgets.",
    voirTarifs: "See pricing",
    altHero: "Folva student dashboard: focus timer, tasks, notes, flashcards and music widgets on a wallpaper",
    s2: ["Plan,", "study,", "and focus."],
    tour: [
      { id: "widgets", titre: "Widgets", alt: "Folva widgets being moved and resized on the board, sorted into pages and modes", texte: "Build your board: move, resize and sort your widgets into pages and modes, with your own wallpaper and color." },
      { id: "study", titre: "Study", alt: "A PDF class open in the Folva Notebook, next to its study flashcards", texte: "Import your classes as PDFs, read them in the Notebook, turn them into flashcards and review at the right time." },
      { id: "focus", titre: "Focus", alt: "Folva focus timer running, with today's focus time", texte: "Start a timer or a focus flight. Your focus time is tracked to the second." },
      { id: "perso", titre: "Customization", alt: "Folva customization settings: theme, color, wallpaper and font", texte: "Make it yours: theme, color, wallpaper, even your own font. No two boards look the same." },
    ],
    etiS2: "Your board", integrations: "Integrations", emploi: "Class schedule",
    s3: ["All in one,", "no app switching."],
    s3texte: "Your board connects to the tools you already use: your classes on Google Drive, your calendar, your class schedule, your Notion notes and your music on Spotify.",
    gmail: "Gmail is in beta for a few testers.",
    bientot: "Coming soon:", et: "and",
  },
} satisfies Record<Langue, unknown>;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = await langueDe(params), t = TXT[lang];
  return metaPage(lang, "", t.titreOnglet, t.resume);
}

// Deuxième partie (d'après la preview Refero de Framer) : liste fixe à gauche, une grande image par élément à droite.
// Images : site/landing/tour-<id>.webp en 2520 × 1576 (Damien les fournit). Zvi a sa propre section, la dernière. Textes : TXT.tour.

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
  const lang = await langueDe(params), t = TXT[lang], TOUR = t.tour;
  const nom = (g: Integration) => g.nom === "Emploi du temps" ? t.emploi : g.nom;
  return (
    <div className={`fz ${inter.variable} ${mona.variable}`}>
      <DonneesStructurees lang={lang} t={t} />
      <a href="#contenu" className="fz-skip">{t.sauter}</a>
      <EnTete lang={lang} />

      <main id="contenu">
      <section className="fz-hero">
        <div className="fz-intro">
          <a className="fz-news" href="/tarifs"><PixelGlyphe />{t.news} <span aria-hidden="true">→</span></a>
          <h1><Point>{t.h1}</Point></h1>
          <p className="fz-lead">{t.lead}</p>
          <div className="fz-act">
            <AccountLink className="fz-btn" acceder={t.acceder}>{t.creer}<PixelFleche /></AccountLink>
            <a className="fz-btn fz-btn-2" href="/tarifs">{t.voirTarifs}</a>
          </div>
        </div>
        {/* Hero façon Notion : une grande capture du tableau sous les boutons. Fichier : site/landing/hero-tableau.webp (2504 × 1566). */}
        <div className="px-cadre">
          <Visuel nom="hero-tableau.webp" w={2504} h={1566} alt={t.altHero} sizes="(max-width: 1300px) 100vw, 1252px" priority className="fz-hero-img" />
        </div>
        <PixelBande sorte="clair" />
        <PixelChamp />
      </section>

      <section className="fz-s2" aria-labelledby="fz-s2-titre">
        <PixelEtiquette>{t.etiS2}</PixelEtiquette>
        <h2 id="fz-s2-titre">{t.s2[0]}<br /> {t.s2[1]}<br /> <Point>{t.s2[2]}</Point></h2>
        <div className="fz-tour">
          <ol className="fz-tour-list">
            {TOUR.map((t, i) => (
              <li key={t.id} data-actif={i === 0 ? "" : undefined} style={{ ["--n" as string]: i }}>
                <h3>{t.titre}</h3>
                <div className="fz-tour-txt"><p>{t.texte}</p></div>
              </li>
            ))}
          </ol>
          <div className="fz-tour-imgs">
            {TOUR.map((t, i) => (
              <figure key={t.id} className="px-cadre" style={{ ["--n" as string]: i }}>
                <Visuel nom={`tour-${t.id}.webp`} w={2520} h={1576} alt={t.alt} sizes="(max-width: 899px) 100vw, 1260px" className="fz-frame" />
              </figure>
            ))}
          </div>
        </div>
        <TourActif />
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
          <PixelEtiquette>{t.integrations}</PixelEtiquette>
          <h2 id="fz-s3-titre">{t.s3[0]}<br /> <Point>{t.s3[1]}</Point></h2>
          <p>{t.s3texte}</p>
          <p className="fz-s3-beta"><img src="/landing/logos/gmail.png" alt="Logo Gmail" width={20} height={20} loading="lazy" />{t.gmail}</p>
          <p className="fz-s3-beta fz-s3-bientot"><span className="fz-s3-logos" aria-hidden="true">{A_VENIR.filter((g) => g.src || g.d || g.Icone).map((g) => <LogoIntegration key={g.nom} g={g} />)}</span>
            {t.bientot} {A_VENIR.map(nom).join(", ").replace(/, ([^,]*)$/, ` ${t.et} $1`)}.</p>
          <AccountLink className="fz-btn fz-btn-2" acceder={t.acceder}>{t.creer}</AccountLink>
        </div>
      </section>

      {/* Dernière partie : Zvi en scène, sa démo et ce qu'il sait faire (components/landing/ZviScene.tsx). */}
      <PixelBande sorte="noir" />
      <ZviScene lang={lang} />
      <PixelBande sorte="retour" />
      {/* FAQ et appel final (components/landing/Fin.tsx). */}
      <Fin lang={lang} />
      </main>
      <PiedDePage lang={lang} />
    </div>
  );
}
