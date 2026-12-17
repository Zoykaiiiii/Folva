// Notion : relie le widget Tâches à une base Notion, synchronisée dans les deux sens.
// Le serveur garde seulement le jeton (chiffré), la base choisie et la liste des pages déjà vues (pour reconnaître
// une tâche supprimée dans Folva). Les tâches restent dans la ligne « taches » de l'utilisateur.
// Règle de fusion : un changement fait dans Folva part vers Notion ; sinon un changement fait dans Notion revient.

export type Lien = { workspace: string; credential: string; base: string | null; base_nom: string | null; connus: string[] }
type Store = {
  find(user: string): Promise<Lien | undefined>
  save(user: string, lien: Lien): Promise<void>
  remove(user: string): Promise<void>
}
type Settings = { supabaseUrl: string; publishableKey: string; clientId: string; clientSecret: string; redirectUri: string; encryptionKey: string }
export type Tache = { id: string; text: string; done: boolean; due?: string; notion?: { p: string; v: string; h: string }; [k: string]: unknown }
type Page = { id: string; v: string; text: string; done: boolean; due?: string }
type Schema = { titre: string; fait?: { cle: string; type: 'checkbox' } | { cle: string; type: 'status'; oui: string; non: string; finis: Set<string> }; date?: string }

const API = 'https://api.notion.com/v1'
const VERSION = '2022-06-28'
const MAX_TACHES = 100, MAX_TEXTE = 140, MAX_ECRITURES = 30
const encoder = new TextEncoder(), decoder = new TextDecoder()
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
const unb64u = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
const jour = (s: unknown) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : undefined

// Empreinte courte (FNV-1a) de ce que la synchro compare : texte, fait, échéance.
export function empreinte(t: { text: string; done: boolean; due?: string }) {
  let h = 0x811c9dc5
  for (const c of `${t.done ? 1 : 0}|${t.due ?? ''}|${t.text}`) { h ^= c.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0 }
  return h.toString(36)
}

// deno-lint-ignore no-explicit-any
export function lireSchema(base: any): Schema | null {
  const props = Object.entries(base?.properties ?? {}) as [string, any][]
  const titre = props.find(([, p]) => p.type === 'title')?.[0]
  if (!titre) return null
  const schema: Schema = { titre }
  const coche = props.find(([, p]) => p.type === 'checkbox')
  const statut = props.find(([, p]) => p.type === 'status')
  if (coche) schema.fait = { cle: coche[0], type: 'checkbox' }
  else if (statut) {
    const s = statut[1].status, noms = new Map((s?.options ?? []).map((o: any) => [o.id, o.name]))
    const groupe = (n: string) => (s?.groups ?? []).find((g: any) => g.name === n)?.option_ids ?? []
    const finis = new Set<string>(groupe('Complete').map((id: string) => noms.get(id)).filter(Boolean))
    const oui = [...finis][0], non = noms.get(groupe('To-do')[0]) ?? noms.get(groupe('In progress')[0])
    if (oui && non) schema.fait = { cle: statut[0], type: 'status', oui, non: non as string, finis }
  }
  const date = props.find(([, p]) => p.type === 'date')?.[0]
  if (date) schema.date = date
  return schema
}

// deno-lint-ignore no-explicit-any
export function lirePage(p: any, s: Schema): Page {
  const pr = p.properties ?? {}
  const text = (pr[s.titre]?.title ?? []).map((x: any) => x.plain_text ?? '').join('').trim().slice(0, MAX_TEXTE) || 'Sans titre'
  const f = s.fait
  const done = !f ? false : f.type === 'checkbox' ? pr[f.cle]?.checkbox === true : f.finis.has(pr[f.cle]?.status?.name)
  const page: Page = { id: p.id, v: p.last_edited_time, text, done }
  const due = s.date ? jour(pr[s.date]?.date?.start) : undefined
  if (due) page.due = due
  return page
}

export function proprietes(t: { text: string; done: boolean; due?: string }, s: Schema) {
  // deno-lint-ignore no-explicit-any
  const out: Record<string, any> = { [s.titre]: { title: [{ text: { content: t.text } }] } }
  if (s.fait?.type === 'checkbox') out[s.fait.cle] = { checkbox: t.done }
  else if (s.fait?.type === 'status') out[s.fait.cle] = { status: { name: t.done ? s.fait.oui : s.fait.non } }
  if (s.date) out[s.date] = { date: t.due ? { start: t.due } : null }
  return out
}

type Notion = {
  pages(): Promise<Page[]>
  creer(t: Tache): Promise<Page>
  modifier(id: string, t: Tache): Promise<Page | null>
  archiver(id: string): Promise<void>
}

