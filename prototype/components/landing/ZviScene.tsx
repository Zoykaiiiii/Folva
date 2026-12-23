"use client";

// Dernière partie de l'accueil (22 déc. 2026, planche « Landing : la partie Zvi » du canvas, intro A et démo 1) :
// 1. « Ton assistant IA. » se remplit au défilement, puis Zvi saute de mot en mot et se présente ; 2. démo façon keynote :
// une demande géante s'écrit à gauche, un personnage fait l'action dans le widget à droite ; 3. ce que Zvi sait faire
// (uniquement des actions réelles, cf. outils-zvi.ts), un personnage sort de derrière chaque carte.
import { COULEUR_DE, Zvi, type Expression, type Forme } from "@/chat/zvi";
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Langue } from "@/lib/langue";
import "@/chat/zvi.css";
import "./zvi-scene.css";

// Textes en français et en anglais (la page passe la langue choisie par proxy.ts d'après le navigateur).
const TXT = {
  fr: {
    titre: "Ton assistant IA.", sauts: [[0, 1, "haut"], [4, 7, "bas"], [10, 12, "bas"], [14, 16, "haut"]], bonjour: "Bonjour. Moi, c’est Zvi.", dans: "Ton assistant dans Folva.",
    demandes: [
      "Ajoute « Relire le chapitre 4 » à mes tâches pour demain",
      "Lance 25 minutes de focus",
      "Ajoute mon partiel de droit vendredi à 9 h",
      "Résume le chapitre 4 dans mes notes",
    ],
    reponses: ["C’est noté pour demain.", "C’est parti, 25 minutes.", "Ajouté à ton agenda, vendredi 9 h.", "Voilà, l’essentiel est dans tes notes."],
    widgets: ["Tâches", "Minuteur focus", "Agenda", "Notes"],
    taches: ["Envoyer le dossier de stage", "Réviser les flashcards de droit", "Relire le chapitre 4"], auj: "Auj.", demain: "Demain",
    jeu: "Jeu.", ven: "Ven.", cours: "Cours de droit des contrats", partiel: "Partiel de droit",
    aFaire: (n: number) => `${n} à faire`, enCours: "En cours", pret: "Prêt", semaine: "Cette semaine", notes: (n: number) => `${n} note`,
    tuDemandes: "Tu demandes", reflechit: "Zvi réfléchit", essentiel: "Chapitre 4 — l’essentiel", vide: "Aucune note pour l’instant.",
    lire: "Lire la démo", pause: "Pause", lecture: "Lecture", aller: (n: number) => `Aller à la demande ${n}`,
    capTitre: "Ce que Zvi fait pour toi.", capTexte: "Une phrase suffit. Zvi agit sur tes widgets, et te dit toujours ce qu’il a fait.",
    capacites: [
      ["Tâches", "Il ajoute, coche, modifie et date tes tâches. « Qu’est-ce que j’ai aujourd’hui ? » suffit."],
      ["Focus", "Il lance, met en pause ou arrête ton minuteur de concentration, sans que tu lâches ton cours."],
      ["Agenda et comptes à rebours", "Il note tes cours, tes partiels et tes rendez-vous, et compte les jours jusqu’à l’examen."],
      ["Notes", "Il crée, complète et réécrit tes notes, et y range ses réponses quand tu le lui demandes."],
      ["Cours et révisions", "Il ouvre le bon cours au bon chapitre, lit un passage avec toi et fait le point sur tes révisions."],
      ["Ton tableau", "Il ajoute, déplace, agrandit ou retire tes widgets, et change de page pour toi."],
    ],
    mails: "Mails : Zvi lit et envoie tes mails Gmail, en bêta pour quelques testeurs.",
    offre: "Zvi et ses quatre personnages (original, chat, chien, dauphin) font partie de l’offre Worker.",
  },
  en: {
    titre: "Your AI assistant.", sauts: [[0, 1, "haut"], [5, 7, "haut"], [8, 11, "bas"], [14, 16, "bas"]], bonjour: "Hi. I’m Zvi.", dans: "Your assistant in Folva.",
    demandes: [
      "Add “Reread chapter 4” to my tasks for tomorrow",
      "Start 25 minutes of focus",
      "Add my law midterm Friday at 9 am",
      "Summarize chapter 4 in my notes",
    ],
    reponses: ["Got it, it’s on for tomorrow.", "Here we go, 25 minutes.", "Added to your calendar, Friday 9 am.", "Done, the key points are in your notes."],
    widgets: ["Tasks", "Focus timer", "Calendar", "Notes"],
    taches: ["Send the internship application", "Review law flashcards", "Reread chapter 4"], auj: "Today", demain: "Tomorrow",
    jeu: "Thu", ven: "Fri", cours: "Contract law class", partiel: "Law midterm",
    aFaire: (n: number) => `${n} to do`, enCours: "Running", pret: "Ready", semaine: "This week", notes: (n: number) => `${n} note${n === 1 ? "" : "s"}`,
    tuDemandes: "You ask", reflechit: "Zvi is thinking", essentiel: "Chapter 4 — key points", vide: "No notes yet.",
    lire: "Play the demo", pause: "Pause", lecture: "Play", aller: (n: number) => `Go to request ${n}`,
    capTitre: "What Zvi does for you.", capTexte: "One sentence is enough. Zvi works on your widgets and always tells you what he did.",
    capacites: [
      ["Tasks", "He adds, checks off, edits and schedules your tasks. “What do I have today?” is all it takes."],
      ["Focus", "He starts, pauses or stops your focus timer, so you never leave your class notes."],
      ["Calendar and countdowns", "He adds your classes, exams and appointments, and counts the days until the exam."],
      ["Notes", "He creates, expands and rewrites your notes, and saves his answers there when you ask."],
      ["Classes and review", "He opens the right class at the right chapter, reads a passage with you and checks where your review stands."],
      ["Your board", "He adds, moves, resizes or removes your widgets, and switches pages for you."],
    ],
    mails: "Email: Zvi reads and sends your Gmail messages, in beta for a few testers.",
    offre: "Zvi and his four characters (original, cat, dog, dolphin) are part of the Worker plan.",
  },
} satisfies Record<Langue, unknown>;
type Textes = (typeof TXT)["fr"];
// Page « tableau étudiant » (components/landing/Etudiant.tsx) : même scène, mêmes gestes, textes tournés vers les études.
const ETUDES: Record<Langue, Textes> = {
  fr: { ...TXT.fr,
    titre: "Ton binôme IA.", sauts: [[0, 1, "haut"], [2, 3, "bas"], [6, 7, "bas"], [11, 13, "haut"]], dans: "L’assistant IA de ton tableau étudiant.",
    demandes: ["Ajoute « Relire le chapitre 4 » à mes tâches pour demain", "Lance 25 minutes de révision", "Ajoute mon partiel de droit vendredi à 9 h", "Résume le chapitre 4 dans mes notes"],
    taches: ["Rendre le dossier d’histoire", "Réviser les flashcards de droit", "Relire le chapitre 4"],
    capTitre: "Ce que Zvi fait pour tes études.", capTexte: "Une phrase suffit. Zvi agit sur ton tableau étudiant, et te dit toujours ce qu’il a fait.",
    capacites: [
      ["Devoirs et lectures", "Il ajoute ce que tu dois rendre, le date et le coche. « Qu’est-ce que j’ai aujourd’hui ? » suffit."],
      ["Sessions de révision", "Il lance, met en pause ou arrête ton minuteur, sans que tu lâches ton cours."],
      ["Partiels et examens", "Il note tes cours et tes partiels dans l’agenda, et compte les jours jusqu’à l’examen."],
      ["Notes de cours", "Il crée, complète et réécrit tes notes, et y range ses réponses quand tu le lui demandes."],
      ["Cours et flashcards", "Il ouvre le bon cours au bon chapitre, lit un passage avec toi et fait le point sur tes révisions."],
      ["Ton tableau étudiant", "Il ajoute, déplace, agrandit ou retire tes widgets quand le semestre change."],
    ],
    mails: "Le tableau étudiant, lui, est gratuit.",
  },
  en: { ...TXT.en,
    titre: "Your study buddy.", sauts: [[0, 1, "haut"], [5, 6, "bas"], [9, 10, "bas"], [15, 16, "bas"]], dans: "The AI assistant in your student dashboard.",
    demandes: ["Add “Reread chapter 4” to my tasks for tomorrow", "Start a 25-minute study session", "Add my law midterm Friday at 9 am", "Summarize chapter 4 in my notes"],
    taches: ["Hand in the history essay", "Review law flashcards", "Reread chapter 4"],
    capTitre: "What Zvi does for your studies.", capTexte: "One sentence is enough. Zvi works on your student dashboard and always tells you what he did.",
    capacites: [
      ["Assignments and readings", "He adds what’s due, dates it and checks it off. “What do I have today?” is all it takes."],
      ["Study sessions", "He starts, pauses or stops your timer, so you never leave your class notes."],
      ["Midterms and finals", "He adds your classes and exams to the calendar, and counts the days until each exam."],
      ["Class notes", "He creates, expands and rewrites your notes, and saves his answers there when you ask."],
      ["Classes and flashcards", "He opens the right class at the right chapter, reads a passage with you and checks where your review stands."],
      ["Your student dashboard", "He adds, moves, resizes or removes your widgets when the semester changes."],
    ],
    mails: "The student dashboard itself is free.",
  },
};
const LIGNES = [94, 80, 88, 62]; // largeur en % des lignes de la note
const DUREE = 6500; // une demande : frappe 0-2 s, réflexion 2,2-3 s, action 3-6 s, sortie 6-6,5 s
const FOCUS = 1500;
const VITESSE = 1.6; // la démo tourne 1,6 fois plus vite que les temps ci-dessus (≈ 4 s par demande)

