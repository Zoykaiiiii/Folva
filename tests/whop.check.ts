// Au-dessus d'un Supabase local lancé et migré. Seule l'API Whop est simulée.
import assert from 'node:assert/strict';
import { whop } from '../supabase/functions/whop/handler.ts';

const supabaseUrl = Deno.env.get('WHOP_TEST_SUPABASE_URL') ?? '';
const publishableKey = Deno.env.get('WHOP_TEST_SUPABASE_PUBLISHABLE_KEY') ?? '';
const serviceKey = Deno.env.get('WHOP_TEST_SUPABASE_SECRET_KEY') ?? '';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(supabaseUrl).hostname), 'Supabase local uniquement');
assert.ok(publishableKey && serviceKey);

Deno.test('checkout lié à un seul compte, webhook signé, répétitions et fin des droits', async () => {
  const runId = crypto.randomUUID().replaceAll('-', '');
  const account = 'biz_fixture', variant = 'plan_fixture', workerVariant = 'plan_worker_fixture',
    annual = { pro: 'plan_pro_an_fixture', worker: 'plan_worker_an_fixture' },
    workerCheckout = `ch_w${runId}`, workerMembership = `mem_w${runId}`, checkout = `ch_${runId}`, membershipId = `mem_${runId}`;
  const webhookSecret = `ws_${crypto.randomUUID()}`;
  const dashboardUrl = 'http://localhost:3000/espace';
  const local = (path: string, token = serviceKey, method = 'GET', data?: unknown) => fetch(`${supabaseUrl}${path}`, {
    method,
    headers: {
      apikey: token === serviceKey ? serviceKey : publishableKey,
      ...(!token.startsWith('sb_secret_') && { Authorization: `Bearer ${token}` }),
      'Content-Type': 'application/json',
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const read = async <T>(response: Response): Promise<T> => {
    assert.ok(response.ok, `${response.status} ${await response.clone().text()}`);
    return await response.json();
  };
  const createAccount = async () => {
    const credentials = { email: `whop-${crypto.randomUUID()}@example.com`, password: crypto.randomUUID() };
    const { id } = await read<{ id: string }>(await local('/auth/v1/admin/users', serviceKey, 'POST', { ...credentials, email_confirm: true }));
    const auth = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
    });
    return { id, token: (await read<{ access_token: string }>(auth)).access_token };
  };
  const buyer = await createAccount(), other = await createAccount();
  const plan = async (token: string) => read<string>(await local('/rest/v1/rpc/renzvi_plan', token, 'POST', {}));
  const subscription = async (token: string) =>
    read<{ statut: string; fin: string; updated_at: string; whop_membership_id: string }[]>(await local('/rest/v1/abonnements', token));

  const periodEnd = new Date(Date.now() + 86400_000).toISOString();
  const now = Date.now();
  const state = {
    id: membershipId, account: { id: account }, variant_id: variant, status: 'active', cancel_at_period_end: false,
    expires_at: null, current_period_end: periodEnd, updated_at: new Date(now).toISOString(),
  };
  const yearlyEnd = new Date(Date.now() + 365 * 86400_000).toISOString();
  const yearlyState = { ...state, id: `mem_a${runId}`, variant_id: annual.pro, current_period_end: yearlyEnd };
  const workerState = { ...state, id: workerMembership, variant_id: workerVariant };
  let whopCalls = 0, wrongPrice = false, yearlyDays = 365, yearlyPro = 76.7;
  const run = whop({ supabaseUrl, publishableKey, serviceKey, apiKey: 'fixture', webhookSecret, account, dashboardUrl,
    variants: { pro: variant, worker: workerVariant }, annual },
    (address, options) => {
      const url = new URL(String(address));
      if (url.origin === new URL(supabaseUrl).origin) return fetch(address, options);
      assert.equal(url.origin, 'https://api.whop.com');
      assert.equal(new Headers(options?.headers).get('api-version-date'), '2026-11-20');
      whopCalls++;
      switch (url.pathname) {
        case '/api/v1/accounts/me':
          return Promise.resolve(Response.json({ id: account, status: 'active', capabilities: { accept_card_payments: 'active' } }));
        case `/api/v1/variants/${variant}`:
        case `/api/v1/variants/${workerVariant}`: {
          const worker = url.pathname.endsWith(workerVariant);
          return Promise.resolve(Response.json({ id: worker ? workerVariant : variant, account: { id: account }, currency: 'eur',
            tax_type: 'inclusive', initial_price: 0, renewal_price: wrongPrice ? 1 : worker ? 14.99 : 7.99,
            billing_type: 'renewal', billing_period: 30, trial_period_days: 0 }));
        }
        case `/api/v1/variants/${annual.pro}`:
        case `/api/v1/variants/${annual.worker}`: {
          const worker = url.pathname.endsWith(annual.worker);
          return Promise.resolve(Response.json({ id: worker ? annual.worker : annual.pro, account: { id: account }, currency: 'eur',
            tax_type: 'inclusive', initial_price: 0, renewal_price: worker ? 143.9 : yearlyPro,
            billing_type: 'renewal', billing_period: yearlyDays, trial_period_days: 0 }));
        }
        case '/api/v1/checkout_configurations': {
          const body = JSON.parse(String(options?.body));
          assert.deepEqual(body, { account_id: account, variant_id: body.variant_id, redirect_url: `${dashboardUrl}?whop=retour` });
          const created = Object.values(annual).includes(body.variant_id) ? `ch_${body.variant_id === annual.pro ? 'ap' : 'aw'}${runId}` :
            body.variant_id === workerVariant ? workerCheckout : checkout;
          if ([checkout, workerCheckout].includes(created)) assert.equal(body.variant_id, created === checkout ? variant : workerVariant);
          return Promise.resolve(Response.json({ id: created, purchase_url: `https://whop.com/checkout/${created}/` }));
        }
        case `/api/v1/memberships/${membershipId}`:
          return Promise.resolve(Response.json(state));
        case `/api/v1/memberships/mem_a${runId}`:
          return Promise.resolve(Response.json(yearlyState));
        case `/api/v1/memberships/${workerMembership}`:
          return Promise.resolve(Response.json(workerState));
        default:
          throw new Error('Unexpected Whop request');
      }
    });
  const startCheckout = (token: string, origin = 'http://localhost:3000', chosen = 'pro', rythme?: string) =>
    run(new Request(`${supabaseUrl}/functions/v1/whop/checkout`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, Origin: origin },
      body: JSON.stringify({ plan: chosen, rythme, user_id: other.id, variant_id: 'plan_from_browser' }),
    }));
  const sigKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(webhookSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const delivery = async (message: string, type: string, data: object, options: { stale?: boolean; tamper?: boolean } = {}) => {
    message = `${message}_${runId}`;
    const body = JSON.stringify({ id: message, api_version: 'v1', api_version_date: '2026-11-20', account_id: account, type, data });
    const timestamp = String(Math.floor(Date.now() / 1000) - (options.stale ? 600 : 0));
    const signature = new Uint8Array(await crypto.subtle.sign('HMAC', sigKey, new TextEncoder().encode(`${message}.${timestamp}.${body}`)));
    return run(new Request(`${supabaseUrl}/functions/v1/whop/webhook`, {
      method: 'POST', body: options.tamper ? `${body} ` : body,
      headers: { 'webhook-id': message, 'webhook-timestamp': timestamp, 'webhook-signature': `v1,${btoa(String.fromCharCode(...signature))}` },
    }));
  };
  const payment = { status: 'paid', id: 'pay_fixture', membership_id: membershipId, paid_at: new Date(now).toISOString(),
    checkout_configuration_id: checkout, account_id: account, variant_id: variant };

  try {
    assert.equal((await startCheckout('expired-or-forged')).status, 401);
    assert.equal((await startCheckout(buyer.token, 'https://not-the-test-app.example')).status, 403);
    assert.equal(whopCalls, 0);
    assert.equal((await startCheckout(buyer.token, 'http://localhost:3000', 'gratuit')).status, 400);
    wrongPrice = true;
    assert.equal((await startCheckout(buyer.token)).status, 503);
    wrongPrice = false;
    assert.deepEqual(await read(await startCheckout(buyer.token)), { url: `https://whop.com/checkout/${checkout}/` });
    assert.deepEqual(await Promise.all([plan(buyer.token), plan(other.token)]), ['gratuit', 'gratuit']);
    assert.equal((await local('/rest/v1/whop_checkouts', other.token)).status, 403);
    assert.equal((await local('/rest/v1/rpc/whop_apply', other.token, 'POST', {
      p_event: 'msg_spoof', p_membership: membershipId, p_checkout: checkout, p_plan: 'pro', p_statut: 'actif',
      p_fin: periodEnd, p_updated: state.updated_at,
    })).status, 403);

    assert.equal((await delivery('msg_invalid', 'payment.succeeded', payment, { tamper: true })).status, 400);
    assert.equal((await delivery('msg_stale', 'payment.succeeded', payment, { stale: true })).status, 400);
    assert.equal((await delivery('msg_unknown', 'payment.succeeded', { ...payment, checkout_configuration_id: 'ch_unknown' })).status, 200);
    assert.equal((await delivery('msg_open', 'payment.succeeded', { ...payment, status: 'open' })).status, 200);
    assert.equal((await delivery('msg_membership_first', 'membership.updated', state)).status, 200);
    assert.equal(await plan(buyer.token), 'gratuit');

    const receipts = await Promise.all([
      delivery('msg_payment', 'payment.succeeded', payment), delivery('msg_payment', 'payment.succeeded', payment),
    ]);
    assert.deepEqual(receipts.map(r => r.status), [200, 200]);
    assert.deepEqual(await Promise.all([plan(buyer.token), plan(other.token)]), ['pro', 'gratuit']);
    assert.deepEqual(await subscription(other.token), []);
    const activated = await subscription(buyer.token);
    assert.equal(activated[0].statut, 'actif');
    assert.equal(activated[0].whop_membership_id, membershipId);
    assert.equal((await delivery('msg_payment', 'payment.succeeded', payment)).status, 200);
    assert.equal((await delivery('msg_same_state', 'membership.updated', state)).status, 200);
    assert.deepEqual(await subscription(buyer.token), activated);
    assert.equal((await startCheckout(buyer.token)).status, 409);

    const canceled = { ...state, cancel_at_period_end: true, updated_at: new Date(now + 1000).toISOString() };
    assert.equal((await delivery('msg_renewal_off', 'membership.updated', canceled)).status, 200);
    assert.equal(await plan(buyer.token), 'pro');
    const scheduled = await subscription(buyer.token);
    assert.equal(scheduled[0].statut, 'annule');
    assert.equal(Date.parse(scheduled[0].fin), Date.parse(periodEnd));

    const cutoff = Date.now() + 1800;
    const expiring = { ...canceled, current_period_end: new Date(cutoff).toISOString(), updated_at: new Date(now + 2000).toISOString() };
    assert.equal((await delivery('msg_cutoff', 'membership.updated', expiring)).status, 200);
    assert.equal(await plan(buyer.token), 'pro');
    await new Promise(resolve => setTimeout(resolve, Math.max(0, cutoff - Date.now() + 100)));
    assert.equal(await plan(buyer.token), 'gratuit', 'renzvi_plan applique aussi l’échéance sans nouvelle livraison');

    const ended = { ...expiring, status: 'canceled', updated_at: new Date(now + 3000).toISOString() };
    assert.equal((await delivery('msg_access_end', 'membership.updated', ended)).status, 200);
    assert.equal((await delivery('msg_late_cancel', 'membership.updated', canceled)).status, 200);
    assert.equal((await delivery('msg_late_payment', 'payment.succeeded', payment)).status, 200);
    assert.deepEqual(await Promise.all([plan(buyer.token), plan(other.token)]), ['gratuit', 'gratuit']);
    assert.equal((await subscription(buyer.token))[0].statut, 'expire');

    // Worker : même parcours, le plan vient de la variante payée.
    assert.deepEqual(await read(await startCheckout(buyer.token, 'http://localhost:3000', 'worker')),
      { url: `https://whop.com/checkout/${workerCheckout}/` });
    const workerPayment = { ...payment, membership_id: workerMembership, checkout_configuration_id: workerCheckout, variant_id: workerVariant };
    // Un paiement Pro qui réutilise le checkout Worker n'accorde rien.
    assert.equal((await delivery('msg_mixed', 'payment.succeeded', { ...workerPayment, variant_id: variant, membership_id: membershipId })).status, 200);
    assert.equal(await plan(buyer.token), 'gratuit');
    assert.equal((await delivery('msg_worker', 'payment.succeeded', workerPayment)).status, 200);
    assert.deepEqual(await Promise.all([plan(buyer.token), plan(other.token)]), ['worker', 'gratuit']);

    // Annuel : 12 mois à -20 %, période de 365 jours. Mauvais prix ou mauvaise durée : aucun paiement.
    const yearly = (chosen: string, rythme = 'an') => startCheckout(other.token, 'http://localhost:3000', chosen, rythme);
    assert.equal((await yearly('pro', 'semaine')).status, 400);
    yearlyDays = 30;
    assert.equal((await yearly('pro')).status, 503);
    yearlyDays = 365; yearlyPro = 7.99;
    assert.equal((await yearly('pro')).status, 503);
    yearlyPro = 76.7;
    assert.deepEqual(await read(await yearly('worker')), { url: `https://whop.com/checkout/ch_aw${runId}/` });
    assert.deepEqual(await read(await yearly('pro')), { url: `https://whop.com/checkout/ch_ap${runId}/` });
    assert.equal((await delivery('msg_yearly', 'payment.succeeded', { ...payment, membership_id: yearlyState.id,
      checkout_configuration_id: `ch_ap${runId}`, variant_id: annual.pro })).status, 200);
    assert.equal(await plan(other.token), 'pro');
    assert.equal(Date.parse((await subscription(other.token))[0].fin), Date.parse(yearlyEnd));
    // Sans offre annuelle dans Whop, l'annuel est refusé et le mensuel reste ouvert.
    const monthlyOnly = whop({ supabaseUrl, publishableKey, serviceKey, apiKey: 'fixture', webhookSecret, account, dashboardUrl,
      variants: { pro: variant, worker: workerVariant }, annual: { pro: '', worker: '' } });
    assert.equal((await monthlyOnly(new Request(`${supabaseUrl}/functions/v1/whop/checkout`, {
      method: 'POST', headers: { Authorization: `Bearer ${buyer.token}` }, body: JSON.stringify({ plan: 'pro', rythme: 'an' }),
    }))).status, 503);
  } finally {
    for (const user of [buyer, other]) await local(`/auth/v1/admin/users/${user.id}`, serviceKey, 'DELETE');
  }
});
