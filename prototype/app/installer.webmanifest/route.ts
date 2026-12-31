// Le manifeste du site, avec une adresse de départ qui porte ce que l'app iPhone perdrait (son stockage est séparé de Safari) :
// la langue, le parrain, le tableau étudiant. Lu une fois par site/dash/installer.js, qui met ce lien dans la page.
const FORMES = { langue: /^(fr|en)$/, ref: /^[0-9A-F]{8}$/, tableau: /^etudiant:\w{1,20}$/ };

export async function GET(request: Request) {
  const url = new URL(request.url), depart = new URLSearchParams();
  for (const [nom, forme] of Object.entries(FORMES)) {
    const valeur = url.searchParams.get(nom);
    if (valeur && forme.test(valeur)) depart.set(nom, valeur);
  }
  const base = await fetch(new URL("/manifest.webmanifest", url));
  if (!base.ok) return new Response(null, { status: 502 });
  const manifeste = await base.json();
  return Response.json({ ...manifeste, start_url: `./dashboard.html${depart.size ? `?${depart}` : ""}` }, { headers: { "Content-Type": "application/manifest+json" } });
}