// Le personnage de chaque demande, puis celui de chaque carte avec sa réaction.
const ACTEURS: Forme[] = ["chien", "chat", "dauphin", "original"];
const CARTES: [Forme, Expression][] = [["chien", "opened"], ["chat", "focus"], ["dauphin", "opened"], ["original", "opened"], ["chien", "waiting"], ["chat", "opened"]];

const borne = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const mix = (a: number, b: number, q: number) => a + (b - a) * q;
const freine = (q: number) => 1 - Math.pow(1 - q, 3);
const Perso = ({ forme, pixel, expression }: { forme: Forme; pixel: number; expression?: Expression }) =>
  <Zvi forme={forme} couleur={COULEUR_DE[forme]} pixel={pixel} expression={expression} />;

function useTelephone() {
  const [petit, setPetit] = useState(false);
  useEffect(() => {
    const m = matchMedia("(max-width: 599px)"), maj = () => setPetit(m.matches);
    maj();
    m.addEventListener("change", maj);
    return () => m.removeEventListener("change", maj);
  }, []);
  return petit;
}

// Icônes des 6 capacités, dans l'ordre de TXT.capacites.
const ICONES = [
  <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8.5 12.2l2.4 2.3 4.6-5" /></>,
  <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9.5 2.5h5" /></>,
  <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  <><path d="M6 3.5h9l3.5 3.5v13.5H6z" /><path d="M9 11h6M9 15h4" /></>,
  <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /></>,
  <><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><path d="M17 14v6M14 17h6" /></>,
];

