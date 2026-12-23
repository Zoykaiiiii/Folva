import type { MetadataRoute } from "next";
import { ETUDIANT, LANGUES, SITE, alternes, cheminDe } from "@/lib/langue";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/tarifs", "/bientot", ETUDIANT].flatMap((chemin) =>
    LANGUES.map((l) => ({ url: `${SITE}/${l}${cheminDe(chemin, l)}`, alternates: { languages: alternes(chemin) } })));
  // legal.html est en noindex : pas dans le sitemap.
  // « / » : accueil servi selon la langue du navigateur, sa canonical est « / » (app/[lang]/racine).
  return [{ url: `${SITE}/`, alternates: { languages: alternes("") } }, ...pages];
}
