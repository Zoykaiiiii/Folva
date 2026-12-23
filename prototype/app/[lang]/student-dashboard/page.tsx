import { permanentRedirect } from "next/navigation";
import Etudiant, { metaEtudiant } from "@/components/landing/Etudiant";
import { ETUDIANT, langueDe } from "@/lib/langue";

// Page étudiante, adresse anglaise ; dans l'autre langue, on renvoie vers la bonne adresse.
export const generateMetadata = async ({ params }: PageProps<"/[lang]/student-dashboard">) => metaEtudiant(await langueDe(params));

export default async function Page({ params }: PageProps<"/[lang]/student-dashboard">) {
  const lang = await langueDe(params);
  if (lang !== "en") permanentRedirect(`/${lang}${ETUDIANT[lang]}`);
  return <Etudiant lang={lang} />;
}
