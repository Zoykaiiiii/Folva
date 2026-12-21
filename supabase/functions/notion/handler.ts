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

// Notes ↔ une page Notion. Une ligne de la note = un bloc de texte simple de la page.
// Folva ne touche qu'aux blocs de texte sans enfants : images, sous-pages, tableaux, listes imbriquées restent intacts.
export const MAX_NOTE = 15000
const TEXTES = new Set(['paragraph', 'heading_1', 'heading_2', 'heading_3', 'bulleted_list_item', 'numbered_list_item', 'to_do', 'quote', 'callout'])
export type Bloc = { id: string; type: string; text: string | null } // text null : bloc que Folva ne touche pas
export const hache = (s: string) => empreinte({ text: s, done: false })

// deno-lint-ignore no-explicit-any
export function lireBloc(b: any): Bloc {
  const ok = TEXTES.has(b?.type) && !b.has_children
  // deno-lint-ignore no-explicit-any
  return { id: b.id, type: b.type, text: ok ? (b[b.type]?.rich_text ?? []).map((x: any) => x.plain_text ?? '').join('') : null }
}
export const texteDe = (blocs: Bloc[]) => blocs.filter(b => b.text !== null).map(b => b.text).join('\n')
// Notion limite un morceau de texte à 2000 caractères.
const riche = (t: string) => (t.match(/[\s\S]{1,2000}/g) ?? []).map(content => ({ type: 'text', text: { content } }))
// deno-lint-ignore no-explicit-any
export const titreDe = (p: any) => ((Object.values(p?.properties ?? {}) as any[]).find(x => x?.type === 'title')?.title ?? []).map((x: any) => x.plain_text ?? '').join('').trim().slice(0, 80) || 'Sans titre'
export const blocNeuf = (t: string, type = 'paragraph') => ({ object: 'block', type, [type]: { rich_text: riche(t) } })

