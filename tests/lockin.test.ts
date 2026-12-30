// Fonction Lock In : accès, totaux d'argent, pannes partielles. Whop et la base sont simulés. Lancement : bun test ./tests/lockin.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lockin, resumerAbonnements, resumerPaiements } from '../supabase/functions/lockin/handler.ts';

const eur = (amount: string) => ({ amount, currency: 'eur' });
const T = Date.parse('2026-12-30T10:00:00Z');
const p = (o: object) => ({ status: 'paid', substatus: 'succeeded', currency: 'eur', total: eur('7.99'), amount_after_fees: eur('7.40'), refunded_amount: eur('0.00'), variant_id: 'plan_pro',
  paid_at: '2026-12-29T10:00:00Z', created_at: '2026-12-29T10:00:00Z', refunded_at: null, last_payment_attempt_at: null, next_payment_attempt_at: null, decline_code: null, email: 'client@exemple.fr', ...o });

test('paiements : jours de Paris, frais, remboursements, ratés, autre devise', () => {
  const r = resumerPaiements([
    p({}), p({ variant_id: 'plan_worker', total: eur('14.99'), amount_after_fees: eur('14.01'), paid_at: '2026-12-29T23:30:00Z' }), // le 30 à Paris
    p({ paid_at: '2026-11-01T10:00:00Z', refunded_at: '2026-12-28T10:00:00Z', refunded_amount: eur('7.99') }), // payé avant, remboursé pendant
    p({ total: { amount: '9.00', currency: 'usd' }, currency: 'usd' }),
    p({ status: 'open', substatus: 'failed', paid_at: null, decline_code: 'insufficient_funds' }), p({ status: 'pending', substatus: 'pending', paid_at: null }),
    p({ status: 'draft', substatus: 'incomplete', paid_at: null }), p({ substatus: 'dispute_needs_response', paid_at: '2026-11-02T10:00:00Z' }),
  ] as never, 7, ['plan_worker'], T);
  assert.deepEqual([r.brut, r.net, r.ventes, r.rembourse, r.pro, r.worker, r.litiges], [2298, 2141, 2, 799, 799, 1499, 1]);
  assert.deepEqual(r.autres, { usd: 900 });
  assert.equal(r.jours.length, 7); assert.deepEqual(r.jours.slice(-2), [{ jour: '2026-12-29', montant: 799 }, { jour: '2026-12-30', montant: 1499 }]);
  assert.equal(r.rates.nombre, 1); assert.equal(r.rates.montant, 799); assert.equal(r.rates.liste[0].raison, 'insufficient_funds'); assert.equal(r.attente.nombre, 1);
});
test('90 jours : aucun jour en double au changement d’heure', () => {
  const r = resumerPaiements([], 90, [], Date.parse('2026-11-20T22:59:00Z'));
  assert.equal(r.jours.length, 90); assert.equal(r.jours.at(-1)!.jour, '2026-11-20');
});
test('abonnements : annuel ramené au mois, ceux qui partent ne comptent plus dans le revenu', () => {
  const a = (o: object) => ({ status: 'active', variant_id: 'plan_pro', renewal_price: eur('7.99'), billing_period_days: 30, cancel_at_period_end: false, current_period_end: '2027-01-10T00:00:00Z', ...o });
  const r = resumerAbonnements([a({}), a({ variant_id: 'plan_worker', renewal_price: eur('143.90'), billing_period_days: 365, current_period_end: '2027-12-01T00:00:00Z' }),
    a({ cancel_at_period_end: true }), a({ status: 'past_due' }), a({ status: 'expired' })] as never, ['plan_worker'], T);
  assert.deepEqual(r, { total: 4, pro: 3, worker: 1, annuels: 1, mensuel: 2797, partent: 1, retard: 1, avenir: { nombre: 2, montant: 1598 }, autres: 0 });
});

const appel = (base: number, whop: (url: URL) => Response, o: { apiKey?: string; corps?: unknown; session?: boolean; secret?: string; etat?: object; auth?: number } = {}) => {
  const vus: string[] = [];
  let recu: { p_compte: string; p_juste: boolean | null } | undefined;
  const f = lockin({ supabaseUrl: 'https://base.test', publishableKey: 'pub', serviceKey: 'sb_secret_x', motDePasse: o.secret ?? 'été au lac', apiKey: o.apiKey ?? 'k', account: 'biz_x', origin: 'https://folva.app', worker: ['plan_worker', ''] },
    (async (a: string, init: RequestInit) => {
      const url = new URL(a), cles = new Headers(init.headers); vus.push(url.host + url.pathname);
      assert.ok(url.host === 'base.test' || (init.method ?? 'GET') === 'GET', 'Whop : lecture seule');
      if (url.pathname === '/auth/v1/user') { assert.equal(cles.get('authorization'), 'Bearer jeton'); return Response.json({ id: 'moi' }, { status: o.auth ?? 200 }); }
      if (url.host !== 'base.test') return whop(url);
      assert.equal(cles.get('apikey'), 'sb_secret_x'); assert.equal(cles.get('authorization'), null); recu = JSON.parse(String(init.body));
      return Response.json(base === 200 ? o.etat ?? (recu!.p_juste ? { etat: 'ouvert', etapes: {}, comptes: { total: 3, nouveaux: 1 }, ia: { demandes: 0, centimes: 0 } } : recu!.p_juste === null ? { etat: 'demande' } : { etat: 'faux', reste: 4 }) : {}, { status: base });
    }) as never);
  return f(new Request('https://f.test/lockin', { method: 'POST', body: JSON.stringify(o.corps ?? { jours: 30, motDePasse: 'été au lac' }), headers: o.session === false ? {} : { authorization: 'Bearer jeton' } }))
    .then(async r => ({ statut: r.status, corps: await r.json(), vus, recu }));
};
const vide = () => Response.json({ data: [], page_info: { has_next_page: false, end_cursor: null } });

