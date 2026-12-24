"use client";

import NumberFlow from "@number-flow/react";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { COULEUR_DE, Zvi } from "@/chat/zvi";
import type { Langue } from "@/lib/langue";
import Comparaison from "./Comparaison";
import { INTEGRATIONS, LogoIntegration } from "./integrations";
import { animer, creerMer, freine, houle } from "./zvi-mer";
import "@/chat/zvi.css";

// Les cartes de l'écran des offres du funnel (maquette validée par Damien, 24 déc. 2026) : une vague de pixels en couleur
// au pied de chaque carte, Zvi qui surfe sur celle de Worker, et la carte qui se lève sous la souris.
// Limites : PLANS de site/dashboard.html. Le détail complet est dans Comparaison.tsx.
type Plan = { nom: string; tag: string; inclus: string[]; lancement?: string; bouton: string };
type Textes = {
  titre: string; description: string; paiement: string; annuel: string; mensuel: string; recommande: string; applis: string;
  parMois: string; toujours: string; totalMois: string; totalAn: (total: string) => string; plans: [Plan, Plan, Plan];
};

const TXT: Record<Langue, Textes> = {
  fr: {
    titre: "Choisis ton offre",
    description: "Prix de lancement, TTC.\nLes abonnements payants ouvriront bientôt : rien n’est débité aujourd’hui.",
    paiement: "Paiement", annuel: "Annuel", mensuel: "Mensuel", recommande: "Recommandé", applis: "Branché à tes applis",
    parMois: "/ mois", toujours: "pour toujours", totalMois: "TTC, chaque mois", totalAn: (total) => `${total} TTC, une fois par an`,
    plans: [
      { nom: "Gratuit", tag: "Pour essayer.", bouton: "Créer mon espace", inclus: ["1 cours importé, 10 pages au plus", "1 page de widgets par mode", "10 cartes IA pour essayer", "1 objectif de l’année"] },
      { nom: "Pro", tag: "Pour réviser avec l’IA.", bouton: "Commencer gratuitement", lancement: "9,99 € / mois à partir du 1er mars 2027.", inclus: ["5 cours importés", "4 pages de widgets par mode", "L’IA fait tes cartes, quiz et résumés", "PDF jusqu’à 60 pages"] },
      { nom: "Worker", tag: "Zvi s’occupe de ton tableau.", bouton: "Commencer gratuitement", lancement: "Avant le 1er mars 2027 : ton prix à vie.", inclus: ["Cours illimités", "Zvi agit dans ton tableau", "4 fois plus d’IA que Pro", "PDF jusqu’à 300 pages"] },
    ],
  },
  en: {
    titre: "Choose your plan",
    description: "Launch prices, tax included.\nPaid plans open soon: nothing is charged today.",
    paiement: "Billing", annuel: "Annual", mensuel: "Monthly", recommande: "Recommended", applis: "Connected to your apps",
    parMois: "/ month", toujours: "forever", totalMois: "Tax included, every month", totalAn: (total) => `${total} tax included, once a year`,
    plans: [
      { nom: "Free", tag: "To try it out.", bouton: "Create my space", inclus: ["1 imported class, up to 10 pages", "1 widget page per mode", "10 AI flashcards to try", "1 yearly goal"] },
      { nom: "Pro", tag: "To study with AI.", bouton: "Start for free", lancement: "€9.99 / month from March 1, 2027.", inclus: ["5 imported classes", "4 widget pages per mode", "AI makes your flashcards, quizzes and summaries", "PDFs up to 60 pages"] },
      { nom: "Worker", tag: "Zvi takes care of your board.", bouton: "Start for free", lancement: "Before March 1, 2027: your price for life.", inclus: ["Unlimited classes", "Zvi acts in your board", "4 times more AI than Pro", "PDFs up to 300 pages"] },
    ],
  },
};

const PRIX = [0, 799, 1499]; // centimes TTC par mois, comme la table plans
const MERS = [{ palette: 3, eau: 0.36 }, { palette: 0, eau: 0.5 }, { palette: 2, eau: 0.62 }]; // Menthe, Lagune, Crépuscule
const RELIES: [string, string, string][] = [["Notion", "Notion", "Notion"], ["Google Agenda", "Google Agenda", "Google Calendar"], ["Outlook", "Outlook", "Outlook"], ["Google Drive", "Drive", "Drive"]];

