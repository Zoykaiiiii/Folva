// Import d'un agenda par lien .ics (Google Agenda, Outlook, Apple, Canvas, emploi du temps de l'école).
// Lecture seule : le serveur télécharge le lien (le navigateur ne peut pas : pas de CORS chez Google),
// déplie les répétitions sur la période demandée et renvoie des rendez-vous au format du widget Agenda.
// Rien n'est stocké ici : le lien et les rendez-vous restent dans la ligne privée « agenda » de l'utilisateur.

type Settings = { supabaseUrl: string; publishableKey: string; origins: string[] }
// deno-lint-ignore no-explicit-any
type Ical = any
export type Rdv = { t: string; d: string; f: string; all: boolean; h1?: string; h2?: string; lieu?: string }

const MAX_OCTETS = 5 * 1024 * 1024
const MAX_RDV = 300
const MAX_JOURS = 120
const jourValide = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`))
const plus = (jour: string, n: number) => new Date(Date.parse(`${jour}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const ecart = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5)

// Le lien vient de l'utilisateur : https seulement, pas d'adresse IP ni de nom local (pas d'accès au réseau interne).
export function lienSur(brut: unknown): URL | null {
  if (typeof brut !== 'string' || brut.length > 2000) return null
  let url: URL
  try { url = new URL(brut.trim().replace(/^(webcals?|http):\/\//i, 'https://')) } catch { return null }
  const hote = url.hostname.toLowerCase()
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return null
  if (!hote.includes('.') || /^[\d.]+$/.test(hote) || hote.startsWith('[') || /(^|\.)(localhost|local|internal|lan|home|arpa)$/.test(hote)) return null
  return url
}

function fuseau(tz: unknown) {
  if (typeof tz !== 'string' || tz.length > 64) return 'UTC'
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return tz } catch { return 'UTC' }
}

// Heure murale d'un fuseau IANA → instant UTC (deux passes pour les changements d'heure).
function murale(y: number, mo: number, d: number, h: number, mi: number, tz: string) {
  const voulu = Date.UTC(y, mo - 1, d, h, mi)
  let t = voulu
  for (let i = 0; i < 2; i++) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(new Date(t)).map(x => [x.type, Number(x.value)]))
    t += voulu - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)
  }
  return t
}

