import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const LANGUES = ["fr", "en"] as const;
export type Langue = (typeof LANGUES)[number];
export const estLangue = (x: string): x is Langue => (LANGUES as readonly string[]).includes(x);
export const SITE = "https://folva.app";
// hreflang d'une page publique : une adresse par langue, plus x-default : « / » pour l'accueil, sinon la page anglaise
// (/tarifs et /bientot ont pour canonical /en/… ou /fr/… : x-default doit viser une adresse canonique).
// Un chemin peut changer selon la langue (page étudiante) : on passe alors un objet { fr, en }.
export type Chemin = string | Record<Langue, string>;
export const cheminDe = (chemin: Chemin, l: Langue) => (typeof chemin === "string" ? chemin : chemin[l]);
export const ETUDIANT: Record<Langue, string> = { fr: "/tableau-de-bord-etudiant", en: "/student-dashboard" };
export const alternes = (chemin: Chemin) => ({
  ...Object.fromEntries(LANGUES.map((l) => [l, `${SITE}/${l}${cheminDe(chemin, l)}`])),
  "x-default": `${SITE}${chemin ? `/en${cheminDe(chemin, "en")}` : "/"}`,
});
// Langue de l'adresse /[lang]/… ; toute autre valeur (/xyz) donne une 404. Appelée par chaque page ET son generateMetadata :
// avec le rendu partiel, ils tournent en même temps que la mise en page, donc le notFound() de layout.tsx ne suffit pas (erreur 500).
export async function langueDe(params: Promise<{ lang: string }>): Promise<Langue> {
  const { lang } = await params;
  if (!estLangue(lang)) notFound();
  return lang;
}

// Métadonnées SEO d'une page publique : titre, description, canonical, hreflang, Open Graph et carte Twitter.
// shortcut: image OG = capture du tableau en attendant une vraie image 1200 × 630 (public/og.png), à remplacer au lancement.
const OG_IMAGE = { url: "/landing/hero-dynamique.webp", width: 1920, height: 1120, alt: "Folva personal dashboard with tasks, timer, notes and habits widgets" };
export function metaPage(lang: Langue, chemin: Chemin, title: string, description: string, image = OG_IMAGE): Metadata {
  const url = `/${lang}${cheminDe(chemin, lang)}`;
  return {
    title, description,
    alternates: { canonical: url, languages: alternes(chemin) },
    openGraph: { type: "website", siteName: "Folva", url, title, description, locale: lang === "fr" ? "fr_FR" : "en_US", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
