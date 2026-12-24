// Outlook : connexion Microsoft (agenda et mails), comme Gmail. Le serveur garde seulement le jeton de renouvellement,
// chiffré, et donne au navigateur un jeton d'accès court ; le navigateur appelle Microsoft Graph lui-même.
// Agenda : tous les abonnements. Mails : abonnement Worker (vérifié à la connexion et à chaque renouvellement).

const AUTH = 'https://login.microsoftonline.com/common/oauth2/v2.0'
const GRAPH = 'https://graph.microsoft.com'
const BASE = ['offline_access', 'openid', 'email', 'User.Read']
const AGENDA = ['Calendars.Read'] // lecture seule pour l'instant : l'écriture demandera un nouvel accord
const MAILS = ['Mail.Read', 'Mail.Send']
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
type Droits = { agenda: boolean; mails: boolean }
type Secret = Droits & { refresh: string }

// Microsoft renvoie les périmètres accordés, parfois avec le préfixe Graph.
export function droitsDe(scope: unknown): Droits {
  const s = new Set(String(scope ?? '').split(/\s+/).map(x => x.replace(`${GRAPH}/`, '').toLowerCase()))
  return { agenda: AGENDA.every(x => s.has(x.toLowerCase())), mails: MAILS.every(x => s.has(x.toLowerCase())) }
}
export const perimetres = (d: Droits) => [...BASE, ...(d.agenda ? AGENDA : []), ...(d.mails ? MAILS : [])].join(' ')

