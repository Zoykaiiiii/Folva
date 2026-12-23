// Page « tableau de bord étudiant » (24 déc. 2026) : la porte d'entrée depuis Google. Un tableau complet déjà rangé, dans 4 styles,
// puis Zvi version études. Adresses : /fr/tableau-de-bord-etudiant et /en/student-dashboard.
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Bits";
import { PrendreTableau, TableauEtudiant } from "@/components/landing/EtudiantTableau";
import PiedDePage from "@/components/landing/PiedDePage";
import PixelVif from "@/components/landing/PixelVif";
import { PixelFleche, Point } from "@/components/landing/Pixels";
import ZviScene from "@/components/landing/ZviScene";
import { inter, mona } from "@/components/landing/polices";
import { ETUDIANT, metaPage, type Langue } from "@/lib/langue";
import "@/app/[lang]/accueil.css";
import "@/app/[lang]/pixels.css";
import "./etudiant.css";

const TXT = {
  fr: {
    titreOnglet: "Tableau de bord étudiant gratuit : cours, révisions, partiels | Folva",
    resume: "Un tableau de bord étudiant déjà prêt : cours, flashcards, compte à rebours des partiels, minuteur, tâches et notes sur un seul écran. Gratuit, dans 4 styles.",
    sauter: "Aller au contenu", accueil: "Folva, accueil", nav: "Navigation principale", contient: "Ce qu’il contient", decouvrir: "Découvrir tout Folva",
    connexion: "Connexion", prendre: "Prendre ce tableau", acceder: "Accéder à mon espace",
    h1: "Ton tableau de bord étudiant, déjà prêt.", lead: "Cours, révisions, partiels, tâches et notes sur un seul écran. Choisis ton style, prends‑le gratuitement, change ce que tu veux.",
    legende: "Style du tableau", alt: "Tableau de bord étudiant Folva avec partiel, minuteur, cours, révisions, tâches, flashcards et notes, style",
    h2: "Neuf widgets, déjà à leur place.", sous: "Tu n’as rien à construire. Déplace, agrandis ou retire un widget quand tu en as envie.",
    moments: [
      ["Tes cours et tes cartes, côte à côte.", "Importe un cours et reprends ta lecture où tu t’es arrêté. Tu vois tout de suite combien de flashcards t’attendent aujourd’hui.", "Widgets Cours, Révisions et Flashcards"],
      ["Ton partiel dans 12 jours, ton minuteur à côté.", "Le compte à rebours te dit combien il reste. Tu lances 25 minutes de travail sans changer d’onglet, et ton temps de focus s’additionne.", "Compte à rebours du partiel, minuteur et heure"],
      ["Ce qu’il reste à faire, sans ouvrir trois applis.", "Tes tâches du jour et tes notes de cours restent sous les yeux, à côté de tes révisions.", "Widgets Révisions, Tâches, Flashcards et Notes"],
    ],
    faq: "Avant de le prendre",
    questions: [
      ["C’est vraiment gratuit ?", "Oui, sans carte bancaire. Ce tableau tient en entier dans l’offre Gratuit : une page de widgets et un cours importé. Pro ajoute plus de cours et l’IA qui crée les cartes pour toi. Zvi fait partie de Worker."],
      ["Le tableau arrive rempli ?", "Il arrive rangé, mais vide : le partiel, les tâches et le cours des photos sont des exemples. Tu mets les tiens."],
      ["Quelle différence avec un modèle Notion ?", "Un modèle Notion se duplique, puis s’adapte à tes matières. Ici, le tableau est déjà rangé, avec les flashcards et le minuteur inclus. Pour travailler à plusieurs, Notion reste plus adapté."],
      ["Je peux tout changer après ?", "Oui : les widgets, leur taille, leur place, le style, la couleur et le fond d’écran."],
      ["Ça marche sur téléphone ?", "Oui, dans le navigateur. Tu peux aussi ajouter Folva à ton écran d’accueil, comme une appli."],
    ],
    fin: "Il ne manque que tes cours.", finSous: "Le tableau s’ouvre dans le style que tu as choisi. Tu pourras en changer.",
  },
  en: {
    titreOnglet: "Free Student Dashboard: Classes, Study Timer & Flashcards | Folva",
    resume: "A student dashboard that’s already set up: classes, flashcards, exam countdown, study timer, tasks and notes on one screen. Free, in 4 aesthetic styles.",
    sauter: "Skip to content", accueil: "Folva, home", nav: "Main navigation", contient: "What’s inside", decouvrir: "Discover all of Folva",
    connexion: "Log in", prendre: "Get this dashboard", acceder: "Go to my space",
    h1: "Your student dashboard, already set up.", lead: "Classes, review, exams, tasks and notes on one screen. Pick your style, get it for free, change anything you want.",
    legende: "Dashboard style", alt: "Folva student dashboard with exam countdown, study timer, classes, review, tasks, flashcards and notes, style:",
    h2: "Nine widgets, already in place.", sous: "There’s nothing to build. Move, resize or remove a widget whenever you feel like it.",
    moments: [
      ["Your classes and flashcards, side by side.", "Import a class and pick up reading where you left off. You see right away how many flashcards are waiting today.", "Classes, Review and Flashcards widgets"],
      ["Your midterm in 12 days, your timer next to it.", "The countdown tells you how long you have. Start 25 minutes of work without switching tabs, and watch your focus time add up.", "Exam countdown, study timer and clock"],
      ["What’s left to do, without opening three apps.", "Today’s tasks and your class notes stay in sight, right next to your review.", "Review, Tasks, Flashcards and Notes widgets"],
    ],
    faq: "Before you get it",
    questions: [
      ["Is it really free?", "Yes, no credit card. This whole dashboard fits in the Free plan: one page of widgets and one imported class. Pro adds more classes and AI that makes the cards for you. Zvi comes with Worker."],
      ["Is Folva in English?", "This site is. The dashboard itself is written in French for now: in Chrome on a computer, Folva’s language menu translates it for you. In other browsers, use page translation."],
      ["Does it come filled in?", "It comes arranged, but empty: the midterm, tasks and class in the pictures are examples. You add your own."],
      ["How is it different from a Notion template?", "You duplicate a Notion template, then adapt it to your classes. Here the dashboard is already arranged, with flashcards and a timer included. For working with others, Notion is still the better fit."],
      ["Can I change everything later?", "Yes: the widgets, their size, their place, the style, the color and the wallpaper."],
      ["Does it work on my phone?", "Yes, in the browser. You can also add Folva to your home screen, like an app."],
    ],
    fin: "All that’s missing is your classes.", finSous: "The dashboard opens in the style you picked. You can change it later.",
  },
} satisfies Record<Langue, unknown>;

