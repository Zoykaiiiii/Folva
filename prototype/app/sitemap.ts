import type { MetadataRoute } from "next";
import { LANGUES, SITE, alternes } from "@/lib/langue";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/tarifs", "/bientot"].flatMap((chemin) =>
    LANGUES.map((l) => ({ url: `${SITE}/${l}${chemin}`, alternates: { languages: alternes(chemin) } })));
  // legal.html : une seule adresse, traduite dans la page (sélecteur de langue), donc pas de variantes fr/en.
  return [...pages, { url: `${SITE}/legal.html` }];
}
