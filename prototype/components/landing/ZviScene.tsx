"use client";

// Dernière partie de l'accueil (24 déc. 2026, vision de Damien : une vague de pixels sur fond blanc) :
// 1. Zvi arrive en surfant, la vague recouvre tout, puis une seule phrase fait sortir six vrais widgets, un par morceau de phrase ;
//    le défilement commande, dans les deux sens. 2. Six autres phrases, chacune dans sa petite mer. 3. Les quatre Zvi, à choisir.
// Uniquement des actions réelles : cf. supabase/functions/ia/outils-zvi.ts (dix au plus par demande).
import { COULEUR_DE, Zvi, type Expression, type Forme } from "@/chat/zvi";
import { useEffect, useRef, useState } from "react";
import type { Langue } from "@/lib/langue";
import { animer, borne, creerMer, doux, freine, houle, mix } from "./zvi-mer";
import "@/chat/zvi.css";
import "./zvi-scene.css";

const TXT = {
  fr: {
    guillemets: ["« ", " »"], titre: "Ton assistant IA.", moi: "Moi, c’est Zvi.",
    phrase: ["Mon partiel de droit est dans 12 jours : ", "ajoute le compte à rebours, ", "note mes tâches, ", "écris ma fiche, ", "ouvre mon cours, ", "dis‑moi quoi revoir ", "et lance une marée de 25 minutes."],
    dits: ["12 jours, c’est noté.", "Tes tâches sont là.", "Ta fiche est prête.", "Ton cours est ouvert.", "8 cartes à revoir.", "La mer monte."],
    alts: ["Compte à rebours : partiel de droit, 12 jours", "Tâches de révision", "Fiche de droit civil", "Tes cours, chapitre 1", "Révisions : 8 cartes à revoir", "Marée de focus, 25 minutes"],
    bilan: "Une phrase. Six widgets prêts.",
    suite: "Et ce n’est pas tout.", suiteTexte: "Parle-lui comme à un ami. Il agit dans ton tableau, puis te dit ce qu’il a fait.",
    cartes: [
      ["Qu’est-ce que j’ai aujourd’hui ?", "Il fait le point sur tes tâches et tes échéances."],
      ["Mets mon cours de droit lundi à 10 h.", "Il remplit, déplace et corrige ton agenda."],
      ["Explique-moi ce passage.", "Il lit ton chapitre et répond à partir de ton cours."],
      ["Range ta réponse dans mes notes.", "Il crée, complète et réécrit tes notes."],
      ["Passe en mode Chill.", "Il change de mode, de page, et ouvre le bon widget."],
      ["Agrandis mon agenda.", "Il ajoute, déplace, agrandit ou retire tes widgets."],
    ],
    choix: "Choisis ton Zvi.", noms: ["Original", "Chat", "Chien", "Dauphin"],
    bonjours: ["Prêt quand tu veux.", "Je veille pendant que tu révises.", "Je te rapporte tes tâches.", "On plonge dans tes cours ?"],
    offre: "Zvi et ses quatre personnages font partie de l’offre Worker.",
    mails: "Mails : Zvi lit et envoie tes mails Gmail, en bêta pour quelques testeurs.",
  },
  en: {
    guillemets: ["“", "”"], titre: "Your AI assistant.", moi: "I’m Zvi.",
    phrase: ["My law midterm is in 12 days: ", "add the countdown, ", "write down my tasks, ", "write my summary, ", "open my class, ", "tell me what to review ", "and start a 25-minute tide."],
    dits: ["12 days, got it.", "Your tasks are in.", "Your summary is ready.", "Your class is open.", "8 cards to review.", "The sea is rising."],
    alts: ["Countdown: law midterm, 12 days", "Study tasks", "Civil law summary", "Your classes, chapter 1", "Review: 8 cards due", "Focus tide, 25 minutes"],
    bilan: "One sentence. Six widgets ready.",
    suite: "And that’s not all.", suiteTexte: "Talk to him like a friend. He works on your board, then tells you what he did.",
    cartes: [
      ["What do I have today?", "He sums up your tasks and what’s due."],
      ["Put my law class on Monday at 10.", "He fills in, moves and fixes your calendar."],
      ["Explain this passage.", "He reads your chapter and answers from your class."],
      ["Save your answer in my notes.", "He creates, expands and rewrites your notes."],
      ["Switch to Chill mode.", "He changes mode, page, and opens the right widget."],
      ["Make my calendar bigger.", "He adds, moves, resizes or removes your widgets."],
    ],
    choix: "Choose your Zvi.", noms: ["Original", "Cat", "Dog", "Dolphin"],
    bonjours: ["Ready when you are.", "I’ll keep watch while you study.", "I’ll fetch your tasks.", "Shall we dive into your classes?"],
    offre: "Zvi and his four characters are part of the Worker plan.",
    mails: "Email: Zvi reads and sends your Gmail messages, in beta for a few testers.",
  },
} satisfies Record<Langue, unknown>;
type Textes = (typeof TXT)["fr"];
// Page « tableau étudiant » (Etudiant.tsx) : même scène, textes tournés vers les études.
const ETUDES: Record<Langue, Textes> = {
  fr: { ...TXT.fr, titre: "Ton binôme IA.", suiteTexte: "Parle-lui comme à un ami. Il agit dans ton tableau étudiant, puis te dit ce qu’il a fait.", mails: "Le tableau étudiant, lui, est gratuit." },
  en: { ...TXT.en, titre: "Your study buddy.", suiteTexte: "Talk to him like a friend. He works on your student dashboard, then tells you what he did.", mails: "The student dashboard itself is free." },
};