// Notes affiche la page entière, comme dans Notion. Texte riche : x texte, b gras, i italique, s barré, u souligné, c code, h lien.
export type Seg = { x: string; b?: 1; i?: 1; s?: 1; u?: 1; c?: 1; h?: string }
export type Rendu = { id: string; t: string; r?: Seg[]; m?: 1; c?: boolean; e?: string; u?: string; l?: string; n?: string; rows?: Seg[][][]; k?: Rendu[] }
// Blocs dont le texte se modifie depuis Folva (le reste s'affiche seulement).
export const MODIFIABLES = new Set([...TEXTES, 'toggle'])
const AVEC_ENFANTS = new Set([...MODIFIABLES, 'column_list', 'column', 'synced_block', 'table'])
const lienSur = (h: unknown) => typeof h === 'string' && /^https?:\/\//.test(h) ? h.slice(0, 2000) : typeof h === 'string' && /^\/[0-9a-f]{32}/.test(h) ? `https://www.notion.so${h.slice(0, 200)}` : undefined
// deno-lint-ignore no-explicit-any
export function lireRiche(rt: any[]): { r: Seg[]; m: boolean } {
  let m = true
  const r = (rt ?? []).map(x => {
    if (x.type !== 'text') m = false // mention, équation : affichées, pas modifiables (elles seraient perdues)
    const a = x.annotations ?? {}, seg: Seg = { x: String(x.plain_text ?? '') }
    if (a.bold) seg.b = 1; if (a.italic) seg.i = 1; if (a.strikethrough) seg.s = 1; if (a.underline) seg.u = 1; if (a.code) seg.c = 1
    const h = lienSur(x.href); if (h) seg.h = h
    return seg
  })
  return { r, m }
}
export function segmentsValides(r: unknown): Seg[] | null {
  if (!Array.isArray(r) || r.length > 200) return null
  let total = 0
  const out: Seg[] = []
  for (const s of r) {
    if (!s || typeof s.x !== 'string') return null
    total += s.x.length
    const seg: Seg = { x: s.x }
    for (const k of ['b', 'i', 's', 'u', 'c'] as const) if (s[k]) seg[k] = 1
    if (s.h !== undefined) { const h = lienSur(s.h); if (!h) return null; seg.h = h }
    out.push(seg)
  }
  return total > MAX_NOTE ? null : out
}
export const versRiche = (r: Seg[]) => r.flatMap(s => (s.x.match(/[\s\S]{1,2000}/g) ?? []).map(content => ({
  type: 'text', text: { content, ...(s.h ? { link: { url: s.h } } : {}) },
  annotations: { bold: !!s.b, italic: !!s.i, strikethrough: !!s.s, underline: !!s.u, code: !!s.c },
})))
// deno-lint-ignore no-explicit-any
const fichier = (f: any) => f?.type === 'external' ? f.external?.url : f?.type === 'file' ? f.file?.url : undefined
// deno-lint-ignore no-explicit-any
export function rendreBloc(b: any): Rendu {
  const t = b?.type, v = b?.[t] ?? {}, out: Rendu = { id: b.id, t }
  if (MODIFIABLES.has(t)) { const { r, m } = lireRiche(v.rich_text); out.r = r; if (m) out.m = 1 }
  if (t === 'to_do') out.c = v.checked === true
  if (t === 'callout' && v.icon?.type === 'emoji') out.e = v.icon.emoji
  if (t?.startsWith('heading_') && v.is_toggleable) out.l = 'toggle'
  if (['image', 'video', 'file', 'pdf'].includes(t)) { out.u = fichier(v); out.r = lireRiche(v.caption).r }
  if (['bookmark', 'embed', 'link_preview'].includes(t)) out.u = lienSur(v.url)
  if (t === 'code') { out.l = String(v.language ?? ''); out.r = lireRiche(v.rich_text).r }
  if (t === 'child_page' || t === 'child_database') out.n = String(v.title ?? '').slice(0, 120) || 'Sans titre'
  if (t === 'equation') out.r = [{ x: String(v.expression ?? '') }]
  // deno-lint-ignore no-explicit-any
  if (t === 'table_row') out.rows = [(v.cells ?? []).map((c: any[]) => lireRiche(c).r)]
  return out
}
// deno-lint-ignore no-explicit-any
export const iconeDe = (i: any) => i?.type === 'emoji' ? { e: i.emoji } : fichier(i) ? { u: fichier(i) } : null

type Ligne = { text: string; type: string }
export type Etape =
  | { op: 'garder'; id: string }
  | { op: 'modifier'; id: string; type: string; text: string }
  | { op: 'supprimer'; id: string }
  | { op: 'inserer'; apres: string | null; lignes: Ligne[] }

