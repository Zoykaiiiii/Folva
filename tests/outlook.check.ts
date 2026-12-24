// node --test tests/outlook.check.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { droitsDe, outlookSession, perimetres, type Lien } from '../supabase/functions/outlook/handler.ts'

test('Les droits accordés se lisent avec ou sans préfixe Graph', () => {
  assert.deepEqual(droitsDe('openid email Calendars.Read User.Read'), { agenda: true, mails: false })
  assert.deepEqual(droitsDe('https://graph.microsoft.com/Mail.Read https://graph.microsoft.com/Mail.Send'), { agenda: false, mails: true })
  assert.deepEqual(droitsDe('Mail.Read'), { agenda: false, mails: false }, 'lire sans envoyer : pas de mails')
  assert.equal(perimetres({ agenda: true, mails: false }), 'offline_access openid email User.Read Calendars.Read')
})

function monde(plan = 'worker') {
  const origin = 'https://folva.example'
  const liens = new Map<string, Lien>()
  const appels: { url: string; body?: URLSearchParams }[] = []
  let n = 0, refus = false, scope = 'openid email User.Read Calendars.Read Mail.Read Mail.Send'
  const faux = (async (url: string | URL, init?: RequestInit) => {
    const u = String(url)
    appels.push({ url: u, body: init?.body instanceof URLSearchParams ? init.body : undefined })
    if (u.endsWith('/auth/v1/user')) return Response.json({ id: 'u1' })
    if (u.endsWith('/oauth2/v2.0/token')) {
      if (refus) return Response.json({ error: 'invalid_grant' }, { status: 400 })
      const asked = (init!.body as URLSearchParams).get('scope') ?? ''
      return Response.json({ access_token: `acces${++n}`, refresh_token: `refresh${n}`, expires_in: 3600, scope: scope.split(' ').filter(s => asked.includes(s) || !/^(Mail|Calendars)/.test(s)).join(' ') })
    }
    if (u.startsWith('https://graph.microsoft.com/v1.0/me')) return Response.json({ mail: 'lea@outlook.fr' })
    return new Response('{}', { status: 404 })
  }) as typeof fetch
  const h = outlookSession({ supabaseUrl: 'https://sb.example', publishableKey: 'pk', clientId: 'cid', clientSecret: 'cs', redirectUri: `${origin}/outlook-retour.html`,
    encryptionKey: btoa(String.fromCharCode(...new Uint8Array(32).fill(5))) }, {
    plan: async () => plan, find: async u => liens.get(u), save: async (u, l) => { liens.set(u, l) },
    replace: async (u, avant, c) => { if (liens.get(u)?.credential !== avant) return false; liens.set(u, { ...liens.get(u)!, credential: c }); return true },
    remove: async u => { liens.delete(u) },
  }, faux)
  const req = async (body: object, o = origin) => {
    const r = await h(new Request('https://fn.example/outlook', { method: 'POST', body: JSON.stringify(body), headers: { origin: o, authorization: 'Bearer x', 'x-requested-with': 'XmlHttpRequest' } }))
    return { code: r.status, j: await r.json().catch(() => null) }
  }
  return { req, liens, appels, set: (o: { plan?: string; refus?: boolean; scope?: string }) => { if (o.plan) plan = o.plan; if (o.refus !== undefined) refus = o.refus; if (o.scope) scope = o.scope } }
}

