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