// Intro A : la scène reste collée pendant le défilement. Le titre se remplit lettre à lettre ; ensuite le défilement choisit
// le mot où Zvi doit être, et il y va saut par saut, à sa vitesse (jamais figé en l'air). Remonter la page le fait repartir.
const LARGEUR = 11; // cases du Zvi original
const IntroZvi = memo(function IntroZvi({ t }: { t: Textes }) {
  const TITRE = t.titre, SAUTS = t.sauts;
  const bloc = useRef<HTMLDivElement>(null), titre = useRef<HTMLHeadingElement>(null), zvi = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const [vu, setVu] = useState(false);
  const [places, setPlaces] = useState<{ pixel: number; points: [number, number][] } | null>(null);
  const [etape, setEtape] = useState(0); // 0 : hors écran, 1 à 4 : posé sur le mot
  const [parle, setParle] = useState(false);
  const enVol = useRef(false);

  useEffect(() => {
    const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduit) { setVu(true); setP(1); setEtape(SAUTS.length); }
    // Où se poser : le milieu de quelques lettres, à la hauteur des capitales ou des minuscules de Mona Sans.
    const mesurer = () => {
      const h = titre.current, texte = h?.firstChild, scene = h?.offsetParent?.getBoundingClientRect();
      if (!h || !texte || !scene) return;
      const taille = parseFloat(getComputedStyle(h).fontSize), zone = document.createRange();
      const points = SAUTS.map(([a, b, haut]): [number, number] => {
        zone.setStart(texte, a as number); zone.setEnd(texte, b as number);
        const r = zone.getBoundingClientRect();
        return [r.left - scene.left + r.width / 2, r.top - scene.top + r.height / 2 - taille * (haut === "haut" ? 0.365 : 0.163)];
      });
      const pixel = Math.min(7, Math.max(3, Math.round(taille / 18)));
      setPlaces({ pixel, points: [[-LARGEUR * pixel, points[0][1] + taille], ...points] });
    };
    let image = 0;
    const maj = () => {
      image = 0;
      const r = bloc.current?.getBoundingClientRect();
      if (r && !reduit) setP(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))));
    };
    const demander = () => { if (!image) image = requestAnimationFrame(maj); };
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVu(true); o.disconnect(); } }, { threshold: 0.2 });
    const taille = new ResizeObserver(mesurer);
    if (bloc.current) o.observe(bloc.current);
    if (titre.current) { taille.observe(titre.current); if (titre.current.offsetParent) taille.observe(titre.current.offsetParent); }
    document.fonts.ready.then(mesurer);
    maj();
    addEventListener("scroll", demander, { passive: true });
    addEventListener("resize", demander);
    return () => { o.disconnect(); taille.disconnect(); cancelAnimationFrame(image); removeEventListener("scroll", demander); removeEventListener("resize", demander); };
  }, [SAUTS]);

  const cible = [0.42, 0.52, 0.61, 0.7].filter((seuil) => p >= seuil).length;
  useEffect(() => {
    if (!places || etape === cible || enVol.current || !zvi.current) return;
    const suivante = etape + Math.sign(cible - etape), [x0, y0] = places.points[etape], [x1, y1] = places.points[suivante];
    const haut = places.pixel * (etape && suivante ? 12 : 22);
    const images = Array.from({ length: 13 }, (_, k) => { const q = k / 12; return { transform: `translate(${mix(x0, x1, q)}px, ${mix(y0, y1, q) - Math.sin(q * Math.PI) * haut}px)` }; });
    enVol.current = true;
    // En retard sur le défilement, il saute plus vite.
    const el = zvi.current, saut = el.animate(images, { duration: Math.abs(cible - etape) > 1 ? 260 : 400 });
    // La place d'arrivée est posée tout de suite : React ne la pose qu'une image plus tard, et Zvi clignotait à son ancienne place.
    saut.onfinish = () => { el.style.transform = images[12].transform; enVol.current = false; setEtape(suivante); };
  }, [places, etape, cible]);

  // Arrivé au bout, il se réjouit, puis dit bonjour avec la légende.
  const pose = etape === SAUTS.length, bonjour = pose && p >= 0.8;
  useEffect(() => {
    if (!bonjour) return;
    setParle(true);
    const fin = setTimeout(() => setParle(false), 1500);
    return () => { clearTimeout(fin); setParle(false); };
  }, [bonjour]);

  const w = 100 / TITRE.length, pf = borne(p, 0, 0.4) * (100 + w);
  const [x, y] = places?.points[etape] ?? [0, 0];

  return (
    <div ref={bloc} className={"zs-intro" + (vu ? " vu" : "")}>
      <div className="zs-scene">
        <div className="zs-groupe">
          {/* Texte d'un seul tenant (lisible par Google et les lecteurs d'écran) ; le remplissage lettre à lettre est un dégradé clippé au texte,
              dont le bord avance d'une largeur de lettre environ (w %) à chaque lettre remplie. */}
          <h2 ref={titre} id="fz-s4-titre" className="zs-titre"
            style={{ color: "transparent", WebkitBackgroundClip: "text", backgroundClip: "text",
              backgroundImage: `linear-gradient(90deg, #fff ${(pf - w).toFixed(2)}%, rgb(92 92 96) ${pf.toFixed(2)}%)` }}>
            {TITRE}
          </h2>
          {places && (
            <div ref={zvi} className="zs-zvi" data-etape={etape} style={{ transform: `translate(${x}px, ${y}px)` }}>
              <Perso forme="original" pixel={places.pixel} expression={parle ? "speaking" : pose && !bonjour ? "opened" : "idle"} />
              {etape > 0 && <span key={etape} className="zs-poussiere" style={{ "--px": `${places.pixel}px` } as CSSProperties}><i /><i /></span>}
            </div>
          )}
        </div>
        <div className="zs-legende" data-visible={bonjour || undefined}>
          <p>{t.bonjour}</p>
          <span>{t.dans}</span>
        </div>
      </div>
    </div>
  );
});