// Fusionne les tâches de Folva et les pages de la base. Renvoie les tâches à enregistrer et les pages connues.
export async function fusionner(items: Tache[], connus: string[], n: Notion) {
  const pages = new Map((await n.pages()).map(p => [p.id, p]))
  const vus = new Set(connus)
  const lier = (t: Tache, p: Page): Tache => {
    const out: Tache = { ...t, text: p.text, done: p.done, notion: { p: p.id, v: p.v, h: '' } }
    if (p.due) out.due = p.due; else delete out.due
    out.notion!.h = empreinte(out)
    return out
  }
  let ecritures = 0
  const out: Tache[] = []
  for (const t of items) {
    const lien = t.notion?.p
    const page = lien ? pages.get(lien) : undefined
    const changeIci = !t.notion || empreinte(t) !== t.notion.h
    if (lien) pages.delete(lien)
    if (lien && page) {
      if (!changeIci) { out.push(page.v === t.notion!.v ? t : lier(t, page)); continue }
      if (ecritures++ >= MAX_ECRITURES) { out.push(t); continue }
      const neuve = await n.modifier(lien, t)
      out.push(neuve ? lier(t, { ...neuve, text: t.text, done: t.done, due: t.due }) : t)
      continue
    }
    // Page supprimée dans Notion : la tâche part aussi, sauf si elle vient d'être modifiée ici (elle repart vers Notion).
    if (lien && !changeIci) continue
    if (ecritures++ >= MAX_ECRITURES) { const { notion: _, ...seule } = t; out.push(seule as Tache); continue }
    const creee = await n.creer(t)
    out.push(lier(t, { ...creee, text: t.text, done: t.done, due: t.due }))
  }
  // Pages restantes : déjà vues = supprimées dans Folva → archivées dans Notion ; nouvelles → ajoutées à Folva.
  for (const p of pages.values()) {
    if (vus.has(p.id)) { if (ecritures++ < MAX_ECRITURES) await n.archiver(p.id); else out.push(lier({ id: crypto.randomUUID(), text: '', done: false }, p)); continue }
    if (out.length >= MAX_TACHES) break
    out.push(lier({ id: crypto.randomUUID(), text: '', done: false }, p))
  }
  return { items: out, connus: out.map(t => t.notion?.p).filter((x): x is string => !!x) }
}

function nettoyer(brut: unknown): Tache[] | null {
  if (!Array.isArray(brut) || brut.length > MAX_TACHES) return null
  const out: Tache[] = []
  for (const t of brut) {
    if (!t || typeof t !== 'object' || typeof t.id !== 'string' || typeof t.text !== 'string') return null
    const n = t.notion
    const propre: Tache = { ...t, text: t.text.slice(0, MAX_TEXTE), done: t.done === true }
    if (n !== undefined && (!n || typeof n.p !== 'string' || typeof n.v !== 'string' || typeof n.h !== 'string')) delete propre.notion
    if (t.due !== undefined && !jour(t.due)) delete propre.due
    out.push(propre)
  }
  return out
}

