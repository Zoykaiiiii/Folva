import { permanentRedirect } from "next/navigation";
import Etudiant, { metaEtudiant } from "@/components/landing/Etudiant";
import { ETUDIANT, langueDe } from "@/lib/langue";

// Page étudiante, adresse française ; dans l'autre langue, on renvoie vers la bonne adresse.
export const generateMetadata = async ({ params }: PageProps<"/[lang]/tableau-de-bord-etudiant">) => metaEtudiant(await langueDe(params));

export default async function Page({ params }: PageProps<"/[lang]/tableau-de-bord-etudiant">) {
  const lang = await langueDe(params);
  if (lang !== "fr") permanentRedirect(`/${lang}${ETUDIANT[lang]}`);
  return <Etudiant lang={lang} />;
}