// L'eau du dauphin, en bas du widget Agenda, et les gouttes quand il en sort (à droite) puis y retombe (à gauche).
function Eau({ t, pixel }: { t: number; pixel: number }) {
  const niveau = borne(t, 1700, 2200) * (1 - borne(t, 4300, 5000));
  return (
    <>
      {niveau > 0 && <span className="zs-vagues">{Array.from({ length: 40 }, (_, j) => <i key={j} style={{ height: Math.round((pixel * 4 + Math.sin(j * 0.9 + t / 320) * pixel * 1.6) * niveau) }} />)}</span>}
      {([[2300, 88], [3700, 14]] as const).map(([debut, x]) => {
        const q = borne(t, debut, debut + 900);
        return q > 0 && q < 1 && Array.from({ length: 12 }, (_, j) => {
          const a = Math.PI * (0.12 + 0.76 * (j / 11)), d = freine(q) * pixel * (12 + (j * 5) % 9);
          return <i key={`${debut}-${j}`} className="zs-goutte" style={{ left: `${x}%`, width: pixel, height: pixel, opacity: 1 - q * q, transform: `translate(${Math.round(Math.cos(a) * d)}px, ${Math.round(q * q * pixel * 20 - Math.sin(a) * d)}px)` }} />;
        });
      })}
    </>
  );
}

