// Page privée Lock In : lit la base puis Whop, et ne rend que des totaux et des lignes sans nom ni email de client.
// Lecture seule. Session, mot de passe, puis droit de lire et nombre d'erreurs dans la base (lockin_lire), avant tout appel à Whop.
const WHOP_URL = 'https://api.whop.com/api/v1';
const API_DATE = '2026-11-20';
const JOUR = 86400_000;
const PAGES = 10; // shortcut: 1 000 paiements et 1 000 abonnements lus au plus ; au-delà, la page l'écrit. Passer alors à /stats de Whop.

type Config = { supabaseUrl: string; publishableKey: string; serviceKey: string; motDePasse: string; apiKey: string; account: string; origin: string; worker: string[] };
type Argent = { amount: string; currency: string } | null;
type Paiement = {
  status: string; substatus: string; currency: string; total: Argent; amount_after_fees: Argent; refunded_amount: Argent; variant_id: string | null;
  paid_at: string | null; created_at: string; refunded_at: string | null; last_payment_attempt_at: string | null; next_payment_attempt_at: string | null; decline_code: string | null;
};
type Abonnement = { status: string; variant_id: string; renewal_price: Argent; billing_period_days: number | null; cancel_at_period_end: boolean; current_period_end: string | null };
type Versement = { id: string; amount: string; currency: string; status: string; created_at: string; estimated_arrival: string | null; failure: { code?: string | null } | null };
type Compte = { balances: { balance: number; pending_balance: number; reserve_balance: number; currency: string }[] };

const centimes = (valeur: string | number | null | undefined) => Math.round(Number(valeur ?? 0) * 100);
const jourParis = (iso: string | number) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const RATES = ['failed', 'blocked', 'past_due', 'uncollectible', 'unresolved'];
const LITIGES = ['dispute_needs_response', 'dispute_warning_needs_response', 'resolution_needs_response'];

class Refus extends Error {}

// On compare des empreintes de même taille, octet par octet : la durée ne dit rien du mot de passe.
const empreinte = async (texte: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte.normalize('NFC').trim())));
async function memeTexte(a: string, b: string) {
  const [x, y] = await Promise.all([empreinte(a), empreinte(b)]);
  return x.reduce((ecart, octet, i) => ecart | (octet ^ y[i]), 0) === 0;
}

export function resumerPaiements(liste: Paiement[], jours: number, variantesWorker: string[], maintenant = Date.now()) {
  // Les jours de Paris, du plus ancien à aujourd'hui. Midi UTC : jamais deux fois le même jour au changement d'heure.
  const midi = Date.parse(`${jourParis(maintenant)}T12:00:00Z`);
  const parJour = new Map(Array.from({ length: jours }, (_, i) => [jourParis(midi - (jours - 1 - i) * JOUR), 0]));
  const autres: Record<string, number> = {};
  let brut = 0, net = 0, ventes = 0, rembourse = 0, pro = 0, worker = 0;
  for (const p of liste) {
    const devise = p.total?.currency ?? p.currency, somme = centimes(p.total?.amount);
    if (p.paid_at && parJour.has(jourParis(p.paid_at))) {
      if (devise !== 'eur') autres[devise] = (autres[devise] ?? 0) + somme;
      else {
        const jour = jourParis(p.paid_at);
        parJour.set(jour, parJour.get(jour)! + somme);
        brut += somme;
        net += centimes(p.amount_after_fees?.amount);
        ventes++;
        if (p.variant_id && variantesWorker.includes(p.variant_id)) worker += somme; else pro += somme;
      }
    }
    if (p.refunded_at && p.refunded_amount?.currency === 'eur' && parJour.has(jourParis(p.refunded_at))) rembourse += centimes(p.refunded_amount.amount);
  }
  const ligne = (p: Paiement) => ({
    montant: centimes(p.total?.amount), devise: p.total?.currency ?? p.currency,
    offre: p.variant_id && variantesWorker.includes(p.variant_id) ? 'Worker' : 'Pro',
    jour: p.last_payment_attempt_at ?? p.created_at, raison: p.decline_code, prochain: p.next_payment_attempt_at,
  });
  const rates = liste.filter(p => !p.paid_at && RATES.includes(p.substatus)).map(ligne);
  const attente = liste.filter(p => !p.paid_at && p.substatus === 'pending').map(ligne);
  const total = (l: { montant: number; devise: string }[]) => l.reduce((s, x) => s + (x.devise === 'eur' ? x.montant : 0), 0);
  return {
    brut, net, ventes, rembourse, pro, worker, autres, jours: [...parJour].map(([jour, montant]) => ({ jour, montant })),
    rates: { nombre: rates.length, montant: total(rates), liste: rates.slice(0, 5) },
    attente: { nombre: attente.length, montant: total(attente) },
    litiges: liste.filter(p => LITIGES.includes(p.substatus)).length,
  };
}

export function resumerAbonnements(liste: Abonnement[], variantesWorker: string[], maintenant = Date.now()) {
  const r = { total: 0, pro: 0, worker: 0, annuels: 0, mensuel: 0, partent: 0, retard: 0, avenir: { nombre: 0, montant: 0 }, autres: 0 };
  for (const a of liste) {
    if (a.status === 'past_due') r.retard++;
    if (a.status !== 'active' && a.status !== 'past_due') continue;
    r.total++;
    if (variantesWorker.includes(a.variant_id)) r.worker++; else r.pro++;
    const an = (a.billing_period_days ?? 0) > 300, prix = centimes(a.renewal_price?.amount);
    if (an) r.annuels++;
    if (a.cancel_at_period_end) { r.partent++; continue; } // ne paiera plus : hors du revenu mensuel et des renouvellements
    if (a.renewal_price && a.renewal_price.currency !== 'eur') { r.autres++; continue; }
    r.mensuel += an ? prix / 12 : prix;
    const fin = Date.parse(a.current_period_end ?? '');
    if (fin > maintenant && fin <= maintenant + 30 * JOUR) { r.avenir.nombre++; r.avenir.montant += prix; }
  }
  r.mensuel = Math.round(r.mensuel);
  return r;
}

