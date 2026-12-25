import type { Metadata } from "next";
import { generateMetadata as metaAccueil } from "../page";

// Accueil servi à « / » par proxy.ts (anglais, ou français si choisi) : même page que /fr ou /en, mais sa canonical est « / ».
export { default } from "../page";

export async function generateMetadata(props: PageProps<"/[lang]/racine">): Promise<Metadata> {
  const meta = await metaAccueil(props);
  return { ...meta, alternates: { ...meta.alternates, canonical: "/" }, openGraph: { ...meta.openGraph, url: "/" } };
}
