import type { MetadataRoute } from "next";
import { SITE } from "@/lib/langue";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/dashboard.html", "/login", "/login.html", "/espace", "/gmail-retour.html", "/notion-retour.html"],
    },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