export function notionSession(settings: Settings, store: Store, request: typeof fetch = fetch) {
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
    if (!['etat', 'start', 'finish', 'bases', 'choisir', 'sync', 'disconnect'].includes(action)) return json({ status: 'error' }, 400)
    if (!settings.clientId || !settings.clientSecret || !settings.encryptionKey) return json({ status: 'error' }, 503)
    try {
      const auth = await request(`${settings.supabaseUrl}/auth/v1/user`, { headers: { authorization, apikey: settings.publishableKey }, signal: AbortSignal.timeout(8000) })
      if (auth.status === 401 || auth.status === 403) return json({ status: 'error' }, 401)
      if (!auth.ok) return json({ status: 'error' }, 503)
      const { id: user } = await auth.json()
      if (typeof user !== 'string' || !user) return json({ status: 'error' }, 401)

      if (action === 'start') {
        const state = await seal(JSON.stringify({ exp: Date.now() + 600_000 }), `consent:${user}`)
        const url = new URL(`${API}/oauth/authorize`)
        url.search = new URLSearchParams({ client_id: settings.clientId, response_type: 'code', owner: 'user', redirect_uri: settings.redirectUri, state }).toString()
        return json({ status: 'authorize', url: url.href })
      }
      if (action === 'finish') {
        if (typeof body.code !== 'string' || !body.code || body.code.length > 4096 || typeof body.state !== 'string' || body.state.length > 1024) return json({ status: 'error' }, 400)
        const consent = await unseal(body.state, `consent:${user}`).then(JSON.parse, () => null)
        if (!consent || consent.exp <= Date.now()) return json({ status: 'error' }, 400)
        const r = await request(`${API}/oauth/token`, {
          method: 'POST',
          headers: { Authorization: `Basic ${btoa(`${settings.clientId}:${settings.clientSecret}`)}`, 'Content-Type': 'application/json', 'Notion-Version': VERSION },
          body: JSON.stringify({ grant_type: 'authorization_code', code: body.code, redirect_uri: settings.redirectUri }),
          signal: AbortSignal.timeout(10000),
        })
        const data = await r.json().catch(() => ({}))
        if (!r.ok || typeof data.access_token !== 'string') return json({ status: 'error' }, 502)
        const workspace = String(data.workspace_name ?? 'Notion').slice(0, 80)
        await store.save(user, { workspace, credential: await seal(data.access_token, `token:${user}`), base: null, base_nom: null, connus: [] })
        return json({ status: 'ready', workspace, base: null })
      }

      const lien = await store.find(user)
      if (action === 'disconnect') { if (lien) await store.remove(user); return json({ status: 'missing' }) }
      if (!lien) return json({ status: 'missing' })
      if (action === 'etat') return json({ status: 'ready', workspace: lien.workspace, base: lien.base && { id: lien.base, nom: lien.base_nom } })

      const jeton = await unseal(lien.credential, `token:${user}`)
      const appel = async (chemin: string, init: RequestInit = {}) => {
        for (let essai = 0; ; essai++) {
          const r = await request(`${API}${chemin}`, { ...init, headers: { Authorization: `Bearer ${jeton}`, 'Notion-Version': VERSION, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000) })
          if (r.status === 429 && essai < 2) { await new Promise(ok => setTimeout(ok, 1000 * (essai + 1))); continue }
          return r
        }
      }
      const perdu = async (r: Response) => {
        if (r.status !== 401) return null
        await store.remove(user) // accès retiré dans Notion : on oublie le jeton
        return json({ status: 'missing' })
      }

      if (action === 'bases') {
        const r = await appel('/search', { method: 'POST', body: JSON.stringify({ filter: { property: 'object', value: 'database' }, page_size: 50 }) })
        const fin = await perdu(r); if (fin) return fin
        if (!r.ok) return json({ status: 'error' }, 502)
        const data = await r.json()
        // deno-lint-ignore no-explicit-any
        const bases = (data.results ?? []).map((b: any) => ({ id: b.id, nom: (b.title ?? []).map((x: any) => x.plain_text).join('').trim() || 'Sans titre', ok: !!lireSchema(b) }))
        return json({ status: 'ok', bases })
      }
      if (action === 'choisir') {
        if (typeof body.id !== 'string' || !/^[0-9a-f-]{32,36}$/i.test(body.id)) return json({ status: 'error' }, 400)
        const r = await appel(`/databases/${body.id}`)
        const fin = await perdu(r); if (fin) return fin
        if (!r.ok) return json({ status: 'error' }, 502)
        const base = await r.json()
        if (!lireSchema(base)) return json({ status: 'format' }, 422)
        const nom = (base.title ?? []).map((x: { plain_text: string }) => x.plain_text).join('').trim().slice(0, 80) || 'Sans titre'
        await store.save(user, { ...lien, base: base.id, base_nom: nom, connus: [] })
        return json({ status: 'ready', workspace: lien.workspace, base: { id: base.id, nom } })
      }

      // sync
      if (!lien.base) return json({ status: 'base' })
      const items = nettoyer(body.items)
      if (!items) return json({ status: 'error' }, 400)
      const rb = await appel(`/databases/${lien.base}`)
      const fin = await perdu(rb); if (fin) return fin
      if (rb.status === 404) { await store.save(user, { ...lien, base: null, base_nom: null, connus: [] }); return json({ status: 'base' }) }
      if (!rb.ok) return json({ status: 'error' }, 502)
      const schema = lireSchema(await rb.json())
      if (!schema) return json({ status: 'format' }, 422)
      const ecrire = async (r: Response) => { if (!r.ok) throw new Error(`Notion ${r.status}`); return lirePage(await r.json(), schema) }
      const resultat = await fusionner(items, lien.connus, {
        async pages() {
          const out: Page[] = []
          let curseur: string | undefined
          for (let i = 0; i < 3; i++) {
            const r = await appel(`/databases/${lien.base}/query`, { method: 'POST', body: JSON.stringify({ page_size: 100, ...(curseur ? { start_cursor: curseur } : {}) }) })
            if (!r.ok) throw new Error(`Notion ${r.status}`)
            const data = await r.json()
            out.push(...(data.results ?? []).map((p: unknown) => lirePage(p, schema)))
            if (!data.has_more) break
            curseur = data.next_cursor
          }
          return out
        },
        creer: async t => ecrire(await appel('/pages', { method: 'POST', body: JSON.stringify({ parent: { database_id: lien.base }, properties: proprietes(t, schema) }) })),
        async modifier(id, t) {
          const r = await appel(`/pages/${id}`, { method: 'PATCH', body: JSON.stringify({ properties: proprietes(t, schema) }) })
          return r.status === 404 ? null : ecrire(r)
        },
        async archiver(id) { const r = await appel(`/pages/${id}`, { method: 'PATCH', body: JSON.stringify({ archived: true }) }); if (!r.ok && r.status !== 404) throw new Error(`Notion ${r.status}`) },
      })
      // shortcut: deux synchros simultanées (deux onglets) peuvent créer une page en double ; verrou si ça arrive en vrai.
      await store.save(user, { ...lien, connus: resultat.connus })
      return json({ status: 'ok', items: resultat.items, base: { id: lien.base, nom: lien.base_nom } })
    } catch {
      return json({ status: 'error' }, 502)
    }
  }
}