export function lockin(config: Config, request = fetch) {
  const cors = {
    'Access-Control-Allow-Origin': config.origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
  };
  const json = (status: number, body: unknown) => Response.json(body, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });
  const api = async <T>(chemin: string): Promise<T> => {
    const r = await request(`${WHOP_URL}${chemin}`, {
      redirect: 'error', signal: AbortSignal.timeout(8000), headers: { Authorization: `Bearer ${config.apiKey}`, 'Api-Version-Date': API_DATE },
    });
    if (r.status === 401 || r.status === 403) throw new Refus();
    if (!r.ok) throw new Error(`whop_${r.status}`);
    return await r.json() as T;
  };
  const tout = async <T>(chemin: string) => {
    const liste: T[] = [];
    let suite = '';
    for (let i = 0; i < PAGES; i++) {
      const { data, page_info } = await api<{ data: T[]; page_info: { has_next_page: boolean; end_cursor: string | null } }>(`${chemin}&first=100${suite}`);
      liste.push(...data);
      if (!page_info.has_next_page || !page_info.end_cursor) return { liste, coupe: false };
      suite = `&after=${encodeURIComponent(page_info.end_cursor)}`;
    }
    return { liste, coupe: true };
  };
  // Une partie en panne n'empêche pas les autres de s'afficher.
  const partie = async <T>(nom: string, lire: () => Promise<T>): Promise<T | { erreur: 'cle' | 'droit' | 'panne' }> => {
    if (!config.apiKey) return { erreur: 'cle' };
    try { return await lire(); } catch (e) {
      console.error('lockin', nom, e instanceof Error ? e.message || e.constructor.name : 'unknown');
      return { erreur: e instanceof Refus ? 'droit' : 'panne' };
    }
  };

  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return json(405, { erreur: 'methode' });
    const session = req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!session) return json(401, { erreur: 'session' });
    const corps = await req.json().catch(() => null), jours = Number(corps?.jours), donne = corps?.motDePasse;
    if (![7, 30, 90].includes(jours)) return json(400, { erreur: 'periode' });
    if (donne !== undefined && (typeof donne !== 'string' || donne.length > 200)) return json(400, { erreur: 'demande' });
    try {
      const auth = await request(`${config.supabaseUrl}/auth/v1/user`, { headers: { apikey: config.publishableKey, Authorization: `Bearer ${session}` }, signal: AbortSignal.timeout(8000) });
      if (auth.status === 401 || auth.status === 403) return json(401, { erreur: 'session' });
      if (!auth.ok) throw new Error(`auth_${auth.status}`);
      const { id } = await auth.json();
      // Sans secret posé, personne n'entre : on ne compte pas d'erreur et on le dit.
      const juste = config.motDePasse.trim() && donne ? await memeTexte(donne, config.motDePasse) : null;
      const base = await request(`${config.supabaseUrl}/rest/v1/rpc/lockin_lire`, {
        method: 'POST', body: JSON.stringify({ p_compte: id, p_jours: jours, p_juste: juste }), signal: AbortSignal.timeout(8000),
        headers: {
          apikey: config.serviceKey, 'Content-Type': 'application/json',
          ...(!config.serviceKey.startsWith('sb_secret_') && { Authorization: `Bearer ${config.serviceKey}` }),
        },
      });
      if (base.status === 403) return json(403, { erreur: 'reserve' });
      if (!base.ok) throw new Error(`base_${base.status}`);
      const { etat, reste, secondes, ...totaux } = await base.json();
      if (!config.motDePasse.trim()) return json(503, { erreur: 'sans_mot_de_passe' });
      if (etat === 'bloque') return json(429, { erreur: 'bloque', secondes });
      if (etat !== 'ouvert') return json(403, { erreur: 'mot_de_passe', reste });
      const compte = encodeURIComponent(config.account), depuis = new Date(Date.now() - 100 * JOUR).toISOString();
      const [paiements, abonnements, versements, solde] = await Promise.all([
        partie('paiements', async () => {
          const { liste, coupe } = await tout<Paiement>(`/payments?account_id=${compte}&created_after=${depuis}`);
          return { ...resumerPaiements(liste, jours, config.worker.filter(Boolean)), coupe };
        }),
        partie('abonnements', async () => {
          const { liste, coupe } = await tout<Abonnement>(`/memberships?account_id=${compte}`);
          return { ...resumerAbonnements(liste, config.worker.filter(Boolean)), coupe };
        }),
        partie('versements', async () => ({
          liste: (await api<{ data: Versement[] }>(`/payouts?account_id=${compte}&first=20`)).data.map(v => ({
            montant: centimes(v.amount), devise: v.currency, statut: v.status, jour: v.created_at, arrivee: v.estimated_arrival, raison: v.failure?.code ?? null,
          })),
        })),
        partie('solde', async () => ({
          devises: (await api<Compte>(`/ledger_accounts/${compte}`)).balances.map(b => ({
            devise: b.currency, disponible: centimes(b.balance), attente: centimes(b.pending_balance), reserve: centimes(b.reserve_balance),
          })).filter(b => b.devise === 'eur' || b.disponible || b.attente || b.reserve),
        })),
      ]);
      return json(200, { ...totaux, paiements, abonnements, versements, solde });
    } catch (e) {
      console.error('lockin', e instanceof Error ? e.message : 'unknown');
      return json(503, { erreur: 'panne' });
    }
  };
}