// Les six cartes : une fois visibles, un personnage sort de derrière chacune, l'une après l'autre, puis tout se calme.
const Cartes = memo(function Cartes({ t, pixel }: { t: Textes; pixel: number }) {
  const liste = useRef<HTMLUListElement>(null);
  const [vus, setVus] = useState<boolean[]>([]);
  const [actifs, setActifs] = useState<boolean[]>([]);
  useEffect(() => {
    const cartes = [...(liste.current?.children ?? [])], minuteries: ReturnType<typeof setTimeout>[] = [];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setVus(cartes.map(() => true)); return; }
    const mettre = (k: number, oui: boolean) => (avant: boolean[]) => { const apres = [...avant]; apres[k] = oui; return apres; };
    let libre = 0; // l'heure à laquelle la prochaine carte peut s'allumer
    const o = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        o.unobserve(e.target);
        const k = cartes.indexOf(e.target), debut = Math.max(performance.now() + 150, libre);
        libre = debut + 450;
        minuteries.push(setTimeout(() => { setVus(mettre(k, true)); setActifs(mettre(k, true)); }, debut - performance.now()),
          setTimeout(() => setActifs(mettre(k, false)), debut - performance.now() + 1400));
      }
    }, { threshold: 0.6 });
    cartes.forEach((c) => o.observe(c));
    return () => { o.disconnect(); minuteries.forEach(clearTimeout); };
  }, []);
  return (
    <ul ref={liste} className="zs-cartes">
      {t.capacites.map(([titre, texte], k) => (
        <li key={titre} data-actif={actifs[k] || undefined}>
          <span className={"zs-surgit" + (vus[k] ? " vu" : "")}><span><Perso forme={CARTES[k][0]} pixel={pixel} expression={actifs[k] || CARTES[k][1] === "focus" ? CARTES[k][1] : "idle"} /></span></span>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONES[k]}</svg>
          <h3>{titre}</h3>
          <p>{texte}</p>
        </li>
      ))}
    </ul>
  );
});

