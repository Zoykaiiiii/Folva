import type { MetadataRoute } from "next";
import { SITE } from "@/lib/langue";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Le tableau et la connexion sont en noindex : les bloquer ici empêcherait Google de lire ce noindex.
      disallow: ["/gmail-retour.html", "/notion-retour.html", "/outlook-retour.html", "/google-retour.html"],
    },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
