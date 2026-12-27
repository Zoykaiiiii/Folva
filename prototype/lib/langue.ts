import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const LANGUES = ["fr", "en"] as const;
export type Langue = (typeof LANGUES)[number];
export const estLangue = (x: string): x is Langue => (LANGUES as readonly string[]).includes(x);
export const SITE = "https://folva.app";
// Un chemin peut changer selon la langue (page étudiante) : on passe alors un objet { fr, en }.
export type Chemin = string | Record<Langue, string>;
export const cheminDe = (chemin: Chemin, l: Langue) => (typeof chemin === "string" ? chemin : chemin[l]);
export const ETUDIANT: Record<Langue, string> = { fr: "/tableau-de-bord-etudiant", en: "/student-dashboard" };
// Adresse unique d'une page pour Google (canonical, hreflang, sitemap, liens internes). L'accueil anglais est « / » : /en montre la même page.
export const adresse = (chemin: Chemin, l: Langue) => (chemin === "" && l === "en" ? "/" : `/${l}${cheminDe(chemin, l)}`);
export const alternes = (chemin: Chemin) => ({
  ...Object.fromEntries(LANGUES.map((l) => [l, `${SITE}${adresse(chemin, l)}`])),
  "x-default": `${SITE}${adresse(chemin, "en")}`,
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
const OG_ALT = { fr: "Tableau de bord personnel Folva avec tâches, minuteur, notes et habitudes", en: "Folva personal dashboard with tasks, timer, notes and habits widgets" };
const ogImage = (lang: Langue) => ({ url: "/landing/hero-dynamique.webp", width: 1920, height: 1120, alt: OG_ALT[lang] });
export function metaPage(lang: Langue, chemin: Chemin, title: string, description: string, image = ogImage(lang)): Metadata {
  const url = adresse(chemin, lang);
  return {
    title, description,
    alternates: { canonical: url, languages: alternes(chemin) },
    openGraph: { type: "website", siteName: "Folva", url, title, description, locale: lang === "fr" ? "fr_FR" : "en_US", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