test('accès : sans session, compte non inscrit, période inconnue ; Whop jamais appelé', async () => {
  assert.equal((await appel(200, vide, { session: false })).statut, 401);
  const r = await appel(403, vide); assert.equal(r.statut, 403); assert.deepEqual(r.vus, ['base.test/auth/v1/user', 'base.test/rest/v1/rpc/lockin_lire']);
  assert.equal((await appel(200, vide, { auth: 403 })).statut, 401);
  assert.equal((await appel(200, vide, { corps: { jours: 9999 } })).statut, 400);
});
test('mot de passe : absent, faux, bloqué, pas encore posé ; Whop jamais appelé et aucun chiffre rendu', async () => {
  const ferme = async (o: object, statut: number, corps: object, juste: boolean | null) => {
    const r = await appel(200, vide, o);
    assert.equal(r.statut, statut); assert.deepEqual(r.corps, corps); assert.equal(r.recu!.p_juste, juste); assert.equal(r.recu!.p_compte, 'moi'); assert.equal(r.vus.length, 2);
  };
  await ferme({ corps: { jours: 30 } }, 403, { erreur: 'mot_de_passe' }, null);
  await ferme({ corps: { jours: 30, motDePasse: 'été au la' } }, 403, { erreur: 'mot_de_passe', reste: 4 }, false);
  await ferme({ etat: { etat: 'bloque', secondes: 600 } }, 429, { erreur: 'bloque', secondes: 600 }, true);
  for (const secret of ['', '  ']) for (const motDePasse of ['', '  ', 'x']) await ferme({ secret, corps: { jours: 30, motDePasse } }, 503, { erreur: 'sans_mot_de_passe' }, null);
  assert.equal((await appel(200, vide, { corps: { jours: 30, motDePasse: 12 } })).statut, 400);
  // Un accent tapé autrement ou un retour à la ligne collé dans Supabase ne ferme pas la porte.
  assert.equal((await appel(200, vide, { secret: 'été au lac\n', corps: { jours: 30, motDePasse: 'été au lac'.normalize('NFD') } })).statut, 200);
});
test('une partie en panne ou sans droit laisse les autres ; aucun email ne sort', async () => {
  const r = await appel(200, u => u.pathname.endsWith('/payouts') ? new Response('', { status: 403 }) : u.pathname.includes('ledger') ? new Response('', { status: 500 })
    : u.pathname.endsWith('/payments') ? Response.json({ data: [p({ paid_at: new Date().toISOString() }), p({ paid_at: null, substatus: 'failed' })], page_info: { has_next_page: false } }) : vide());
  assert.equal(r.statut, 200); assert.deepEqual(r.corps.versements, { erreur: 'droit' }); assert.deepEqual(r.corps.solde, { erreur: 'panne' });
  assert.equal(r.corps.paiements.brut, 799); assert.doesNotMatch(JSON.stringify(r.corps), /exemple\.fr/);
  const sans = await appel(200, vide, { apiKey: '' }); assert.deepEqual(sans.corps.paiements, { erreur: 'cle' }); assert.equal(sans.corps.comptes.total, 3);
});
test('plusieurs pages, puis arrêt au plafond', async () => {
  let n = 0;
  const r = await appel(200, u => u.pathname.endsWith('/payments') ? (n++, Response.json({ data: [p({ paid_at: new Date().toISOString() })], page_info: { has_next_page: true, end_cursor: `c${n}` } })) : u.pathname.includes('ledger') ? Response.json({ balances: [{ balance: 12.5, pending_balance: 3, reserve_balance: 0, currency: 'eur' }, { balance: 0, pending_balance: 0, reserve_balance: 0, currency: 'usd' }] }) : vide());
  assert.equal(n, 10); assert.equal(r.corps.paiements.coupe, true); assert.deepEqual(r.corps.solde.devises, [{ devise: 'eur', disponible: 1250, attente: 300, reserve: 0 }]);
});
