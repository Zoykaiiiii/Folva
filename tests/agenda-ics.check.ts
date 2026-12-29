// node --test tests/agenda-ics.check.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
import ICAL from '../prototype/node_modules/ical.js/dist/ical.js'
import { agendaImport, lienSur, lireIcs } from '../supabase/functions/agenda/handler.ts'

const ICS = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Google Inc//Google Calendar 70.9054//EN
X-WR-CALNAME:Cours L2
BEGIN:VTIMEZONE
TZID:Europe/Paris
BEGIN:STANDARD
DTSTART:19701025T030000
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
BEGIN:DAYLIGHT
DTSTART:19700329T020000
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
END:VTIMEZONE
BEGIN:VEVENT
UID:maths@test
DTSTART;TZID=Europe/Paris:20261207T090000
DTEND;TZID=Europe/Paris:20261207T103000
RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=6
EXDATE;TZID=Europe/Paris:20261209T090000
SUMMARY:Maths
LOCATION:Amphi B
END:VEVENT
BEGIN:VEVENT
UID:maths@test
RECURRENCE-ID;TZID=Europe/Paris:20261214T090000
DTSTART;TZID=Europe/Paris:20261214T140000
DTEND;TZID=Europe/Paris:20261214T153000
SUMMARY:Maths (déplacé)
END:VEVENT
BEGIN:VEVENT
UID:utc@test
DTSTART:20261215T170000Z
DTEND:20261215T180000Z
SUMMARY:Appel
END:VEVENT
BEGIN:VEVENT
UID:conge@test
DTSTART;VALUE=DATE:20261221
DTEND;VALUE=DATE:20261224
SUMMARY:Vacances
END:VEVENT
BEGIN:VEVENT
UID:annule@test
DTSTART:20261216T100000Z
DTEND:20261216T110000Z
STATUS:CANCELLED
SUMMARY:Annulé
END:VEVENT
BEGIN:VEVENT
UID:nyc@test
DTSTART;TZID=America/New_York:20261216T090000
DTEND;TZID=America/New_York:20261216T100000
SUMMARY:Sans VTIMEZONE
END:VEVENT
END:VCALENDAR`

test('Un agenda .ics devient des rendez-vous du widget, dans le fuseau de l’utilisateur', () => {
  const { nom, rdv, tronque } = lireIcs(ICAL, ICS, '2026-12-07', '2026-12-31', 'Europe/Paris')
  assert.equal(nom, 'Cours L2')
  assert.equal(tronque, false)
  const maths = rdv.filter(r => r.t.startsWith('Maths'))
  // 6 séances, moins le 9 (EXDATE) ; le 14 déplacé à 14 h.
  assert.deepEqual(maths.map(r => `${r.d} ${r.h1}-${r.h2}`),
    ['2026-12-07 09:00-10:30', '2026-12-14 14:00-15:30', '2026-12-16 09:00-10:30', '2026-12-21 09:00-10:30', '2026-12-23 09:00-10:30'])
  assert.equal(maths[0].lieu, 'Amphi B')
  assert.deepEqual(rdv.find(r => r.t === 'Appel'), { t: 'Appel', d: '2026-12-15', f: '2026-12-15', all: false, h1: '18:00', h2: '19:00' })
  assert.deepEqual(rdv.find(r => r.t === 'Vacances'), { t: 'Vacances', d: '2026-12-21', f: '2026-12-23', all: true })
  assert.equal(rdv.some(r => r.t === 'Annulé'), false)
  // Fuseau IANA sans VTIMEZONE : 9 h à New York = 15 h à Paris.
  assert.equal(rdv.find(r => r.t === 'Sans VTIMEZONE')?.h1, '15:00')
  // Hors période : rien.
  assert.equal(lireIcs(ICAL, ICS, '2027-02-01', '2027-02-28', 'Europe/Paris').rdv.length, 0)
  // Même agenda vu depuis New York.
  assert.equal(lireIcs(ICAL, ICS, '2026-12-15', '2026-12-15', 'America/New_York').rdv.find(r => r.t === 'Appel')?.h1, '12:00')
})

test('Seuls les liens https publics sont acceptés', () => {
  assert.equal(lienSur('webcal://calendar.google.com/calendar/ical/x/basic.ics')?.href, 'https://calendar.google.com/calendar/ical/x/basic.ics')
  for (const mauvais of ['http://127.0.0.1/a.ics', 'https://127.0.0.1/a.ics', 'https://localhost/a.ics', 'https://[::1]/a.ics',
    'https://intranet/a.ics', 'https://user:pw@example.com/a.ics', 'https://example.com:8443/a.ics', 'file:///etc/passwd', 'https://x.internal/a', 42])
    assert.equal(lienSur(mauvais), null, String(mauvais))
})

test('La fonction exige une session, refuse les autres sites et revérifie chaque redirection', async () => {
  const origin = 'https://folva.example'
  const appels: string[] = []
  const faux = (async (url: string | URL) => {
    const u = String(url)
    appels.push(u)
    if (u.endsWith('/auth/v1/user')) return Response.json({ id: 'u1' })
    if (u === 'https://cal.example/redirige.ics') return new Response(null, { status: 302, headers: { location: 'https://127.0.0.1/secret' } })
    if (u === 'https://cal.example/ok.ics') return new Response(ICS)
    return new Response('nope', { status: 404 })
  }) as typeof fetch
  const h = agendaImport({ supabaseUrl: 'https://sb.example', publishableKey: 'pk', origins: [origin] }, ICAL, faux)
  const req = (body: object, o = origin, auth = 'Bearer x') => new Request('https://fn.example/agenda', {
    method: 'POST', headers: { origin: o, authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const corps = { url: 'https://cal.example/ok.ics', de: '2026-12-07', a: '2026-12-31', tz: 'Europe/Paris' }
  assert.equal((await h(req(corps, 'https://pirate.example'))).status, 403)
  assert.equal((await h(req(corps, origin, ''))).status, 401)
  assert.equal((await h(req({ ...corps, a: '2027-12-31' }))).status, 400)
  const ok = await h(req(corps))
  assert.equal(ok.status, 200)
  const data = await ok.json()
  assert.equal(data.status, 'ok')
  assert.equal(data.rdv.length, 8)
  const r = await h(req({ ...corps, url: 'https://cal.example/redirige.ics' }))
  assert.equal(r.status, 502)
  assert.equal(appels.includes('https://127.0.0.1/secret'), false)
  assert.equal((await (await h(req({ ...corps, url: 'https://cal.example/autre.ics' }))).json()).status, 'injoignable')
})

test('un agenda abîmé ou en désordre reste lisible', () => {
  const ev = (uid: string, jour: string, plus = '') => `BEGIN:VEVENT\r\nUID:${uid}\r\n${plus}DTSTART:${jour}T080000Z\r\nDTEND:${jour}T090000Z\r\nSUMMARY:${uid}\r\nEND:VEVENT`
  const cal = (l: string[]) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${l.join('\r\n')}\r\nEND:VCALENDAR`
  const lire = (l: string[]) => lireIcs(ICAL, cal(l), '2027-01-01', '2027-02-28', 'Europe/Paris')
  assert.deepEqual(lire([ev('a', '20270104', 'LIGNE ABIMEE\r\n'), ev('b', 'nimporte'), ev('c', '20270105')]).rdv.map(r => r.t), ['a', 'c'])
  assert.throws(() => lire([ev('b', 'nimporte')]))
  // Plus de 300 rendez-vous, le plus proche écrit en dernier : il reste.
  const beaucoup = lire([...Array.from({ length: 320 }, (_, i) => ev(`loin${i}`, '20270210')), ev('proche', '20270102')])
  assert.equal(beaucoup.rdv.length, 300)
  assert.equal(beaucoup.rdv[0].t, 'proche')
  assert.equal(beaucoup.tronque, true)
  assert.equal(lienSur('http://ade.univ.fr/cal.ics')?.href, 'https://ade.univ.fr/cal.ics')
})
