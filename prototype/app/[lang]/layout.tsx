import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import { Instrument_Sans } from "next/font/google";
import { LANGUES, SITE, estLangue } from "@/lib/langue";
import "../globals.css";

// Police de /tarifs et des pages annexes (SIL OFL), hébergée avec le site. La landing charge les siennes (app/[lang]/page.tsx).
const sans = Instrument_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-instrument-sans" });

// /fr et /en sont construites d'avance ; proxy.ts sert l'anglais, sauf si la personne a choisi le français.
export const generateStaticParams = () => LANGUES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return {
    metadataBase: new URL(SITE),
    title: "Folva",
    applicationName: "Folva",
    appleWebApp: { title: "Folva", statusBarStyle: "black-translucent" },
    description: lang === "en"
      ? "Your classes become your study sessions. Your whole day fits on one screen."
      : "Tes cours deviennent tes révisions. Ta journée tient sur un seul écran.",
    manifest: "/manifest.webmanifest",
    icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  };
}
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!estLangue(lang)) notFound();
  return (
    <html lang={lang} className={sans.variable} data-theme-systeme="" suppressHydrationWarning>
      <body>
        <link rel="stylesheet" href="/dash/session-landing.css" />
        {/* Balise simple, lue avant l’affichage : une personne connectée ne doit pas voir passer « Créer mon espace ». next/script arrive trop tard. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/dash/session-landing.js" />
        <link rel="stylesheet" href="/dash/language.css" />
        <link rel="stylesheet" href="/cookies.css" />
        <link rel="stylesheet" href="/dash/installer.css" />
        <Script src="/cookies.js" strategy="afterInteractive" />
        <Script src="/mesure.js" strategy="afterInteractive" />
        {children}
        <Script src="/dash/ouvrir-espace.js" strategy="beforeInteractive" />
        <Script src="/dash/installer.js" strategy="beforeInteractive" />
        <Script src="/dash/language.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
