// node --test tests/notion.check.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { empreinte, fusionner, lirePage, lireSchema, notionSession, proprietes, type Lien, type Tache } from '../supabase/functions/notion/handler.ts'

const schemaStatut = lireSchema({ properties: {
  Nom: { type: 'title' },
  État: { type: 'status', status: {
    options: [{ id: 'a', name: 'Pas commencé' }, { id: 'b', name: 'En cours' }, { id: 'c', name: 'Terminé' }],
    groups: [{ name: 'To-do', option_ids: ['a'] }, { name: 'In progress', option_ids: ['b'] }, { name: 'Complete', option_ids: ['c'] }],
  } },
  Échéance: { type: 'date' },
} })!

test('Le schéma accepte une case à cocher ou un statut Notion, et une date', () => {
  assert.equal(lireSchema({ properties: { X: { type: 'rich_text' } } }), null, 'sans titre : refusée')
  assert.deepEqual(lireSchema({ properties: { Tâche: { type: 'title' }, Fait: { type: 'checkbox' } } }), { titre: 'Tâche', fait: { cle: 'Fait', type: 'checkbox' } })
  assert.deepEqual(proprietes({ text: 'Lire', done: true, due: '2026-12-20' }, schemaStatut), {
    Nom: { title: [{ text: { content: 'Lire' } }] }, État: { status: { name: 'Terminé' } }, Échéance: { date: { start: '2026-12-20' } } })
  assert.deepEqual(proprietes({ text: 'Lire', done: false }, schemaStatut).État, { status: { name: 'Pas commencé' } })
  const p = lirePage({ id: 'p1', last_edited_time: 't1', properties: {
    Nom: { title: [{ plain_text: 'Réviser ' }, { plain_text: 'maths' }] }, État: { status: { name: 'Terminé' } }, Échéance: { date: { start: '2026-12-20T10:00:00.000+01:00' } } } }, schemaStatut)
  assert.deepEqual(p, { id: 'p1', v: 't1', text: 'Réviser maths', done: true, due: '2026-12-20' })
})

function fausseBase(pages: { id: string; v: string; text: string; done: boolean; due?: string }[]) {
  const journal: string[] = []
  let n = 0
  return {
    journal, pages,
    api: {
      pages: async () => pages.map(p => ({ ...p })),
      creer: async (t: Tache) => { journal.push(`créer ${t.text}`); return { id: `neuve${++n}`, v: 'v1', text: t.text, done: t.done, due: t.due } },
      modifier: async (id: string, t: Tache) => { journal.push(`modifier ${id} ${t.text} ${t.done}`); return { id, v: 'v9', text: t.text, done: t.done, due: t.due } },
      archiver: async (id: string) => { journal.push(`archiver ${id}`) },
    },
  }
}
const liee = (id: string, text: string, done: boolean, p: string, v: string, extra: Partial<Tache> = {}): Tache => {
  const t: Tache = { id, text, done, ...extra }
  return { ...t, notion: { p, v, h: empreinte(t) } }
}

test('La synchro va dans les deux sens et reconnaît créations, modifications et suppressions', async () => {
  const b = fausseBase([
    { id: 'p1', v: 'v1', text: 'Inchangée', done: false },
    { id: 'p2', v: 'v2-notion', text: 'Cochée dans Notion', done: true, due: '2026-12-18' },
    { id: 'p3', v: 'v3', text: 'Avant', done: false },
    { id: 'p4', v: 'v4', text: 'Supprimée dans Folva', done: false },
    { id: 'p6', v: 'v6', text: 'Nouvelle dans Notion', done: false },
  ])
  const items: Tache[] = [
    liee('t1', 'Inchangée', false, 'p1', 'v1'),
    liee('t2', 'Cochée dans Notion', false, 'p2', 'v2'),
    { ...liee('t3', 'Avant', false, 'p3', 'v3'), text: 'Modifiée dans Folva' },
    liee('t5', 'Supprimée dans Notion', false, 'p5', 'v5'),
    { id: 't7', text: 'Nouvelle dans Folva', done: false, source: 'https://mail.google.com/x' },
  ]
  const r = await fusionner(items, ['p1', 'p2', 'p3', 'p4', 'p5'], b.api)
  assert.deepEqual(b.journal.sort(), ['archiver p4', 'créer Nouvelle dans Folva', 'modifier p3 Modifiée dans Folva false'])
  const par = Object.fromEntries(r.items.map(t => [t.text, t]))
  assert.equal(r.items.length, 5)
  assert.equal(par['Inchangée'], items[0], 'rien ne change : même objet')
  assert.equal(par['Cochée dans Notion'].done, true)
  assert.equal(par['Cochée dans Notion'].due, '2026-12-18')
  assert.equal(par['Cochée dans Notion'].id, 't2', 'même tâche, pas de copie')
  assert.equal(par['Modifiée dans Folva'].notion?.v, 'v9')
  assert.equal(par['Nouvelle dans Folva'].notion?.p, 'neuve1')
  assert.equal(par['Nouvelle dans Folva'].source, 'https://mail.google.com/x', 'les autres champs restent')
  assert.equal(par['Nouvelle dans Notion'].notion?.p, 'p6')
  assert.equal(par['Supprimée dans Notion'], undefined)
  assert.deepEqual(r.connus.sort(), ['neuve1', 'p1', 'p2', 'p3', 'p6'])
  // Chaque tâche liée a l'empreinte de son état : une seconde synchro ne fait rien.
  const b2 = fausseBase(r.items.map(t => ({ id: t.notion!.p, v: t.notion!.v, text: t.text, done: t.done, due: t.due })))
  const r2 = await fusionner(r.items, r.connus, b2.api)
  assert.deepEqual(b2.journal, [])
  assert.deepEqual(r2.items, r.items)
})