// Morceau de photo montré par chaque moment : style, puis x, y, largeur, hauteur dans l'écran de 1440 px.
const COUPES: [string, number, number, number, number][] = [["glow", 198, 254, 756, 358], ["pixel", 570, 78, 756, 186], ["minimal", 570, 254, 756, 358]];

export const metaEtudiant = (lang: Langue): Metadata =>
  metaPage(lang, ETUDIANT, TXT[lang].titreOnglet, TXT[lang].resume, { url: `/landing/etudiant/${lang}-pixel.webp`, width: 2160, height: 1260, alt: `${TXT[lang].alt} Pixel` });

export default function Etudiant({ lang }: { lang: Langue }) {
  const t = TXT[lang];
  const donnees = { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang,
    mainEntity: t.questions.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) };
  return (
    <div className={`fz et ${inter.variable} ${mona.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />
      <a href="#contenu" className="fz-skip">{t.sauter}</a>
      <header className="fz-bar">
        <Link href={`/${lang}`} className="fz-mark" aria-label={t.accueil}><Logo className="fz-logo" /><span>Folva</span></Link>
        <nav className="fz-links" aria-label={t.nav}>
          <a href="#widgets">{t.contient}</a><Link href={`/${lang}`}>{t.decouvrir}</Link>
        </nav>
        <div className="fz-bar-act">
          <a data-invite="" className="fz-login" href="/login.html">{t.connexion}</a>
          <PrendreTableau className="fz-btn fz-btn-sm" acceder={t.acceder}>{t.prendre}</PrendreTableau>
        </div>
      </header>

      <main id="contenu">
        <section>
          <div className="fz-intro">
            <h1><Point>{t.h1}</Point></h1>
            <p className="fz-lead">{t.lead}</p>
            <div className="fz-act"><PrendreTableau className="fz-btn" acceder={t.acceder}>{t.prendre}<PixelFleche /></PrendreTableau></div>
          </div>
          <TableauEtudiant lang={lang} legende={t.legende} alt={t.alt} />
        </section>

        <section id="widgets" className="et-bloc">
          <h2><Point>{t.h2}</Point></h2>
          <p className="et-sous">{t.sous}</p>
          {t.moments.map(([titre, texte, alt], i) => {
            const [style, x, y, w, h] = COUPES[i];
            return (
              <div key={titre} className="et-moment">
                <div className="et-coupe" style={{ aspectRatio: `${w} / ${h}` }}>
                  <img src={`/landing/etudiant/${lang}-${style}.webp`} alt={alt} loading="lazy" width={2160} height={1260}
                    style={{ width: `${(1440 / w) * 100}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` }} />
                </div>
                <div><h3>{titre}</h3><p>{texte}</p></div>
              </div>
            );
          })}
        </section>

        <div className="et-zvi"><PixelVif sens="noir" /></div>
        <ZviScene lang={lang} etudes />
        <PixelVif sens="retour" />

        <section className="et-bloc et-faq">
          <h2>{t.faq}</h2>
          <div>{t.questions.map(([q, r], i) => (
            <details key={q} open={i === 0}><summary><h3>{q}</h3></summary><p>{r}</p></details>
          ))}</div>
        </section>

        <section className="fz-cta">
          <h2><Point>{t.fin}</Point></h2>
          <p>{t.finSous}</p>
          <div className="fz-act">
            <PrendreTableau className="fz-btn" acceder={t.acceder}>{t.prendre}<PixelFleche /></PrendreTableau>
            <Link className="fz-btn fz-btn-2" href={`/${lang}`}>{t.decouvrir}</Link>
          </div>
        </section>
      </main>
      <PiedDePage lang={lang} />
    </div>
  );
}