const Perso = ({ forme, pixel, expression, vivant }: { forme: Forme; pixel: number; expression?: Expression; vivant?: boolean }) =>
  <Zvi forme={forme} couleur={COULEUR_DE[forme]} pixel={pixel} expression={expression} vivant={vivant} />;

// Les six widgets, dans l'ordre de la phrase, et la couleur de la mer à chaque étape (la première : avant tout widget).
const WIDGETS = [["compte", "s-minimal-compte"], ["taches", "s-glow-taches"], ["notes", "s-glass-notes"], ["cahier", "s-glow-cahier"], ["revisions", "s-glow-revisions"], ["maree", "s-pixel-maree"]];
const MERS = [0, 1, 1, 0, 3, 2, 4];
const DEPART = 0.33, PAS = 0.095, debut = (k: number) => DEPART + k * PAS;

function Vague({ t, photos }: { t: Textes; photos: string }) {
  const piste = useRef<HTMLDivElement>(null), scene = useRef<HTMLDivElement>(null), toile = useRef<HTMLCanvasElement>(null), fondu = useRef<HTMLDivElement>(null);
  const titre = useRef<HTMLHeadingElement>(null), travail = useRef<HTMLDivElement>(null), phrase = useRef<HTMLParagraphElement>(null), bento = useRef<HTMLDivElement>(null), zvi = useRef<HTMLDivElement>(null);
  const [tel, setTel] = useState(false);
  const [humeur, setHumeur] = useState<Expression>("idle");
  const [bulle, setBulle] = useState({ texte: -1, vue: false }); // -1 : se présente, sinon l'étape ; le texte reste pendant qu'elle s'efface
  const [fini, setFini] = useState(false);

  useEffect(() => {
    const s = scene.current!, z = zvi.current!, mer = creerMer(toile.current!), calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cartes = [...bento.current!.children] as HTMLElement[], mots = [...phrase.current!.querySelectorAll("span")];
    let L = 0, H = 0, cs = 1, petit = false, centres: number[] = [], grands: { e: number; x: number; y: number }[] = [];
    let p = 0, vx = 0, haut = 0, dite = -2, etat: Expression = "idle", bout = false;

    // Téléphone : la barre d'adresse qui se replie change la hauteur de la fenêtre dans certains navigateurs. La scène se refaisait à
    // chaque pas (mer tirée au hasard, titre déplacé) et tremblait. Sa hauteur est donc figée dès qu'elle approche de l'écran.
    let large = 0;
    const caler = () => {
      const q = piste.current!, tenir = !calme && innerWidth < 900;
      if (tenir && large === innerWidth && q.getBoundingClientRect().top < innerHeight) return;
      large = innerWidth;
      q.style.height = tenir ? `${innerHeight * 7.2}px` : ""; s.style.height = tenir ? `${innerHeight}px` : "";
    };
    const mesurer = () => {
      L = s.clientWidth; H = s.clientHeight; petit = L < 900; cs = petit ? 14 : Math.max(14, Math.round(L / 66));
      setTel(petit); mer.taille(L, H, cs);
      const o = s.getBoundingClientRect(), avant = cartes.map((c) => c.style.transform);
      cartes.forEach((c) => { c.style.transform = "none"; });
      const places = cartes.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, l: r.width, h: r.height }; });
      cartes.forEach((c, k) => { c.style.transform = avant[k]; });
      centres = places.map((q) => (petit ? L / 2 : q.x));
      // Téléphone : chaque widget arrive en grand, puis rejoint sa place dans le petit tableau.
      const bas = Math.max(...places.map((q) => q.y + q.h / 2)), grand = Math.min(240, Math.max(110, H * 0.85 - bas - 86));
      grands = places.map((q) => ({ e: Math.min((L - 40) / q.l, grand / q.h), x: L / 2 - q.x, y: bas + 18 + grand / 2 - q.y }));
    };
    // Part de l'écran sous l'eau : une mer au départ, tout l'écran, puis un filet pendant que la phrase s'exécute.
    const niveau = () => {
      let n = mix(0.24, 0.3, borne(p, 0, 0.12));
      n = mix(n, 1.22, doux(borne(p, 0.12, 0.21)));
      n = mix(n, petit ? 0.14 : 0.115, doux(borne(p, 0.215, 0.315)));
      return mix(n, -0.12, doux(borne(p, 0.93, 1)));
    };
    const image = (temps: number, dt: number) => {
      const r = piste.current!.getBoundingClientRect(), cible = calme ? 0.91 : borne(-r.top, 0, r.height - H);
      p += (cible - p) * (calme ? 1 : 1 - Math.exp(-dt / 0.09)); // la scène suit le défilement en douceur
      const n = niveau(), base = n * H, calmer = Math.min(1, 0.55 + Math.abs(p - 0.2) * 0.6);
      const bosses = centres.map((x, k) => [x, Math.sin(Math.PI * borne(p, debut(k) - 0.02, debut(k) + 0.075)) * H * (petit ? 0.035 : 0.13)]).filter((b) => b[1] > 0);
      const crete = (x: number) => bosses.reduce((h, [cx, b]) => h + b * Math.exp(-(((x - cx) / (L * (petit ? 0.3 : 0.1))) ** 2)), base + houle(x / cs, temps) * cs * calmer);
      const e = Math.min(6, Math.max(0, (p - DEPART) / PAS + 1)), i = Math.floor(e);
      mer.peindre(temps, dt, crete, MERS[i], MERS[Math.min(6, i + 1)], doux(borne(e - i, 0.72, 1)));

      fondu.current!.style.opacity = borne(n, 0.84, 0.98).toFixed(3);
      if (!calme) titre.current!.style.visibility = p < 0.21 ? "visible" : "hidden";
      travail.current!.style.visibility = p > 0.205 ? "visible" : "hidden";
      let etape = -1;
      cartes.forEach((c, k) => {
        const q = freine(borne(p, debut(k), debut(k) + 0.062)), y = (1 - q) * H * (petit ? 0.75 : 0.95);
        if (p >= debut(k)) etape = k;
        c.style.visibility = q > 0 ? "inherit" : "hidden";
        c.style.willChange = p > debut(k) - PAS && q < 1 ? "transform" : "auto"; // son propre calque seulement pendant qu'elle bouge
        if (!petit) { c.style.transform = `translateY(${y.toFixed(1)}px)`; return; }
        const G = grands[k], gros = 1 - doux(borne(p, debut(k) + PAS - 0.024, debut(k) + PAS + 0.012));
        c.style.zIndex = gros > 0 ? "9" : "0";
        c.style.transform = `translate(${(G.x * gros).toFixed(1)}px, ${(G.y * gros + y).toFixed(1)}px) scale(${mix(1, G.e, gros).toFixed(3)})`;
      });
      mots.forEach((m, k) => m.toggleAttribute("data-dit", k === 0 ? p > 0.27 : p >= debut(k - 1) - 0.012));

      // Zvi surfe vers le widget qui sort, posé sur la crête.
      const but = p < 0.2 ? mix(-0.08, 0.5, doux(borne(p, 0, 0.11))) * L : etape < 0 ? L * 0.2 : Math.min(L - (petit ? 215 : 260), Math.max(50, centres[etape] - L * (petit ? 0.32 : 0.09)));
      vx += (but - vx) * (calme ? 1 : 1 - Math.exp(-dt / 0.22));
      haut += (Math.max(14, Math.min(crete(vx) - cs * 0.6, H - 150)) - haut) * (calme ? 1 : 1 - Math.exp(-dt / 0.06));
      z.style.transform = `translate(${vx.toFixed(1)}px, ${(H - haut).toFixed(1)}px)`;
      const parle = etape >= 0 && p > debut(etape) + 0.03 && p < 0.93 ? etape : p > 0.075 && p < 0.115 ? -1 : -2;
      if (parle !== dite) { dite = parle; setBulle((b) => ({ texte: parle > -2 ? parle : b.texte, vue: parle > -2 })); }
      const h: Expression = parle > -2 || p > 0.93 ? "opened" : etape >= 0 ? "waiting" : "idle";
      if (h !== etat) setHumeur((etat = h));
      if (p > 0.9 !== bout) setFini((bout = !bout));
    };

    caler(); mesurer();
    addEventListener("resize", caler);
    const taille = new ResizeObserver(() => { mesurer(); if (calme) image(1, 1); });
    taille.observe(s);
    // Les photos se chargent avant d'arriver sur la scène.
    const avance = new IntersectionObserver((es) => {
      if (!es.some((x) => x.isIntersecting)) return;
      avance.disconnect();
      for (const im of bento.current!.querySelectorAll("img")) { im.loading = "eager"; im.decode?.().catch(() => {}); }
    }, { rootMargin: "1500px" });
    avance.observe(piste.current!);
    const arreter = animer(s, image);
    return () => { arreter(); removeEventListener("resize", caler); taille.disconnect(); avance.disconnect(); };
  }, []);

  return (
    <div ref={piste} className="zs-piste">
      <div ref={scene} className="zs-scene">
        <h2 ref={titre} id="fz-s4-titre" className="zs-titre">{t.titre}</h2>
        <div ref={travail} className="zs-travail">
          <div className="zs-cadre">
            <div>
              <p ref={phrase} className="zs-phrase">{t.guillemets[0]}{t.phrase.map((m) => <span key={m}>{m}</span>)}{t.guillemets[1]}</p>
              <p className="zs-bilan" data-visible={fini || undefined}>{t.bilan}</p>
            </div>
            <div ref={bento} className="zs-bento">
              {WIDGETS.map(([id, nom], k) => (
                // eslint-disable-next-line @next/next/no-img-element
                <div key={id} className={`zs-w-${id}`}><img src={`${photos}${nom}.webp`} alt={t.alts[k]} loading="lazy" /></div>
              ))}
            </div>
          </div>
        </div>
        <canvas ref={toile} className="zs-mer" aria-hidden="true" />
        <div ref={fondu} className="zs-fondu" aria-hidden="true" />
        <div ref={zvi} className="zs-zvi" aria-hidden="true">
          <Perso forme="original" pixel={tel ? 4 : 6} expression={humeur} />
          <p className="zs-bulle" data-visible={bulle.vue || undefined}>{bulle.texte < 0 ? t.moi : t.dits[bulle.texte]}</p>
        </div>
      </div>
    </div>
  );
}