test('Une tâche modifiée dans Folva mais supprimée dans Notion repart vers Notion', async () => {
  const b = fausseBase([])
  const r = await fusionner([{ ...liee('t', 'A', false, 'p', 'v'), done: true }], ['p'], b.api)
  assert.deepEqual(b.journal, ['créer A'])
  assert.equal(r.items[0].done, true)
})

test('La fonction : session, origine, connexion OAuth, jeton jamais renvoyé', async () => {
  const origin = 'https://folva.example'
  const liens = new Map<string, Lien>()
  const appels: { url: string; init?: RequestInit }[] = []
  const faux = (async (url: string | URL, init?: RequestInit) => {
    const u = String(url)
    appels.push({ url: u, init })
    if (u.endsWith('/auth/v1/user')) return Response.json({ id: 'u1' })
    if (u === 'https://api.notion.com/v1/oauth/token') return Response.json({ access_token: 'secret-notion', workspace_name: 'Mon espace' })
    if (u === 'https://api.notion.com/v1/search') return Response.json({ results: [
      { id: 'b1', title: [{ plain_text: 'Tâches' }], properties: { Nom: { type: 'title' }, Fait: { type: 'checkbox' } } },
      { id: 'b2', title: [{ plain_text: 'Sans titre ?' }], properties: { X: { type: 'number' } } }] })
    return new Response('{}', { status: 404 })
  }) as typeof fetch
  const h = notionSession({ supabaseUrl: 'https://sb.example', publishableKey: 'pk', clientId: 'cid', clientSecret: 'cs', redirectUri: `${origin}/notion-retour.html`,
    encryptionKey: btoa(String.fromCharCode(...new Uint8Array(32).fill(3))) }, {
    find: async u => liens.get(u), save: async (u, l) => { liens.set(u, l) }, remove: async u => { liens.delete(u) },
  }, faux)
  const req = (body: object, o = origin) => h(new Request('https://fn.example/notion', { method: 'POST', body: JSON.stringify(body),
    headers: { origin: o, authorization: 'Bearer x', 'x-requested-with': 'XmlHttpRequest', 'content-type': 'application/json' } }))
  assert.equal((await req({ action: 'etat' }, 'https://pirate.example')).status, 403)
  assert.deepEqual(await (await req({ action: 'etat' })).json(), { status: 'missing' })
  const start = await (await req({ action: 'start' })).json()
  const url = new URL(start.url)
  assert.equal(url.origin + url.pathname, 'https://api.notion.com/v1/oauth/authorize')
  assert.equal(url.searchParams.get('redirect_uri'), `${origin}/notion-retour.html`)
  assert.equal((await req({ action: 'finish', code: 'c', state: 'faux.etat' })).status, 400, 'état falsifié refusé')
  const fini = await (await req({ action: 'finish', code: 'c', state: url.searchParams.get('state') })).json()
  assert.deepEqual(fini, { status: 'ready', workspace: 'Mon espace', base: null })
  assert.equal(JSON.stringify(liens.get('u1')).includes('secret-notion'), false, 'jeton chiffré')
  const bases = await (await req({ action: 'bases' })).json()
  assert.deepEqual(bases.bases, [{ id: 'b1', nom: 'Tâches', ok: true }, { id: 'b2', nom: 'Sans titre ?', ok: false }])
  const search = appels.find(a => a.url.endsWith('/search'))!
  assert.equal((search.init!.headers as Record<string, string>).Authorization, 'Bearer secret-notion')
  assert.deepEqual(await (await req({ action: 'sync', items: [] })).json(), { status: 'base' })
  assert.deepEqual(await (await req({ action: 'disconnect' })).json(), { status: 'missing' })
  assert.equal(liens.size, 0)
})
