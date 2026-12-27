// Google Agenda : connexion Google en lecture seule, sur le modèle de la fonction « outlook ». Le serveur garde seulement le jeton
// de renouvellement, chiffré, et donne au navigateur un jeton d'accès court ; le navigateur appelle l'API Google Agenda lui-même.
// Relier est réservé à Worker (comme toutes les intégrations) ; une connexion déjà faite continue de marcher.

// Un seul périmètre : les noms des agendas affichés chez Google et leurs rendez-vous, jamais d'écriture.
export const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly'
const TOKEN = 'https://oauth2.googleapis.com/token'
const PRINCIPAL = 'https://www.googleapis.com/calendar/v3/calendars/primary' // son identifiant est l'adresse du compte
const encoder = new TextEncoder(), decoder = new TextDecoder()
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
const unb64u = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))

export type Lien = { email: string; credential: string | null }
type Store = {
  plan(user: string, authorization: string): Promise<string>
  find(user: string): Promise<Lien | undefined>
  save(user: string, lien: Lien): Promise<void>
  replace(user: string, avant: string, credential: string | null): Promise<boolean>
  remove(user: string): Promise<void>
}
type Settings = { supabaseUrl: string; publishableKey: string; clientId: string; clientSecret: string; redirectUri: string; encryptionKey: string }

export function googleAgendaSession(settings: Settings, store: Store, request: typeof fetch = fetch) {
  const origin = settings.redirectUri ? new URL(settings.redirectUri).origin : ''
  let cle: Promise<CryptoKey> | undefined
  const key = () => cle ??= crypto.subtle.importKey('raw', unb64u(settings.encryptionKey), 'AES-GCM', false, ['encrypt', 'decrypt'])
  async function seal(text: string, lien: string) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(lien) }, await key(), encoder.encode(text))
    return `${b64u(iv)}.${b64u(new Uint8Array(c))}`
  }
  async function unseal(sealed: string, lien: string) {
    const [iv, c] = sealed.split('.')
    return decoder.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(iv), additionalData: encoder.encode(lien) }, await key(), unb64u(c)))
  }
  // Échange auprès de Google. null : autorisation retirée ou expirée (il faut se reconnecter).
  async function jeton(params: Record<string, string>) {
    const r = await request(TOKEN, {
      method: 'POST',
      body: new URLSearchParams({ client_id: settings.clientId, client_secret: settings.clientSecret, ...params }),
      signal: AbortSignal.timeout(10000),
    })
    const data = await r.json().catch(() => ({}))
    if (r.status === 400 && data.error === 'invalid_grant') return null
    if (!r.ok || typeof data.access_token !== 'string' || typeof data.expires_in !== 'number' || data.expires_in <= 0) throw new Error('Google indisponible')
    return { token: data.access_token as string, expiresAt: Date.now() + data.expires_in * 1000, refresh: data.refresh_token as string | undefined,
      agenda: String(data.scope ?? '').split(/\s+/).includes(SCOPE) }
  }

  return async (req: Request) => {
    const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' }
    if (!origin || req.headers.get('origin') !== origin) return new Response(null, { status: 403, headers })
    const cors = { ...headers, 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-requested-with' }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    const json = (data: object, status = 200) => Response.json(data, { status, headers: cors })
    if (req.method !== 'POST' || req.headers.get('x-requested-with') !== 'XmlHttpRequest') return json({ status: 'error' }, 405)
    const authorization = req.headers.get('authorization')
    if (!authorization?.startsWith('Bearer ')) return json({ status: 'error' }, 401)
    const body = await req.json().catch(() => null)
    const action = body?.action
    if (!['start', 'finish', 'restore', 'disconnect'].includes(action)) return json({ status: 'error' }, 400)
    if (!settings.clientId || !settings.clientSecret || !settings.encryptionKey) return json({ status: 'error' }, 503)
    try {
      const auth = await request(`${settings.supabaseUrl}/auth/v1/user`, { headers: { authorization, apikey: settings.publishableKey }, signal: AbortSignal.timeout(8000) })
      if (auth.status === 401 || auth.status === 403) return json({ status: 'error' }, 401)
      if (!auth.ok) return json({ status: 'error' }, 503)
      const { id: user } = await auth.json()
      if (typeof user !== 'string' || !user) return json({ status: 'error' }, 401)
      // Pas de révocation chez Google : elle couperait aussi Gmail, relié par la même appli Google.
      if (action === 'disconnect') { await store.remove(user); return json({ status: 'missing' }) }

      if (action === 'start') {
        if (await store.plan(user, authorization) !== 'worker') return json({ status: 'plan' }, 403)
        const verifier = b64u(crypto.getRandomValues(new Uint8Array(32)))
        const challenge = b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(verifier))))
        const state = await seal(JSON.stringify({ verifier, exp: Date.now() + 600_000 }), `consent:${user}`)
        const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
        url.search = new URLSearchParams({
          client_id: settings.clientId, response_type: 'code', redirect_uri: settings.redirectUri, scope: SCOPE,
          access_type: 'offline', prompt: 'consent select_account', include_granted_scopes: 'false',
          state, code_challenge: challenge, code_challenge_method: 'S256',
        }).toString()
        return json({ status: 'authorize', url: url.href })
      }

      if (action === 'finish') {
        if (typeof body.code !== 'string' || !body.code || body.code.length > 4096 || typeof body.state !== 'string' || body.state.length > 2048) return json({ status: 'error' }, 400)
        const consent = await unseal(body.state, `consent:${user}`).then(JSON.parse, () => null)
        if (!consent || consent.exp <= Date.now()) return json({ status: 'error' }, 400)
        const acces = await jeton({ grant_type: 'authorization_code', code: body.code, redirect_uri: settings.redirectUri, code_verifier: consent.verifier })
        if (!acces?.refresh) return json({ status: 'error' }, 409)
        if (!acces.agenda) return json({ status: 'refus' }, 409)
        const principal = await request(PRINCIPAL, { headers: { Authorization: `Bearer ${acces.token}` }, signal: AbortSignal.timeout(8000) })
        if (!principal.ok) return json({ status: 'error' }, 502)
        const email = String((await principal.json()).id ?? '').slice(0, 254)
        if (!email.includes('@')) return json({ status: 'error' }, 502)
        await store.save(user, { email, credential: await seal(acces.refresh, `refresh:${user}`) })
        return json({ status: 'ready', email, token: acces.token, expiresAt: acces.expiresAt })
      }

      // restore : un jeton d'accès neuf.
      const lien = await store.find(user)
      if (!lien) return json({ status: 'missing' })
      if (!lien.credential) return json({ status: 'reconnect', email: lien.email })
      const acces = await jeton({ grant_type: 'refresh_token', refresh_token: await unseal(lien.credential, `refresh:${user}`) })
      if (!acces) {
        if (!await store.replace(user, lien.credential, null)) return json({ status: 'error' }, 409)
        return json({ status: 'reconnect', email: lien.email })
      }
      return json({ status: 'ready', email: lien.email, token: acces.token, expiresAt: acces.expiresAt })
    } catch {
      return json({ status: 'error' }, 503)
    }
  }
}