// Une petite mer en bas d'une carte : elle monte à l'arrivée et le personnage en sort, posé sur la crête.
const CARTES: [Forme, number][] = [["chien", 1], ["dauphin", 0], ["chat", 2], ["original", 4], ["chat", 3], ["dauphin", 0]];
function PetiteMer({ forme, palette, rang }: { forme: Forme; palette: number; rang: number }) {
  const boite = useRef<HTMLDivElement>(null), toile = useRef<HTMLCanvasElement>(null), perso = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const b = boite.current!, mer = creerMer(toile.current!), cs = 11, calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let l = 0, h = 0, monte = -0.12 * (rang % 3); // les cartes d'une rangée se remplissent l'une après l'autre
    const image = (t: number, dt: number) => {
      monte = calme ? 1 : Math.min(1, monte + dt / 1.1);
      const q = freine(Math.max(0, monte)), decale = t + rang * 7, crete = (x: number) => q * h * 0.46 + houle(x / cs + rang * 9, decale) * cs * 0.6 - (1 - q) * 40;
      mer.peindre(decale, dt, crete, palette);
      const sort = freine(borne(monte, 0.35, 1));
      perso.current!.style.transform = `translate(${(l * 0.74).toFixed(1)}px, ${(h - crete(l * 0.74) + (forme === "dauphin" ? -14 : 0) + (1 - sort) * 110).toFixed(1)}px)`;
    };
    const taille = new ResizeObserver(() => { l = b.clientWidth; h = b.clientHeight; mer.taille(l, h, cs); if (calme) image(1, 1); });
    taille.observe(b);
    const arreter = animer(b, image);
    return () => { arreter(); taille.disconnect(); };
  }, [forme, palette, rang]);
  return (
    <div ref={boite} className="zs-petite" aria-hidden="true">
      <span ref={perso}><Perso forme={forme} pixel={5} vivant={forme !== "dauphin"} /></span>
      <canvas ref={toile} className="zs-mer" />
    </div>
  );
}

