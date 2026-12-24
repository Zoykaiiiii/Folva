import type { Langue } from "@/lib/langue";

// L'achat depuis /tarifs. Sans connexion : login.html, qui ramène ici avec le même choix. Connecté : la page de paiement Whop,
// ouverte par la même fonction Supabase que le tableau (openWhop dans site/dashboard.html).
export type Payante = "pro" | "worker";
// Vente ouverte ou fermée : cartes, FAQ et comparaison suivent. À changer en même temps que WHOP_ON dans site/dashboard.html :
// tests/tarifs.check.cjs refuse qu’ils diffèrent.
export const VENTE = { ouverte: true };
type Client = { auth: { getSession(): Promise<{ data: { session: { access_token: string } | null } }> } };
declare global { interface Window { supabase?: { createClient(url: string, cle: string, options: object): Client } } }

// Clé publique et fichier : les mêmes que dans site/login.html.
const URL_SB = "https://xjkmztfsyyccveaeyzov.supabase.co", CLE = "sb_publishable_-RJvqWleUNCM9vu5TumV6w_r2SUd8mQ";
const FICHIER = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js";
const EMPREINTE = "sha384-TcHRA3zBbn+Lexh5n+Oil4guNPOS3rjNDpGRAN46u/s/mB2IZ50ceC6TYDU2yvgK";
let client: Client | undefined;

const charger = () => new Promise<void>((ok, non) => {
  if (window.supabase) return ok();
  const s = Object.assign(document.createElement("script"), { src: FICHIER, integrity: EMPREINTE, crossOrigin: "anonymous" });
  s.onload = () => ok();
  s.onerror = () => { s.remove(); non(new Error("supabase")); };
  document.head.append(s);
});

// Lu dans le stockage, pas dans l'attribut data-session : dash/session-landing.js peut le poser après cette page.
export function connecte(): boolean {
  try {
    const s = JSON.parse(localStorage.getItem("sb-xjkmztfsyyccveaeyzov-auth-token") ?? "null");
    return Boolean(s?.access_token && s?.refresh_token);
  } catch { return false; }
}

// Rend "abonne" si le compte a déjà une offre ; sinon la page change. Une panne lève une erreur.
export async function acheter(offre: Payante, annuel: boolean, lang: Langue): Promise<"abonne" | "parti"> {
  const rythme = annuel ? "an" : "mois";
  const connecter = () => { location.assign(`/login.html?${new URLSearchParams({ offre, rythme, langue: lang })}`); return "parti" as const; };
  if (!connecte()) return connecter();
  await charger();
  client ??= window.supabase!.createClient(URL_SB, CLE, { auth: { flowType: "pkce", detectSessionInUrl: false } });
  const { data: { session } } = await client.auth.getSession();
  if (!session) return connecter();
  const r = await fetch(`${URL_SB}/functions/v1/whop/checkout`, {
    method: "POST", body: JSON.stringify({ plan: offre, rythme }),
    headers: { apikey: CLE, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
  });
  if (r.status === 409) return "abonne";
  if (!r.ok) throw new Error(`checkout ${r.status}`);
  const page = new URL((await r.json()).url);
  if (page.origin !== "https://whop.com") throw new Error("adresse");
  location.assign(page);
  return "parti";
}
