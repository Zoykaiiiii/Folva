// node --test tests/google-agenda.check.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { googleAgendaSession, SCOPE, type Lien } from '../supabase/functions/google-agenda/handler.ts'

function monde(plan = 'worker') {
  const origin = 'https://folva.example'
  const liens = new Map<string, Lien>()
  const appels: { url: string; body?: URLSearchParams }[] = []
  let n = 0, refus = false, scope = SCOPE, user = 'u1'
  const faux = (async (url: string | URL, init?: RequestInit) => {
    const u = String(url), body = init?.body instanceof URLSearchParams ? init.body : undefined
    appels.push({ url: u, body })
    if (u.endsWith('/auth/v1/user')) return Response.json({ id: user })
    if (u === 'https://oauth2.googleapis.com/token') {
      if (refus) return Response.json({ error: 'invalid_grant' }, { status: 400 })
      // Google ne redonne pas de jeton de renouvellement quand on renouvelle.
      return Response.json({ access_token: `acces${++n}`, expires_in: 3600, scope, ...(body?.get('grant_type') === 'authorization_code' && { refresh_token: 'refresh-secret' }) })
    }
    if (u.endsWith('/calendars/primary')) return Response.json({ id: 'lea@gmail.com' })
    return new Response('{}', { status: 404 })
  }) as typeof fetch
  const h = googleAgendaSession({ supabaseUrl: 'https://sb.example', publishableKey: 'pk', clientId: 'cid', clientSecret: 'cs', redirectUri: `${origin}/google-retour.html`,
    encryptionKey: btoa(String.fromCharCode(...new Uint8Array(32).fill(5))) }, {
    plan: async () => plan, find: async u => liens.get(u), save: async (u, l) => { liens.set(u, l) },
    replace: async (u, avant, c) => { if (liens.get(u)?.credential !== avant) return false; liens.set(u, { ...liens.get(u)!, credential: c }); return true },
    remove: async u => { liens.delete(u) },
  }, faux)
  const req = async (body: object, o = origin) => {
    const r = await h(new Request('https://fn.example/google-agenda', { method: 'POST', body: JSON.stringify(body), headers: { origin: o, authorization: 'Bearer x', 'x-requested-with': 'XmlHttpRequest' } }))
    return { code: r.status, j: await r.json().catch(() => null) }
  }
  const etat = async () => new URL((await req({ action: 'start' })).j.url).searchParams.get('state')
  return { req, etat, liens, appels, set: (o: { refus?: boolean; scope?: string; user?: string }) => { if (o.refus !== undefined) refus = o.refus; if (o.scope !== undefined) scope = o.scope; if (o.user) user = o.user } }
}

test('Connexion en lecture seule, jeton chiffré, renouvellement', async () => {
  const m = monde()
  assert.equal((await m.req({ action: 'restore' }, 'https://pirate.example')).code, 403)
  assert.deepEqual((await m.req({ action: 'restore' })).j, { status: 'missing' })
  const url = new URL((await m.req({ action: 'start' })).j.url)
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth')
  assert.equal(url.searchParams.get('scope'), 'https://www.googleapis.com/auth/calendar.readonly')
  assert.equal(url.searchParams.get('access_type'), 'offline')
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
  assert.equal((await m.req({ action: 'finish', code: 'c', state: 'faux.etat' })).code, 400)
  const fini = (await m.req({ action: 'finish', code: 'c', state: url.searchParams.get('state') })).j
  assert.deepEqual({ ...fini, expiresAt: 0 }, { status: 'ready', email: 'lea@gmail.com', token: 'acces1', expiresAt: 0 })
  assert.ok(m.appels.find(a => a.body?.get('grant_type') === 'authorization_code')?.body?.get('code_verifier'), 'PKCE')
  assert.equal(JSON.stringify([...m.liens.values()]).includes('refresh-secret'), false, 'chiffré')
  assert.equal((await m.req({ action: 'restore' })).j.token, 'acces2')
  assert.equal(m.appels.at(-1)!.body!.get('refresh_token'), 'refresh-secret')
})

test('Réservé à Worker ; un accord commencé par un autre compte est refusé', async () => {
  assert.deepEqual(await monde('pro').req({ action: 'start' }), { code: 403, j: { status: 'plan' } })
  const m = monde(), state = await m.etat()
  m.set({ user: 'u2' })
  assert.equal((await m.req({ action: 'finish', code: 'c', state })).code, 400)
  assert.equal(m.liens.size, 0)
})

test('Case agenda décochée chez Google, accès retiré, déconnexion', async () => {
  const m = monde()
  m.set({ scope: 'openid' })
  assert.deepEqual(await m.req({ action: 'finish', code: 'c', state: await m.etat() }), { code: 409, j: { status: 'refus' } })
  assert.equal(m.liens.size, 0)
  m.set({ scope: SCOPE })
  await m.req({ action: 'finish', code: 'c', state: await m.etat() })
  m.set({ refus: true })
  assert.deepEqual((await m.req({ action: 'restore' })).j, { status: 'reconnect', email: 'lea@gmail.com' })
  assert.deepEqual((await m.req({ action: 'disconnect' })).j, { status: 'missing' })
  assert.equal(m.liens.size, 0)
})