// Le final : les quatre Zvi sur la même mer. Choisir l'un d'eux donne sa couleur à l'eau.
const QUATRE: [Forme, number][] = [["original", 3], ["chat", 2], ["chien", 1], ["dauphin", 0]];
function Equipe({ t }: { t: Textes }) {
  const boite = useRef<HTMLDivElement>(null), toile = useRef<HTMLCanvasElement>(null);
  const [choisi, setChoisi] = useState(0);
  const [tel, setTel] = useState(false);
  const voulu = useRef(0);
  useEffect(() => { voulu.current = choisi; }, [choisi]);
  useEffect(() => {
    const b = boite.current!, mer = creerMer(toile.current!), persos = [...b.querySelectorAll<HTMLElement>(".zs-choix")], calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let l = 0, h = 0, cs = 14, de = 0, vers = 0, passe = 1;
    const sauts = [0, 0, 0, 0];
    const image = (temps: number, dt: number) => {
      if (voulu.current !== vers && passe >= 1) { de = vers; vers = voulu.current; passe = 0; sauts[vers] = 1; }
      passe = calme ? 1 : Math.min(1, passe + dt / 0.8);
      const base = h * 0.58, crete = (x: number) => base + houle(x / cs, temps) * cs * 0.8;
      mer.peindre(temps, dt, crete, QUATRE[de][1], QUATRE[vers][1], doux(passe), true);
      persos.forEach((e, k) => {
        sauts[k] = calme ? 0 : Math.max(0, sauts[k] - dt / 0.6);
        const x = l * (k + 0.5) / 4;
        e.style.transform = `translate(${x.toFixed(1)}px, ${(h - crete(x) + cs * 0.6 - Math.sin(sauts[k] * Math.PI) * 60).toFixed(1)}px)`;
      });
    };
    const taille = new ResizeObserver(() => { l = b.clientWidth; h = b.clientHeight; cs = l < 900 ? 11 : Math.max(14, Math.round(l / 80)); setTel(l < 900); mer.taille(l, h, cs); if (calme) image(1, 1); });
    taille.observe(b);
    const arreter = animer(b, image);
    // Mouvement réduit : une image par choix, sans animation.
    const clic = () => { if (calme) requestAnimationFrame(() => image(1, 1)); };
    b.addEventListener("click", clic);
    return () => { arreter(); taille.disconnect(); b.removeEventListener("click", clic); };
  }, []);
  return (
    <div className="zs-equipe">
      <h2>{t.choix}</h2>
      <p className="zs-bonjour" aria-live="polite">{t.bonjours[choisi]}</p>
      <div ref={boite} className="zs-large">
        <canvas ref={toile} className="zs-mer" aria-hidden="true" />
        {QUATRE.map(([forme], k) => (
          <button key={forme} type="button" className="zs-choix" aria-pressed={k === choisi} onClick={() => setChoisi(k)}>
            <Perso forme={forme} pixel={tel ? 4 : 8} expression={k === choisi ? "opened" : "idle"} vivant />
            <span>{t.noms[k]}</span>
          </button>
        ))}
      </div>
      <p className="zs-offre">{t.offre}<br />{t.mails}</p>
    </div>
  );
}

export default function ZviScene({ lang, etudes }: { lang: Langue; etudes?: boolean }) {
  const t = (etudes ? ETUDES : TXT)[lang];
  return (
    <section className="fz-s4" aria-labelledby="fz-s4-titre">
      <Vague t={t} photos={lang === "en" ? "/landing/tour/en/" : "/landing/tour/"} />
      <div className="zs-suite">
        <h2>{t.suite}</h2>
        <p>{t.suiteTexte}</p>
        <ul className="zs-cartes">
          {t.cartes.map(([dire, texte], k) => (
            <li key={dire}>
              <h3>{t.guillemets[0]}{dire}{t.guillemets[1]}</h3>
              <p>{texte}</p>
              <PetiteMer forme={CARTES[k][0]} palette={CARTES[k][1]} rang={k} />
            </li>
          ))}
        </ul>
      </div>
      <Equipe t={t} />
    </section>
  );
}