function Mer({ rang }: { rang: number }) {
  const boite = useRef<HTMLDivElement>(null), toile = useRef<HTMLCanvasElement>(null), zvi = useRef<HTMLSpanElement>(null);
  const surfe = rang === 2;

  useEffect(() => {
    const b = boite.current!, carte = b.closest(".offre")!, mer = creerMer(toile.current!), { palette, eau } = MERS[rang];
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let l = 0, h = 0, cs = 11, monte = -0.15 * rang, leve = 0;
    const image = (t: number, dt: number) => {
      if (!l) return;
      monte = calme ? 1 : Math.min(1, monte + dt / 1.2);
      leve += ((carte.matches(":hover") ? 1 : 0) - leve) * Math.min(1, dt * 6); // l'eau monte avec la carte
      const e = freine(Math.max(0, monte)), T = t + rang * 7;
      const crete = (x: number) => e * Math.min(h * eau, h - (surfe ? 56 : 0)) + houle(x / cs + rang * 9, T) * cs * 0.5 - (1 - e) * 50 + leve * 16;
      mer.peindre(T, dt, crete, palette);
      if (zvi.current) {
        const x = l * (0.5 + 0.22 * Math.sin(t * 0.45));
        zvi.current.style.transform = `translate(${x}px, ${h - crete(x) + 4 + (1 - e) * 120}px) translate(-50%, -100%)`;
      }
    };
    const taille = new ResizeObserver(() => {
      l = b.clientWidth; h = b.clientHeight; cs = l < 340 ? 8 : 11;
      mer.taille(l, h, cs);
      if (calme) image(1, 1);
    });
    taille.observe(b);
    const arreter = animer(b, image);
    return () => { taille.disconnect(); arreter(); };
  }, [rang, surfe]);

  return (
    <div className="offre-mer" ref={boite} aria-hidden="true">
      {surfe && <span ref={zvi}><Zvi forme="original" couleur={COULEUR_DE.original} pixel={4} expression="replied" /></span>}
      <canvas ref={toile} />
    </div>
  );
}

export default function Offres({ lang }: { lang: Langue }) {
  const t = TXT[lang];
  const [annuel, setAnnuel] = useState(true); // annuel d'abord (Damien, 24 déc. 2026)
  const locale = lang === "en" ? "en-US" : "fr-FR";
  const format = (centimes: number) => ({ style: "currency", currency: "EUR", minimumFractionDigits: centimes ? 2 : 0 }) as const;
  const euros = (centimes: number) => new Intl.NumberFormat(locale, format(centimes)).format(centimes / 100);
  const parAn = (prix: number) => Math.round(prix * 0.96) * 10; // 12 mois à -20 %, au dixième d'euro
  // Les chiffres roulent quand on change de rythme ; le prix lu à voix haute reste un texte simple.
  const mois = PRIX.map((prix) => annuel ? Math.round(parAn(prix) / 12) : prix).map((prix, i) => (
    <Fragment key={i}><span className="fz-masque">{euros(prix)}</span><NumberFlow aria-hidden="true" value={prix / 100} locales={locale} format={format(prix)} /></Fragment>
  ));

  return (
    <>
      <section className="offres" aria-labelledby="offres-titre">
        <h1 id="offres-titre">{t.titre}</h1>
        <p className="offres-intro">{t.description}</p>
        <div className="offres-rythme" role="group" aria-label={t.paiement}>
          <button type="button" aria-pressed={annuel} onClick={() => setAnnuel(true)}>{t.annuel} <b>{lang === "en" ? "−20%" : "−20\u00a0%"}</b></button>
          <button type="button" aria-pressed={!annuel} onClick={() => setAnnuel(false)}>{t.mensuel}</button>
        </div>
        <div className="offres-cartes">
          {t.plans.map((p, i) => (
            <article key={p.nom} className={`offre ${i === 1 ? "offre-voulue" : ""}`} aria-labelledby={`offre-${i}`}>
              <h2 id={`offre-${i}`}>{p.nom}</h2>
              <p className="offre-prix">{mois[i]} <small>{i ? t.parMois : t.toujours}</small></p>
              <p className="offre-total">{!i ? "" : annuel ? t.totalAn(euros(parAn(PRIX[i]))) : t.totalMois}</p>
              <p className="offre-tag">{i === 1 && <b>{t.recommande}</b>}{p.tag}</p>
              <Link className={`fz-btn ${i === 1 ? "" : "offre-clair"}`} href="/login.html">{p.bouton}</Link>
              <ul>{p.inclus.map((f) => <li key={f}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l5 5 9-11" /></svg>{f}</li>)}</ul>
              {i === 2 && (
                <div className="offre-applis">
                  <p>{t.applis}</p>
                  <ul>{RELIES.map(([nom, fr, en]) => <li key={nom}><span aria-hidden="true"><LogoIntegration g={INTEGRATIONS.find((g) => g.nom === nom)!} /></span>{lang === "en" ? en : fr}</li>)}</ul>
                </div>
              )}
              {p.lancement && <p className="offre-lancement">{p.lancement}</p>}
              <Mer rang={i} />
            </article>
          ))}
        </div>
      </section>
      <Comparaison lang={lang} prix={mois} facture={annuel ? t.annuel : t.mensuel} />
    </>
  );
}