// Étapes pour passer des blocs de la page aux lignes de la note, dans l'ordre de la page (diff par plus longue sous-suite commune).
// Un « inserer » avec apres = null se place après le dernier bloc écrit avant lui (connu seulement à l'exécution).
export function planNote(blocs: Bloc[], lignes: string[]): Etape[] {
  const vieux = blocs.filter(b => b.text !== null)
  const n = vieux.length, m = lignes.length
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = vieux[i].text === lignes[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const plan: Etape[] = []
  let i = 0, j = 0
  // Entre deux lignes communes : on réécrit les blocs en place, puis on supprime ou on ajoute le surplus.
  const trou = (fi: number, fj: number) => {
    const k = Math.min(fi - i, fj - j)
    for (let x = 0; x < k; x++) plan.push({ op: 'modifier', id: vieux[i + x].id, type: vieux[i + x].type, text: lignes[j + x] })
    for (let x = i + k; x < fi; x++) plan.push({ op: 'supprimer', id: vieux[x].id })
    if (j + k < fj) plan.push({ op: 'inserer', apres: null, lignes: lignes.slice(j + k, fj).map(text => ({ text, type: 'paragraph' })) })
    i = fi; j = fj
  }
  while (i < n && j < m) {
    let fi = i, fj = j
    while (fi < n && fj < m && vieux[fi].text !== lignes[fj]) { if (L[fi + 1][fj] >= L[fi][fj + 1]) fi++; else fj++ }
    if (fi >= n || fj >= m) break
    trou(fi, fj)
    plan.push({ op: 'garder', id: vieux[i].id }); i++; j++
  }
  trou(n, m)
  // Insertion avant tout bloc gardé : on la place après le bloc qui précède dans la page.
  const premier = plan.findIndex(e => e.op !== 'supprimer')
  const e = plan[premier]
  if (e?.op === 'inserer') {
    const suite = plan.slice(premier + 1).find(x => x.op === 'garder' || x.op === 'modifier') as { id: string } | undefined
    const partis = new Set(plan.flatMap(x => x.op === 'supprimer' ? [x.id] : []))
    const k = suite ? blocs.findIndex(b => b.id === suite.id) : blocs.length
    const avant = blocs.slice(0, k).filter(b => !partis.has(b.id)).at(-1)
    if (avant) e.apres = avant.id
    else if (suite) {
      // Le premier bloc de la page est gardé : Notion (API 2022-06-28) ne sait pas insérer en tête.
      // shortcut: ce bloc prend la première ligne et sa ligne redescend dans un bloc neuf de même type ; passer à l'API « position » si gênant.
      const g = plan[plan.indexOf(suite as Etape)] as Extract<Etape, { op: 'garder' | 'modifier' }>
      const texteG = g.op === 'modifier' ? g.text : vieux.find(b => b.id === g.id)!.text!
      const typeG = blocs[0].type
      plan.splice(plan.indexOf(g), 1)
      plan.splice(premier, 1,
        { op: 'modifier', id: g.id, type: typeG, text: e.lignes[0].text },
        { op: 'inserer', apres: null, lignes: [...e.lignes.slice(1), { text: texteG, type: typeG }] })
    }
  }
  return plan
}

// Exécute le plan. Renvoie false si la limite d'écritures est atteinte (la suite à la prochaine synchro).
export async function ecrireNote(page: string, plan: Etape[], n: {
  modifier(id: string, type: string, text: string): Promise<void>
  supprimer(id: string): Promise<void>
  inserer(page: string, apres: string | null, lignes: Ligne[]): Promise<string[]>
}, max = 60) {
  let dernier: string | null = null, ecritures = 0
  for (const e of plan) {
    if (e.op === 'garder') { dernier = e.id; continue }
    if (ecritures >= max) return false
    if (e.op === 'modifier') { await n.modifier(e.id, e.type, e.text); dernier = e.id; ecritures++ }
    else if (e.op === 'supprimer') { await n.supprimer(e.id); ecritures++ }
    else for (let x = 0; x < e.lignes.length; x += 100) {
      const ids = await n.inserer(page, x ? dernier : e.apres ?? dernier, e.lignes.slice(x, x + 100))
      dernier = ids.at(-1) ?? dernier; ecritures++
    }
  }
  return true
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
    if (!['etat', 'start', 'finish', 'bases', 'choisir', 'sync', 'pages', 'note', 'lire', 'bloc', 'ajouter', 'supprimer', 'disconnect'].includes(action)) return json({ status: 'error' }, 400)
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
        // Relier de nouveau (pour partager une page de plus) garde la base des Tâches du même espace.
        const avant = await store.find(user)
        const garde = avant?.workspace === workspace ? { base: avant.base, base_nom: avant.base_nom, connus: avant.connus } : { base: null, base_nom: null, connus: [] }
        await store.save(user, { workspace, credential: await seal(data.access_token, `token:${user}`), ...garde })
        return json({ status: 'ready', workspace, base: garde.base && { id: garde.base, nom: garde.base_nom } })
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

      if (action === 'pages') {
        const r = await appel('/search', { method: 'POST', body: JSON.stringify({ filter: { property: 'object', value: 'page' }, sort: { direction: 'descending', timestamp: 'last_edited_time' }, page_size: 50 }) })
        const fin = await perdu(r); if (fin) return fin
        if (!r.ok) return json({ status: 'error' }, 502)
        const data = await r.json()
        // Les lignes d'une base (tâches…) ne sont pas des notes.
        // deno-lint-ignore no-explicit-any
        const pages = (data.results ?? []).filter((p: any) => p.parent?.type !== 'database_id').map((p: any) => ({ id: p.id, nom: titreDe(p) }))
        return json({ status: 'ok', workspace: lien.workspace, pages })
      }
      const idOk = (x: unknown) => typeof x === 'string' && /^[0-9a-f-]{32,36}$/i.test(x)
      if (action === 'lire') {
        if (!idOk(body.page)) return json({ status: 'error' }, 400)
        const rp = await appel(`/pages/${body.page}`)
        const fin = await perdu(rp); if (fin) return fin
        if (rp.status === 404) return json({ status: 'page' })
        if (!rp.ok) return json({ status: 'error' }, 502)
        const meta = await rp.json()
        if (meta.archived || meta.in_trash) return json({ status: 'page' })
        // Les blocs, puis les enfants (blocs repliables, listes imbriquées, colonnes, tableaux) par lots de 3 : la limite de Notion.
        let appels = 0, total = 0
        const enfants = async (id: string): Promise<Rendu[] | null> => {
          const out: Rendu[] = []
          let curseur: string | undefined
          do {
            if (++appels > 60 || total > 800) return null
            const r = await appel(`/blocks/${id}/children?page_size=100${curseur ? `&start_cursor=${curseur}` : ''}`)
            if (!r.ok) throw new Error(`Notion ${r.status}`)
            const data = await r.json()
            // deno-lint-ignore no-explicit-any
            for (const b of data.results ?? []) { const x = rendreBloc(b); if (b.has_children && AVEC_ENFANTS.has(b.type)) (x as any)._ = 1; out.push(x) }
            total += (data.results ?? []).length
            curseur = data.has_more ? data.next_cursor : undefined
          } while (curseur)
          return out
        }
        const blocs = await enfants(meta.id)
        if (!blocs) return json({ status: 'longue' })
        let niveau = blocs
        for (let p = 0; p < 3 && niveau.length; p++) {
          // deno-lint-ignore no-explicit-any
          const a = niveau.filter(x => (x as any)._), suivant: Rendu[] = []
          for (let i = 0; i < a.length; i += 3) {
            await Promise.all(a.slice(i, i + 3).map(async x => {
              // deno-lint-ignore no-explicit-any
              delete (x as any)._
              const k = await enfants(x.id)
              if (!k) return
              if (x.t === 'table') { x.rows = k.map(row => row.rows?.[0] ?? []); return }
              x.k = k; suivant.push(...k)
            }))
          }
          niveau = suivant
        }
        // deno-lint-ignore no-explicit-any
        const nettoie = (l: Rendu[]) => l.forEach(x => { delete (x as any)._; if (x.k) nettoie(x.k) })
        nettoie(blocs)
        return json({ status: 'ok', page: { id: meta.id, nom: titreDe(meta), url: meta.url, icone: iconeDe(meta.icon), couverture: fichier(meta.cover) ?? null, blocs } })
      }
      if (action === 'bloc') {
        const r = segmentsValides(body.r)
        if (!idOk(body.id) || !MODIFIABLES.has(body.type) || !r || (body.coche !== undefined && typeof body.coche !== 'boolean')) return json({ status: 'error' }, 400)
        const rb = await appel(`/blocks/${body.id}`, { method: 'PATCH', body: JSON.stringify({ [body.type]: { rich_text: versRiche(r), ...(body.type === 'to_do' && body.coche !== undefined ? { checked: body.coche } : {}) } }) })
        const fin = await perdu(rb); if (fin) return fin
        if (rb.status === 404) return json({ status: 'page' })
        return rb.ok ? json({ status: 'ok' }) : json({ status: 'error' }, 502)
      }
      if (action === 'ajouter') {
        const r = segmentsValides(body.r ?? [])
        const type = body.type ?? 'paragraph'
        if (!idOk(body.parent) || (body.apres !== null && !idOk(body.apres)) || !r || !MODIFIABLES.has(type)) return json({ status: 'error' }, 400)
        const rb = await appel(`/blocks/${body.parent}/children`, { method: 'PATCH', body: JSON.stringify({ children: [{ object: 'block', type, [type]: { rich_text: versRiche(r) } }], ...(body.apres ? { after: body.apres } : {}) }) })
        const fin = await perdu(rb); if (fin) return fin
        if (rb.status === 404) return json({ status: 'page' })
        if (!rb.ok) return json({ status: 'error' }, 502)
        // Avec « after », Notion renvoie aussi les blocs qui suivent : le nouveau est celui qui suit « apres ».
        const res = (await rb.json()).results ?? []
        const k = body.apres ? res.findIndex((b: { id: string }) => b.id === body.apres) + 1 : res.length - 1
        return json({ status: 'ok', id: res[k]?.id ?? res.at(-1)?.id })
      }
      if (action === 'supprimer') {
        if (!idOk(body.id)) return json({ status: 'error' }, 400)
        const rb = await appel(`/blocks/${body.id}`, { method: 'DELETE' })
        const fin = await perdu(rb); if (fin) return fin
        return rb.ok || rb.status === 404 ? json({ status: 'ok' }) : json({ status: 'error' }, 502)
      }
      if (action === 'note') {
        const { page, text, h } = body
        if (typeof page !== 'string' || !/^[0-9a-f-]{32,36}$/i.test(page) || typeof text !== 'string' || text.length > MAX_NOTE || (h !== null && (typeof h !== 'string' || h.length > 20))) return json({ status: 'error' }, 400)
        const rp = await appel(`/pages/${page}`)
        const fin = await perdu(rp); if (fin) return fin
        if (rp.status === 404) return json({ status: 'page' })
        if (!rp.ok) return json({ status: 'error' }, 502)
        const meta = await rp.json()
        if (meta.archived || meta.in_trash) return json({ status: 'page' })
        const nom = titreDe(meta)
        const blocs: Bloc[] = []
        let curseur: string | undefined
        for (let i = 0; ; i++) {
          if (i === 5) return json({ status: 'longue' })
          const r = await appel(`/blocks/${page}/children?page_size=100${curseur ? `&start_cursor=${curseur}` : ''}`)
          if (!r.ok) return json({ status: 'error' }, 502)
          const data = await r.json()
          blocs.push(...(data.results ?? []).map(lireBloc))
          if (!data.has_more) break
          curseur = data.next_cursor
        }
        const laBas = texteDe(blocs)
        if (laBas.length > MAX_NOTE) return json({ status: 'longue' })
        // Première liaison : rien ne se perd, la page passe d'abord et la note de Folva suit.
        let cible = text
        if (h === null) cible = !text.trim() || laBas === text ? laBas : !laBas.trim() ? text : `${laBas}\n\n${text}`
        else if (hache(text) === h) cible = laBas // rien changé ici : Notion fait foi
        if (cible.length > MAX_NOTE) return json({ status: 'longue' })
        if (cible === laBas) return json({ status: 'ok', nom, text: cible, h: hache(cible) })
        const ok = await ecrireNote(page, planNote(blocs, cible.split('\n')), {
          async modifier(id, type, t) { const r = await appel(`/blocks/${id}`, { method: 'PATCH', body: JSON.stringify({ [type]: { rich_text: riche(t) } }) }); if (!r.ok) throw new Error(`Notion ${r.status}`) },
          async supprimer(id) { const r = await appel(`/blocks/${id}`, { method: 'DELETE' }); if (!r.ok && r.status !== 404) throw new Error(`Notion ${r.status}`) },
          async inserer(parent, apres, lignes) {
            const r = await appel(`/blocks/${parent}/children`, { method: 'PATCH', body: JSON.stringify({ children: lignes.map(l => blocNeuf(l.text, l.type)), ...(apres ? { after: apres } : {}) }) })
            if (!r.ok) throw new Error(`Notion ${r.status}`)
            return ((await r.json()).results ?? []).map((b: { id: string }) => b.id)
          },
        })
        // Pas fini (page très modifiée) : l'empreinte reste l'ancienne, la prochaine synchro reprend l'écart.
        return json({ status: 'ok', nom, text: cible, h: ok ? hache(cible) : h, ...(ok ? {} : { reste: true }) })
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
