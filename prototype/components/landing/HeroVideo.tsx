"use client";

// Vidéo du haut de l'accueil (22 déc. 2026) : le vrai dashboard filmé image par image (video/hero-lp-v4/film.cjs).
// Muette, en boucle, en pause hors écran. Sans JavaScript, en mouvement réduit ou si le navigateur refuse la lecture : une image fixe.
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Langue } from "@/lib/langue";
import "./hero-video.css";

const TXT = { fr: { pause: "Pause", lecture: "Lecture" }, en: { pause: "Pause", lecture: "Play" } } satisfies Record<Langue, unknown>;

export default function HeroVideo({ lang, alt }: { lang: Langue; alt: string }) {
  const film = `/landing/hero-dynamique${lang === "en" ? "-en" : ""}`; // le même film, tableau en anglais ou en français
  const video = useRef<HTMLVideoElement>(null), voulu = useRef(true);
  const [joue, setJoue] = useState(false), [fixe, setFixe] = useState(false);

  const lire = () => video.current!.play().catch((e: DOMException) => { if (e.name !== "AbortError") { voulu.current = false; setFixe(true); } });

  useEffect(() => {
    const v = video.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { voulu.current = false; setFixe(true); }
    const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (voulu.current) lire(); }, { threshold: 0.12 });
    o.observe(v);
    return () => o.disconnect();
  }, []);

  return (
    <div className="hv">
      <div className="hv-cadre" data-fixe={fixe || undefined}>
        <Image src={`${film}.webp`} alt={alt} fill loading="eager" fetchPriority="high" sizes="(max-width: 1300px) 100vw, 1252px" />
        <video ref={video} muted loop playsInline preload="none" aria-hidden="true" width={1920} height={1120}
          onPlaying={() => { setJoue(true); setFixe(false); }} onPause={() => setJoue(false)}>
          <source src={`${film}-mobile.mp4`} type="video/mp4" media="(max-width: 599px)" />
          <source src={`${film}.mp4`} type="video/mp4" />
        </video>
      </div>
      <button type="button" className="hv-bouton" onClick={() => { voulu.current = !joue; if (joue) video.current!.pause(); else lire(); }}>
        {joue ? TXT[lang].pause : TXT[lang].lecture}
      </button>
    </div>
  );
}