export function lireIcs(ICAL: Ical, texte: string, de: string, a: string, tz: string): { nom: string; rdv: Rdv[]; tronque: boolean } {
  // Une ligne abîmée (ni « ; » ni « : ») ferait refuser tout l'agenda : on l'enlève. La suite d'une ligne commence par une espace.
  const cal = new ICAL.Component(ICAL.parse(texte.split(/\r?\n/).filter(l => /^[ \t]|[:;]/.test(l)).join('\r\n')))
  for (const z of cal.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(z)
  const nom = String(cal.getFirstPropertyValue('x-wr-calname') ?? '').trim().slice(0, 60)
  const enLocal = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  // deno-lint-ignore no-explicit-any
  const local = (t: any): { jour: string; heure: string } => {
    const z = t.timezone || t.zone?.tzid
    let ms: number | null = null
    if (z === 'UTC' || z === 'Z' || (z && z !== 'floating' && ICAL.TimezoneService.has(z))) ms = t.toUnixTime() * 1000
    else if (z && z !== 'floating' && fuseau(z) === z) ms = murale(t.year, t.month, t.day, t.hour, t.minute, z)
    const pad = (n: number) => String(n).padStart(2, '0')
    if (ms === null) return { jour: `${t.year}-${pad(t.month)}-${pad(t.day)}`, heure: `${pad(t.hour)}:${pad(t.minute)}` } // heure « flottante » : telle quelle
    const p = Object.fromEntries(enLocal.formatToParts(new Date(ms)).map(x => [x.type, x.value]))
    return { jour: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` }
  }
  const out: Rdv[] = []
  // deno-lint-ignore no-explicit-any
  const ajouter = (item: any, debut: any, fin: any) => {
    if (String(item.component.getFirstPropertyValue('status') ?? '').toUpperCase() === 'CANCELLED') return
    const t = String(item.summary ?? '').trim().slice(0, 80) || 'Sans titre'
    const lieu = String(item.location ?? '').trim().slice(0, 80) || undefined
    let r: Rdv
    if (debut.isDate) {
      const d = `${debut.year}-${String(debut.month).padStart(2, '0')}-${String(debut.day).padStart(2, '0')}`
      const fJ = fin && fin.isDate ? `${fin.year}-${String(fin.month).padStart(2, '0')}-${String(fin.day).padStart(2, '0')}` : d
      r = { t, d, f: fJ > d ? plus(fJ, -1) : d, all: true }
    } else {
      const s = local(debut), e = fin ? local(fin) : s
      r = { t, d: s.jour, f: e.jour < s.jour ? s.jour : e.jour, all: false, h1: s.heure, h2: e.heure }
      if (r.f !== r.d && r.h2 === '00:00') { r.f = plus(r.f, -1); r.h2 = '23:59' } // finit à minuit : même jour
    }
    if (ecart(r.d, r.f) > 60) r.f = plus(r.d, 60)
    if (lieu) r.lieu = lieu
    if (r.f < de || r.d > a) return
    out.push(r)
  }
  const tous = cal.getAllSubcomponents('vevent')
  const uid = (v: Ical) => String(v.getFirstPropertyValue('uid') ?? '')
  const maitres = new Set(tous.filter((v: Ical) => !v.hasProperty('recurrence-id')).map(uid))
  const deplaces = new Map<string, Ical[]>()
  for (const v of tous) if (v.hasProperty('recurrence-id')) deplaces.set(uid(v), [...(deplaces.get(uid(v)) ?? []), v])
  const limite = ICAL.Time.fromDateString(plus(a, 1))
  let illisibles = 0
  for (const v of tous) try {
    if (v.hasProperty('recurrence-id') && maitres.has(uid(v))) continue // pris en compte par sa série
    const ev = new ICAL.Event(v, { exceptions: (deplaces.get(uid(v)) ?? []).filter(x => x !== v) })
    if (!ev.startDate) continue
    if (!ev.isRecurring()) { ajouter(ev, ev.startDate, ev.endDate); continue }
    const it = ev.iterator()
    // Borné : une série quotidienne depuis 2015 reste sous la limite.
    for (let i = 0, k; i < 5000 && (k = it.next()) && k.compare(limite) < 0; i++) {
      const o = ev.getOccurrenceDetails(k)
      ajouter(o.item, o.startDate, o.endDate)
    }
  } catch { illisibles++ } // un rendez-vous mal écrit n'empêche pas les autres
  if (illisibles && illisibles === tous.length) throw new Error('illisible')
  out.sort((x, y) => x.d.localeCompare(y.d) || (x.h1 ?? '').localeCompare(y.h1 ?? '') || x.t.localeCompare(y.t))
  // Coupé après le tri : ce sont les plus proches qui restent, quel que soit l'ordre du fichier.
  return { nom, rdv: out.slice(0, MAX_RDV), tronque: out.length > MAX_RDV }
}

// Télécharge en suivant au plus 3 redirections, chacune revérifiée ; coupe au-delà de 5 Mo.
async function telecharger(url: URL, request: typeof fetch) {
  for (let i = 0; i < 4; i++) {
    const r = await request(url, { redirect: 'manual', headers: { accept: 'text/calendar, */*' }, signal: AbortSignal.timeout(10000) })
    if (r.status >= 300 && r.status < 400) {
      const suite = lienSur(new URL(r.headers.get('location') ?? '', url).href)
      if (!suite) return null
      url = suite
      continue
    }
    if (!r.ok || !r.body) return null
    const lecteur = r.body.getReader(), morceaux: Uint8Array[] = []
    let taille = 0
    for (;;) {
      const { done, value } = await lecteur.read()
      if (done) break
      taille += value.length
      if (taille > MAX_OCTETS) { await lecteur.cancel(); return null }
      morceaux.push(value)
    }
    const tout = new Uint8Array(taille)
    let pos = 0
    for (const m of morceaux) { tout.set(m, pos); pos += m.length }
    return new TextDecoder().decode(tout)
  }
  return null
}

export function agendaImport(settings: Settings, ICAL: Ical, request: typeof fetch = fetch) {
  return async (req: Request) => {
    const origin = req.headers.get('origin') ?? ''
    const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' }
    if (!settings.origins.includes(origin)) return new Response(null, { status: 403, headers })
    const cors = { ...headers, 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type' }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    const json = (data: object, status = 200) => Response.json(data, { status, headers: cors })
    if (req.method !== 'POST') return json({ status: 'error' }, 405)
    const authorization = req.headers.get('authorization')
    if (!authorization?.startsWith('Bearer ')) return json({ status: 'error' }, 401)
    const body = await req.json().catch(() => null)
    const url = lienSur(body?.url)
    if (!url) return json({ status: 'lien' }, 400)
    const de = body?.de, a = body?.a
    if (!jourValide(de) || !jourValide(a) || a < de || ecart(de, a) > MAX_JOURS) return json({ status: 'error' }, 400)
    const auth = await request(`${settings.supabaseUrl}/auth/v1/user`, { headers: { authorization, apikey: settings.publishableKey }, signal: AbortSignal.timeout(8000) })
      .catch(() => null)
    if (!auth) return json({ status: 'error' }, 503)
    if (auth.status === 401 || auth.status === 403) return json({ status: 'error' }, 401)
    if (!auth.ok) return json({ status: 'error' }, 503)
    let texte: string | null
    try { texte = await telecharger(url, request) } catch { texte = null }
    if (!texte) return json({ status: 'injoignable' }, 502)
    if (!/BEGIN:VCALENDAR/i.test(texte.slice(0, 2000))) return json({ status: 'format' }, 422)
    try {
      return json({ status: 'ok', ...lireIcs(ICAL, texte, de, a, fuseau(body?.tz)) })
    } catch {
      return json({ status: 'format' }, 422)
    }
  }
}