export default function ZviScene({ lang, etudes }: { lang: Langue; etudes?: boolean }) {
  const t_ = (etudes ? ETUDES : TXT)[lang], DEMANDES = t_.demandes, REPONSES = t_.reponses, WIDGETS = t_.widgets;
  const demo = useRef<HTMLDivElement>(null);
  const telephone = useTelephone(), pixel = telephone ? 3 : 5;
  const [T, setT] = useState(0);
  const [lecture, setLecture] = useState(false);
  const [aEcran, setAEcran] = useState(true); // hors écran, la démo se met en attente : elle ne ralentit plus le défilement
  const [lance, setLance] = useState(false);

  // La démo démarre quand le cadre est bien visible. Mouvement réduit : pas de lecture auto, demande 1 déjà faite.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setT(3200); return; }
    const el = demo.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLance(true); setLecture(true); o.disconnect(); } }, { threshold: 0.45 });
    const v = new IntersectionObserver(([e]) => setAEcran(e.isIntersecting));
    o.observe(el); v.observe(el);
    return () => { o.disconnect(); v.disconnect(); };
  }, []);

  useEffect(() => {
    if (!lecture || !aEcran) return;
    let avant = performance.now(), image = requestAnimationFrame(function pas(maintenant) {
      // Le premier horodatage de requestAnimationFrame peut précéder performance.now() : jamais de pas négatif.
      // Pas calculé ici : React lit l'updater plus tard, quand avant a déjà bougé.
      const pas_ = VITESSE * Math.max(0, maintenant - avant);
      avant = maintenant;
      setT((x) => (x + pas_) % (4 * DUREE));
      image = requestAnimationFrame(pas);
    });
    return () => cancelAnimationFrame(image);
  }, [lecture, aEcran]);

  const i = Math.floor(T / DUREE), t = T % DUREE;
  const c = borne;
  const apres = t >= 3000, action = apres && t < 6000, frappe = lance && t < 2000;
  const n = frappe ? Math.floor(DEMANDES[i].length * Math.min(1, t / 1900)) : DEMANDES[i].length;
  const entree = lance ? c(t, 0, 500) : 1, sortie = c(t, 6000, 6500), op = Math.min(entree, 1 - sortie);
  const sec = i === 1 && apres ? Math.max(0, FOCUS - Math.floor((t - 3000) / 1000)) : FOCUS;

  const taches = [
    { texte: t_.taches[0], quand: "", fait: true, neuf: false },
    { texte: t_.taches[1], quand: t_.auj, fait: false, neuf: false },
    ...(i === 0 && t >= 2000 ? [{ texte: t_.taches[2], quand: t_.demain, fait: false, neuf: true }] : []),
  ];
  const evenements = [
    { jour: t_.jeu, heure: "10:00", titre: t_.cours, neuf: false },
    ...(i === 2 && apres ? [{ jour: t_.ven, heure: "09:00", titre: t_.partiel, neuf: true }] : []),
  ];
  const info = [t_.aFaire(apres ? 2 : 1), apres ? t_.enCours : t_.pret, t_.semaine, t_.notes(t >= 2100 ? 1 : 0)][i];
  // Les gestes, calés sur le même temps que la démo. `pas` : le petit rebond de la marche.
  const pas = (oui: boolean) => (oui && Math.floor(t / 180) % 2 ? -Math.ceil(pixel / 2) : 0);
  const pousse = freine(c(t, 2000, 3000)); // chien
  const bond = c(t, 1500, 2200), marche = c(t, 2200, 2900); // chat : saute sur le widget, puis marche jusqu'au milieu
  const vol = c(t, 2300, 3700), sorti = freine(c(t, 4000, 4500)); // dauphin
  const ecrit = c(t, 2100, 4100) * LIGNES.length, ligne = Math.min(LIGNES.length - 1, Math.floor(ecrit)); // original
  const aller = (j: number) => { setLance(true); setLecture(true); setT(j * DUREE); };
  const basculer = () => { if (!lance) { aller(0); return; } setLecture((x) => !x); };

  return (
    <section className="fz-s4" aria-labelledby="fz-s4-titre">
      <IntroZvi t={t_} />

      <div ref={demo} className="zs-demo">
        <div className="zs-barres" aria-hidden="true">
          {DEMANDES.map((d, j) => <span key={d}><i style={{ width: `${j < i ? 100 : j > i ? 0 : (t / DUREE) * 100}%` }} /></span>)}
        </div>

        <div className="zs-keynote">
          <div className="zs-gauche">
            <p className="zs-numero">{String(i + 1).padStart(2, "0")} / 04 · {t_.tuDemandes}</p>
            <p className="zs-demande" style={{ opacity: op }}>{DEMANDES[i].slice(0, n)}{frappe && <i className="zs-curseur" />}</p>
            <div className="zs-reponse" aria-live="polite">
              {t >= 2200 && t < 3000 && lance && <span className="zs-points" aria-label={t_.reflechit}><i /><i /><i /></span>}
              {(action || !lance) && <p key={i} className="zs-pop">{REPONSES[i]}</p>}
            </div>
          </div>

          <div className={`zs-carte zs-carte-${i}` + (action ? " zs-hl" : "")} style={{ opacity: op, transform: `translateY(${((1 - entree) * 40 - sortie * 40).toFixed(1)}px)` }}>
            <div className="zs-carte-tete"><b>{WIDGETS[i]}</b><span>{info}</span></div>
            {i === 0 && taches.map((x) => (
              <div key={x.texte} className={"zs-ligne" + (x.fait ? " zs-fait" : "")} style={x.neuf ? { transform: `translateX(${((1 - pousse) * 560).toFixed(1)}px)` } : undefined}>
                <span className="zs-case" /><span className="zs-l-texte">{x.texte}</span><span className="zs-quand">{x.quand}</span>
                {x.neuf && <span className="zs-acteur zs-chien" style={{ transform: `translateY(${pas(pousse < 0.97)}px)` }}><Perso forme="chien" pixel={pixel} expression={pousse < 0.97 ? "idle" : "opened"} /></span>}
              </div>
            ))}
            {i === 1 && bond > 0 && (
              <span className="zs-acteur zs-chat" style={{ left: `${mix(mix(118, 86, bond), 50, marche)}%`, transform: `translate(-50%, ${Math.round((1 - bond) * 260 - Math.sin(bond * Math.PI) * 190) + pas(marche > 0 && marche < 1)}px)${apres ? "" : " scaleX(-1)"}` }}>
                <Perso forme="chat" pixel={pixel} expression={apres ? "focus" : "idle"} />
              </span>
            )}
            {i === 1 && (
              <div className="zs-minuteur">
                <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="44" style={{ strokeDashoffset: 276.5 * (1 - sec / FOCUS) }} /></svg>
                <span>{String(Math.floor(sec / 60)).padStart(2, "0")}:{String(sec % 60).padStart(2, "0")}</span>
              </div>
            )}
            {i === 2 && evenements.map((x) => (
              <div key={x.titre} className={"zs-ligne" + (x.neuf ? " zs-neuf" : "")}>
                <span className="zs-heure"><small>{x.jour}</small><b>{x.heure}</b></span><span className="zs-trait" /><span className="zs-l-texte">{x.titre}</span>
              </div>
            ))}
            {i === 2 && (
              <span className="zs-bassin" aria-hidden="true">
                {vol > 0 && vol < 1 && <span className="zs-acteur" style={{ left: `${mix(88, 14, vol)}%`, bottom: `${(Math.sin(vol * Math.PI) * 82 - 18).toFixed(1)}%`, transform: `translateX(-50%) rotate(${((0.5 - vol) * 80).toFixed(1)}deg) scaleX(-1)` }}><Perso forme="dauphin" pixel={pixel} /></span>}
                {sorti > 0 && <span className="zs-acteur" style={{ left: "50%", bottom: pixel * 2, transform: `translate(-50%, ${((1 - sorti) * 140).toFixed(1)}%)` }}><Perso forme="dauphin" pixel={pixel} expression="opened" /></span>}
                <Eau t={t} pixel={pixel} />
              </span>
            )}
            {i === 3 && (t >= 2100
              ? <div className="zs-note"><b>{t_.essentiel}</b>{LIGNES.map((large, j) => (
                <span key={large} className="zs-trace" style={{ width: `${large}%` }}>
                  <i style={{ transform: `scaleX(${c(ecrit, j, j + 1)})` }} />
                  {j === ligne && <span className="zs-acteur zs-plume" style={{ left: `${c(ecrit, j, j + 1) * 100}%`, transform: `translate(-50%, ${pas(ecrit < LIGNES.length)}px)` }}><Perso forme="original" pixel={pixel - 1} expression={ecrit < LIGNES.length ? "idle" : "opened"} /></span>}
                </span>
              ))}</div>
              : <p className="zs-vide">{t_.vide}</p>)}
          </div>
        </div>

        <div className="zs-commandes">
          <button type="button" className="zs-lecture" onClick={basculer}>{!lance ? t_.lire : lecture ? t_.pause : t_.lecture}</button>
          {DEMANDES.map((d, j) => (
            <button key={d} type="button" className="zs-chap" aria-label={t_.aller(j + 1)} aria-current={i === j || undefined} onClick={() => aller(j)}><span /></button>
          ))}
        </div>
      </div>

      <div className="zs-capacites">
        <div className="zs-cap-tete">
          <h2>{t_.capTitre}</h2>
          <p>{t_.capTexte}</p>
        </div>
        <Cartes t={t_} pixel={telephone ? 3 : 4} />
        <p className="zs-mails">{t_.offre}<br />{t_.mails}</p>
      </div>
    </section>
  );
}
