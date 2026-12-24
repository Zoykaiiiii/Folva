import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Adresses courtes pour les pages statiques copiées depuis site/ (public/).
  async rewrites() {
    return [
      { source: "/espace", destination: "/dashboard.html" },
      // Apple vérifie folva.app avec ce fichier, fourni par Whop : sans lui, pas d'Apple Pay ni de Google Pay sur /paiement.
      { source: "/.well-known/apple-developer-merchantid-domain-association", destination: "https://whop.com/.well-known/apple-platform-integrator/apple-developer-merchantid-domain-association" },
      ...["dashboard", "login", "legal"].map((p) => ({ source: `/${p}`, destination: `/${p}.html` })),
    ];
  },
  // « / », « /tarifs » et « /bientot » changent selon la langue du navigateur (proxy.ts) : les caches doivent le savoir.
  async headers() {
    return ["/", "/tarifs", "/bientot", "/paiement"].map((source) => ({ source, headers: [{ key: "Vary", value: "Accept-Language" }] }));
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
