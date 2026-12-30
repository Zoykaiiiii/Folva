import type { Langue } from "@/lib/langue";

// L'achat : /tarifs → connexion si besoin → /paiement, où la fonction Supabase whop/checkout prépare la commande.
export type Payante = "pro" | "worker";
// Vente ouverte ou fermée : cartes, FAQ et comparaison suivent. À changer en même temps que WHOP_ON dans site/dashboard.html :
// tests/tarifs.check.cjs refuse qu’ils diffèrent.
export const VENTE = { ouverte: true };
type Client = {
  auth: { getSession(): Promise<{ data: { session: { access_token: string; user?: { email?: string } } | null } }> };
};
declare global { interface Window { supabase?: { createClient(url: string, cle: string, options: object): Client }; folvaEtapes?: { push(etape: string): void } } }

/** Une étape du parcours, comptée sans nom par site/mesure.js. */
export const etape = (nom: "offres" | "choix" | "paiement" | "paye") => { (window.folvaEtapes ??= [] as string[]).push(nom); };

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
function sessionLocale() {
  try {
    const s = JSON.parse(localStorage.getItem("sb-xjkmztfsyyccveaeyzov-auth-token") ?? "null");
    return s?.access_token && s?.refresh_token ? s as { access_token: string; expires_at?: number; user?: { email?: string } } : null;
  } catch { return null; }
}
export const connecte = () => Boolean(sessionLocale());

/** Sans connexion : login.html, qui ramène aux tarifs avec le même choix. */
export const connecter = (offre: Payante, annuel: boolean, lang: Langue) =>
  location.assign(`/login.html?${new URLSearchParams({ offre, rythme: annuel ? "an" : "mois", langue: lang })}`);

/** Le bouton « Prendre » : la page de paiement, qui prépare elle-même la commande. */
export function acheter(offre: Payante, annuel: boolean, lang: Langue) {
  if (!connecte()) return connecter(offre, annuel, lang);
  location.assign(`/${lang}/paiement?${new URLSearchParams({ offre, rythme: annuel ? "an" : "mois" })}`);
}

async function lireSession() {
  // Encore valable une minute au moins : inutile d'attendre supabase-js, le formulaire s'affiche plus tôt.
  const locale = sessionLocale();
  if (!locale || (locale.expires_at ?? 0) * 1000 > Date.now() + 60000) return locale;
  await charger();
  client ??= window.supabase!.createClient(URL_SB, CLE, { auth: { flowType: "pkce", detectSessionInUrl: false } });
  return (await client.auth.getSession()).data.session;
}

/** Prépare la commande Whop liée au compte. null : pas connecté. "abonne" : déjà une offre. Une panne lève une erreur. */
export async function commander(offre: Payante, annuel: boolean) {
  const session = await lireSession();
  if (!session) return null;
  const r = await fetch(`${URL_SB}/functions/v1/whop/checkout`, {
    method: "POST", body: JSON.stringify({ plan: offre, rythme: annuel ? "an" : "mois" }),
    headers: { apikey: CLE, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
  });
  if (r.status === 409) return "abonne";
  if (!r.ok) throw new Error(`checkout ${r.status}`);
  const url = new URL((await r.json()).url), id = url.pathname.match(/^\/checkout\/(ch_\w+)\/?$/)?.[1];
  if (url.origin !== "https://whop.com" || !id) throw new Error("adresse");
  return { id, url: url.href, email: session.user?.email ?? "" };
}

/** L'offre du compte, lue dans la base : c'est elle qui fait foi, pas l'adresse de retour de Whop. */
export async function offreDuCompte(): Promise<string | null> {
  return lire("rpc/renzvi_plan");
}

/** Le compte a-t-il déjà un tableau ? Sinon, dashboard.html ouvre les questions de départ (le funnel). */
export async function aUnTableau(): Promise<boolean> {
  return (await lire("widget_state?select=done:data->done&widget=eq.ecran"))?.[0]?.done === true;
}

async function lire(chemin: string) {
  const session = await lireSession();
  if (!session) return null;
  const r = await fetch(`${URL_SB}/rest/v1/${chemin}`, { headers: { apikey: CLE, Authorization: `Bearer ${session.access_token}` } });
  if (!r.ok) throw new Error(`lecture ${r.status}`);
  return r.json();
}
