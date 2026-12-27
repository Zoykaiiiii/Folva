import type { MetadataRoute } from "next";
import { ETUDIANT, LANGUES, SITE, adresse, alternes } from "@/lib/langue";

export default function sitemap(): MetadataRoute.Sitemap {
  // legal.html est en noindex : pas dans le sitemap.
  return ["", "/tarifs", "/bientot", ETUDIANT].flatMap((chemin) =>
    LANGUES.map((l) => ({ url: `${SITE}${adresse(chemin, l)}`, alternates: { languages: alternes(chemin) } })));
}