export function outlookSession(settings: Settings, store: Store, request: typeof fetch = fetch) {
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
  // Échange auprès de Microsoft. null : autorisation retirée ou expirée (il faut se reconnecter).
  async function jeton(params: Record<string, string>) {
    const r = await request(`${AUTH}/token`, {
      method: 'POST',
      body: new URLSearchParams({ client_id: settings.clientId, client_secret: settings.clientSecret, ...params }),
      signal: AbortSignal.timeout(10000),
    })
    const data = await r.json().catch(() => ({}))
    if (r.status === 400 && ['invalid_grant', 'interaction_required', 'consent_required'].includes(data.error)) return null
    if (!r.ok || typeof data.access_token !== 'string' || typeof data.expires_in !== 'number' || data.expires_in <= 0) throw new Error('Microsoft indisponible')
    return { token: data.access_token as string, expiresAt: Date.now() + data.expires_in * 1000, refresh: data.refresh_token as string | undefined, droits: droitsDe(data.scope) }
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
    if (!['start', 'finish', 'restore', 'retirer', 'disconnect'].includes(action)) return json({ status: 'error' }, 400)
    if (!settings.clientId || !settings.clientSecret || !settings.encryptionKey) return json({ status: 'error' }, 503)
    try {
      const auth = await request(`${settings.supabaseUrl}/auth/v1/user`, { headers: { authorization, apikey: settings.publishableKey }, signal: AbortSignal.timeout(8000) })
      if (auth.status === 401 || auth.status === 403) return json({ status: 'error' }, 401)
      if (!auth.ok) return json({ status: 'error' }, 503)
      const { id: user } = await auth.json()
      if (typeof user !== 'string' || !user) return json({ status: 'error' }, 401)
      if (action === 'disconnect') { await store.remove(user); return json({ status: 'missing' }) }
      const worker = async () => await store.plan(user, authorization) === 'worker'

      if (action === 'start') {
        let { agenda, mails } = body
        if (typeof agenda !== 'boolean' || typeof mails !== 'boolean' || !(agenda || mails)) return json({ status: 'error' }, 400)
        if (mails && !await worker()) return json({ status: 'plan' }, 403)
        // Une seule connexion Microsoft pour l'Agenda et Mail : on redemande aussi ce qui était déjà accordé, sinon le nouvel accord l'effacerait.
        const avant = await store.find(user)
        if (avant?.credential) {
          const secret: Secret | null = await unseal(avant.credential, `refresh:${user}`).then(JSON.parse, () => null)
          agenda ||= !!secret?.agenda
          mails ||= !!secret?.mails && await worker()
        }
        const verifier = b64u(crypto.getRandomValues(new Uint8Array(32)))
        const challenge = b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(verifier))))
        const state = await seal(JSON.stringify({ verifier, exp: Date.now() + 600_000, agenda, mails }), `consent:${user}`)
        const url = new URL(`${AUTH}/authorize`)
        url.search = new URLSearchParams({
          client_id: settings.clientId, response_type: 'code', redirect_uri: settings.redirectUri, response_mode: 'query',
          scope: perimetres({ agenda, mails }), state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account',
        }).toString()
        return json({ status: 'authorize', url: url.href })
      }

      if (action === 'finish') {
        if (typeof body.code !== 'string' || !body.code || body.code.length > 4096 || typeof body.state !== 'string' || body.state.length > 2048) return json({ status: 'error' }, 400)
        const consent = await unseal(body.state, `consent:${user}`).then(JSON.parse, () => null)
        if (!consent || consent.exp <= Date.now()) return json({ status: 'error' }, 400)
        const acces = await jeton({ grant_type: 'authorization_code', code: body.code, redirect_uri: settings.redirectUri, code_verifier: consent.verifier, scope: perimetres(consent) })
        if (!acces?.refresh) return json({ status: 'error' }, 409)
        // Seulement ce qui a été demandé ET accordé (une fac peut refuser une partie).
        const droits = { agenda: consent.agenda && acces.droits.agenda, mails: consent.mails && acces.droits.mails }
        if (!droits.agenda && !droits.mails) return json({ status: 'refus' }, 409)
        const moi = await request(`${GRAPH}/v1.0/me?$select=mail,userPrincipalName`, { headers: { Authorization: `Bearer ${acces.token}` }, signal: AbortSignal.timeout(8000) })
        if (!moi.ok) return json({ status: 'error' }, 502)
        const profil = await moi.json()
        const email = String(profil.mail || profil.userPrincipalName || '').slice(0, 254)
        if (!email.includes('@')) return json({ status: 'error' }, 502)
        await store.save(user, { email, credential: await seal(JSON.stringify({ refresh: acces.refresh, ...droits }), `refresh:${user}`) })
        return json({ status: 'ready', email, token: acces.token, expiresAt: acces.expiresAt, ...droits })
      }

      // retirer : couper Mail ou l'Agenda sans toucher à l'autre ; le dernier retiré délie le compte.
      if (action === 'retirer') {
        if (!['agenda', 'mails'].includes(body.droit)) return json({ status: 'error' }, 400)
        const lien = await store.find(user)
        const secret: Secret | null = lien?.credential ? JSON.parse(await unseal(lien.credential, `refresh:${user}`)) : null
        if (!lien?.credential || !secret?.[body.droit === 'agenda' ? 'mails' : 'agenda']) { await store.remove(user); return json({ status: 'missing' }) }
        const reste = await seal(JSON.stringify({ ...secret, [body.droit]: false }), `refresh:${user}`)
        return await store.replace(user, lien.credential, reste) ? json({ status: 'retire' }) : json({ status: 'error' }, 409)
      }

      // restore : un jeton d'accès neuf pour les droits encore valables.
      const lien = await store.find(user)
      if (!lien) return json({ status: 'missing' })
      if (!lien.credential) return json({ status: 'reconnect', email: lien.email })
      const secret: Secret = JSON.parse(await unseal(lien.credential, `refresh:${user}`))
      // Plus Worker : le jeton ne couvre plus les mails, sans rien effacer (ils reviennent si l'abonnement revient).
      const voulu = { agenda: secret.agenda, mails: secret.mails && await worker() }
      if (!voulu.agenda && !voulu.mails) return json({ status: 'plan', email: lien.email })
      const acces = await jeton({ grant_type: 'refresh_token', refresh_token: secret.refresh, scope: perimetres(voulu) })
      if (!acces) {
        if (!await store.replace(user, lien.credential, null)) return json({ status: 'error' }, 409)
        return json({ status: 'reconnect', email: lien.email })
      }
      // Microsoft fait tourner le jeton de renouvellement : on garde le nouveau.
      if (acces.refresh && acces.refresh !== secret.refresh) {
        const neuf = await seal(JSON.stringify({ ...secret, refresh: acces.refresh }), `refresh:${user}`)
        if (!await store.replace(user, lien.credential, neuf)) return json({ status: 'error' }, 409)
      }
      return json({ status: 'ready', email: lien.email, token: acces.token, expiresAt: acces.expiresAt, agenda: voulu.agenda && acces.droits.agenda, mails: voulu.mails && acces.droits.mails })
    } catch {
      return json({ status: 'error' }, 503)
    }
  }
}