test('Connexion, renouvellement qui fait tourner le jeton, jeton jamais stocké en clair', async () => {
  const m = monde()
  assert.equal((await m.req({ action: 'restore' }, 'https://pirate.example')).code, 403)
  assert.deepEqual((await m.req({ action: 'restore' })).j, { status: 'missing' })
  const start = (await m.req({ action: 'start', agenda: true, mails: true })).j
  const url = new URL(start.url)
  assert.equal(url.origin + url.pathname, 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize')
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
  assert.match(url.searchParams.get('scope')!, /Calendars\.Read Mail\.Read Mail\.Send/)
  assert.equal((await m.req({ action: 'finish', code: 'c', state: 'faux.etat' })).code, 400)
  const fini = (await m.req({ action: 'finish', code: 'c', state: url.searchParams.get('state') })).j
  assert.deepEqual({ ...fini, expiresAt: 0 }, { status: 'ready', email: 'lea@outlook.fr', token: 'acces1', expiresAt: 0, agenda: true, mails: true })
  assert.ok(m.appels.find(a => a.body?.get('grant_type') === 'authorization_code')?.body?.get('code_verifier'), 'PKCE')
  assert.equal(JSON.stringify([...m.liens.values()]).includes('refresh1'), false, 'chiffré')
  const r = (await m.req({ action: 'restore' })).j
  assert.equal(r.token, 'acces2')
  assert.equal(m.appels.filter(a => a.body?.get('grant_type') === 'refresh_token').at(-1)!.body!.get('refresh_token'), 'refresh1')
  await m.req({ action: 'restore' })
  assert.equal(m.appels.filter(a => a.body?.get('grant_type') === 'refresh_token').at(-1)!.body!.get('refresh_token'), 'refresh2', 'le jeton tourné est gardé')
})

test('Mails réservés à Worker ; accès retiré → se reconnecter ; déconnexion', async () => {
  const m = monde('pro')
  assert.equal((await m.req({ action: 'start', agenda: false, mails: true })).code, 403)
  const url = new URL((await m.req({ action: 'start', agenda: true, mails: false })).j.url)
  assert.doesNotMatch(url.searchParams.get('scope')!, /Mail/)
  const fini = (await m.req({ action: 'finish', code: 'c', state: url.searchParams.get('state') })).j
  assert.equal(fini.mails, false)
  assert.equal(fini.agenda, true)
  // Une fac qui refuse l'agenda : rien d'accordé → refus.
  const m2 = monde(); m2.set({ scope: 'openid User.Read' })
  const u2 = new URL((await m2.req({ action: 'start', agenda: true, mails: false })).j.url)
  assert.deepEqual((await m2.req({ action: 'finish', code: 'c', state: u2.searchParams.get('state') })).j, { status: 'refus' })
  m.set({ refus: true })
  assert.deepEqual((await m.req({ action: 'restore' })).j, { status: 'reconnect', email: 'lea@outlook.fr' })
  assert.deepEqual((await m.req({ action: 'disconnect' })).j, { status: 'missing' })
  assert.equal(m.liens.size, 0)
})

test('Relier Mail garde l’Agenda déjà connecté', async () => {
  const m = monde()
  const u1 = new URL((await m.req({ action: 'start', agenda: true, mails: false })).j.url)
  await m.req({ action: 'finish', code: 'c', state: u1.searchParams.get('state') })
  const u2 = new URL((await m.req({ action: 'start', agenda: false, mails: true })).j.url)
  assert.match(u2.searchParams.get('scope')!, /Calendars\.Read.*Mail\.Read/)
  const fini = (await m.req({ action: 'finish', code: 'c', state: u2.searchParams.get('state') })).j
  assert.deepEqual([fini.agenda, fini.mails], [true, true])
})

test('Retirer un usage garde l’autre ; le dernier délie le compte', async () => {
  const m = monde()
  const u = new URL((await m.req({ action: 'start', agenda: true, mails: true })).j.url)
  await m.req({ action: 'finish', code: 'c', state: u.searchParams.get('state') })
  assert.equal((await m.req({ action: 'retirer', droit: 'tout' })).code, 400)
  assert.deepEqual((await m.req({ action: 'retirer', droit: 'agenda' })).j, { status: 'retire' })
  const r = (await m.req({ action: 'restore' })).j
  assert.deepEqual([r.agenda, r.mails], [false, true])
  assert.deepEqual((await m.req({ action: 'retirer', droit: 'mails' })).j, { status: 'missing' })
  assert.equal(m.liens.size, 0)
})
