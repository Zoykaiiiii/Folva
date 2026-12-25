import { NextResponse, type NextRequest } from "next/server";

// Langue de la landing : anglais par défaut, français si la personne l'a choisi (Damien, 26 déc. 2026). La langue du navigateur ne compte plus.
// Le choix arrive par le cookie « folva-langue », posé par site/dash/ouvrir-espace.js. L'adresse reste « / » ou « /tarifs » : on réécrit
// vers /fr/… ou /en/… (« / » va vers /en/racine : même page que /en, mais canonical « / »). /robots.txt et /sitemap.xml ne passent pas ici (matcher).
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone(), langue = request.cookies.get("folva-langue")?.value === "fr" ? "fr" : "en";
  url.pathname = `/${langue}${url.pathname === "/" ? "/racine" : url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/", "/tarifs", "/bientot", "/paiement"] };
