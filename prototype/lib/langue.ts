import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const LANGUES = ["fr", "en"] as const;
export type Langue = (typeof LANGUES)[number];
export const estLangue = (x: string): x is Langue => (LANGUES as readonly string[]).includes(x);
export const SITE = "https://folva.app";
// hreflang d'une page publique : une adresse par langue, plus x-default = l'adresse sans langue (proxy.ts choisit selon le navigateur).
export const alternes = (chemin: string) => ({
  ...Object.fromEntries(LANGUES.map((l) => [l, `${SITE}/${l}${chemin}`])),
  "x-default": `${SITE}${chemin || "/"}`,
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
const OG_IMAGE = { url: "/landing/renzvi-dashboard-sombre-poster.webp", width: 1560, height: 1080, alt: "Folva Study workspace: a class opened from the course map" };
export function metaPage(lang: Langue, chemin: string, title: string, description: string): Metadata {
  const url = `/${lang}${chemin}`;
  return {
    title, description,
    alternates: { canonical: url, languages: alternes(chemin) },
    openGraph: { type: "website", siteName: "Folva", url, title, description, locale: lang === "fr" ? "fr_FR" : "en_US", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}
