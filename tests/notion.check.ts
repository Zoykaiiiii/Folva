// node --test tests/notion.check.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blocNeuf, ecrireNote, empreinte, fusionner, lireBloc, lirePage, lireSchema, notionSession, planNote, proprietes, texteDe, type Bloc, type Lien, type Tache } from '../supabase/functions/notion/handler.ts'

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

// Fausse page Notion : applique les écritures de ecrireNote comme le ferait l'API.
function faussePage(blocs: Bloc[]) {
  let n = 0
  const journal: string[] = []
  const api = {
    async modifier(id: string, _t: string, text: string) { journal.push('modifier'); blocs.find(b => b.id === id)!.text = text },
    async supprimer(id: string) { journal.push('supprimer'); blocs.splice(blocs.findIndex(b => b.id === id), 1) },
    async inserer(_p: string, apres: string | null, lignes: { text: string; type: string }[]) {
      journal.push('inserer')
      const neufs = lignes.map(l => ({ id: `n${++n}`, type: l.type, text: l.text }))
      const k = apres === null ? blocs.length : blocs.findIndex(b => b.id === apres) + 1
      assert.ok(apres === null || k > 0, `ancre inconnue ${apres}`)
      blocs.splice(k, 0, ...neufs)
      return neufs.map(b => b.id)
    },
  }
  return { blocs, journal, api }
}
const page = (...t: (string | null)[]): Bloc[] => t.map((text, i) => ({ id: `b${i}`, type: text === null ? 'image' : 'paragraph', text }))

test('Note : le diff ne réécrit que les lignes changées et ne touche jamais aux blocs non texte', async () => {
  const cas: [(string | null)[], string][] = [
    [['a', 'b', 'c'], 'a\nb\nc'],
    [['a', 'b', 'c'], 'a\nX\nc'],
    [['a', 'b', 'c'], 'zéro\na\nb\nc'],
    [['a', null, 'b'], 'a\nb\nc'],
    [[null, 'a'], 'top\na'],
    [['a', 'b'], ''],
    [[], 'un\ndeux'],
    [[null], 'un'],
    [['a', 'b', 'c', 'd'], 'd\nc\nb\na'],
    [['x', 'a'], 'top\na'],
  ]
  for (const [avant, apres] of cas) {
    const f = faussePage(page(...avant))
    const images = f.blocs.filter(b => b.text === null).map(b => b.id)
    assert.equal(await ecrireNote('p', planNote(f.blocs, apres.split('\n')), f.api), true)
    assert.equal(texteDe(f.blocs), apres, JSON.stringify(avant))
    assert.deepEqual(f.blocs.filter(b => b.text === null).map(b => b.id), images, 'images gardées')
  }
  const f = faussePage(page('a', 'b', 'c', 'd', 'e'))
  await ecrireNote('p', planNote(f.blocs, ['a', 'b', 'C', 'd', 'e']), f.api)
  assert.deepEqual(f.journal, ['modifier'], 'une ligne changée = une écriture')
  // Au hasard : toujours le bon texte à la fin.
  let graine = 7
  const hasard = (k: number) => (graine = (graine * 1103515245 + 12345) % 2 ** 31) % k
  for (let essai = 0; essai < 300; essai++) {
    const mots = ['a', 'b', 'c', 'd', '']
    const avant = Array.from({ length: hasard(7) }, () => hasard(6) === 0 ? null : mots[hasard(5)])
    const apres = Array.from({ length: hasard(7) + 1 }, () => mots[hasard(5)]).join('\n')
    const f = faussePage(page(...avant))
    await ecrireNote('p', planNote(f.blocs, apres.split('\n')), f.api)
    assert.equal(texteDe(f.blocs), apres, `${JSON.stringify(avant)} → ${JSON.stringify(apres)}`)
  }
})

test('Note : lecture des blocs, morceaux de 2000 caractères, limite d’écritures', async () => {
  assert.deepEqual(lireBloc({ id: 'x', type: 'to_do', to_do: { rich_text: [{ plain_text: 'Lire ' }, { plain_text: 'ch. 4' }] } }), { id: 'x', type: 'to_do', text: 'Lire ch. 4' })
  assert.equal(lireBloc({ id: 'x', type: 'toggle', has_children: true, toggle: { rich_text: [] } }).text, null)
  assert.equal(lireBloc({ id: 'x', type: 'paragraph', has_children: true, paragraph: { rich_text: [] } }).text, null, 'bloc avec enfants : intouchable')
  assert.equal(blocNeuf('x'.repeat(4500)).paragraph.rich_text.length, 3)
  const f = faussePage(page('a', 'b', 'c'))
  assert.equal(await ecrireNote('p', planNote(f.blocs, ['1', '2', '3']), f.api, 2), false)
  assert.equal(f.journal.length, 2)
  assert.equal(await ecrireNote('p', planNote(f.blocs, ['1', '2', '3']), f.api, 2), true, 'la suite à la synchro suivante')
  assert.equal(texteDe(f.blocs), '1\n2\n3')
})

test('Note : la fonction relie une page, rien ne se perd à la première liaison, puis synchro dans les deux sens', async () => {
  const origin = 'https://folva.example'
  const PAGE = '0123456789abcdef0123456789abcdef'
  let blocs: { id: string; type: string; text: string }[] = [{ id: 'b1', type: 'heading_1', text: 'Idées' }, { id: 'b2', type: 'paragraph', text: 'venue de Notion' }]
  let existe = true, n = 0
  const faux = (async (url: string | URL, init?: RequestInit) => {
    const u = new URL(String(url)), m = init?.method ?? 'GET'
    const corps = init?.body ? JSON.parse(String(init.body)) : {}
    if (u.pathname === '/auth/v1/user') return Response.json({ id: 'u1' })
    if (u.pathname === '/v1/search') return Response.json({ results: [
      { id: PAGE, parent: { type: 'workspace' }, properties: { title: { type: 'title', title: [{ plain_text: 'Brouillon' }] } } },
      { id: 'ligne', parent: { type: 'database_id' }, properties: { Nom: { type: 'title', title: [{ plain_text: 'Une tâche' }] } } }] })
    if (u.pathname === `/v1/pages/${PAGE}`) return existe ? Response.json({ id: PAGE, properties: { title: { type: 'title', title: [{ plain_text: 'Brouillon' }] } } }) : new Response('{}', { status: 404 })
    if (u.pathname === `/v1/blocks/${PAGE}/children` && m === 'GET') return Response.json({ has_more: false, results: blocs.map(b => ({ id: b.id, type: b.type, [b.type]: { rich_text: [{ plain_text: b.text }] } })) })
    if (u.pathname === `/v1/blocks/${PAGE}/children` && m === 'PATCH') {
      const neufs = corps.children.map((c: any) => ({ id: `n${++n}`, type: c.type, text: c[c.type].rich_text.map((r: any) => r.text.content).join('') }))
      const k = corps.after ? blocs.findIndex(b => b.id === corps.after) + 1 : blocs.length
      blocs.splice(k, 0, ...neufs)
      return Response.json({ results: neufs.map((b: { id: string }) => ({ id: b.id })) })
    }
    const id = u.pathname.split('/').at(-1)
    const b = blocs.find(x => x.id === id)
    if (b && m === 'PATCH') { b.text = corps[b.type].rich_text.map((r: any) => r.text.content).join(''); return Response.json({}) }
    if (b && m === 'DELETE') { blocs = blocs.filter(x => x !== b); return Response.json({}) }
    return new Response('{}', { status: 404 })
  }) as typeof fetch
  const lien: Lien = { workspace: 'W', credential: '', base: 'base1', base_nom: 'Tâches', connus: [] }
  const liens = new Map<string, Lien>()
  const settings = { supabaseUrl: 'https://sb.example', publishableKey: 'pk', clientId: 'cid', clientSecret: 'cs', redirectUri: `${origin}/notion-retour.html`,
    encryptionKey: btoa(String.fromCharCode(...new Uint8Array(32).fill(3))) }
  // Jeton scellé par la fonction elle-même : passer par finish.
  const h = notionSession(settings, { find: async u => liens.get(u), save: async (u, l) => { liens.set(u, l) }, remove: async u => { liens.delete(u) } },
    (async (url: string | URL, init?: RequestInit) => String(url).endsWith('/oauth/token') ? Response.json({ access_token: 'tok', workspace_name: 'W' }) : faux(url, init)) as typeof fetch)
  const req = async (body: object) => (await h(new Request('https://fn.example/notion', { method: 'POST', body: JSON.stringify(body),
    headers: { origin, authorization: 'Bearer x', 'x-requested-with': 'XmlHttpRequest', 'content-type': 'application/json' } }))).json()
  liens.set('u1', lien)
  const state = new URL((await req({ action: 'start' })).url).searchParams.get('state')
  assert.deepEqual(await req({ action: 'finish', code: 'c', state }), { status: 'ready', workspace: 'W', base: { id: 'base1', nom: 'Tâches' } }, 'relier de nouveau garde la base des Tâches')

  assert.deepEqual((await req({ action: 'pages' })).pages, [{ id: PAGE, nom: 'Brouillon' }], 'les lignes de base sont exclues')
  // Première liaison : la page d'abord, la note de Folva ensuite, écrite aussi dans Notion.
  let r = await req({ action: 'note', page: PAGE, text: 'note de Folva', h: null })
  assert.equal(r.text, 'Idées\nvenue de Notion\n\nnote de Folva')
  assert.equal(blocs.map(b => b.text).join('\n'), r.text)
  assert.equal(blocs[0].type, 'heading_1', 'le titre reste un titre')
  // Changé dans Folva : part vers Notion.
  r = await req({ action: 'note', page: PAGE, text: 'Idées\nvenue de Notion\n\nmodifiée ici', h: r.h })
  assert.equal(blocs.at(-1)!.text, 'modifiée ici')
  // Changé dans Notion : revient.
  blocs[1].text = 'retouchée dans Notion'
  r = await req({ action: 'note', page: PAGE, text: 'Idées\nvenue de Notion\n\nmodifiée ici', h: r.h })
  assert.equal(r.text, 'Idées\nretouchée dans Notion\n\nmodifiée ici')
  assert.equal(r.nom, 'Brouillon')
  assert.equal((await req({ action: 'note', page: PAGE, text: 'x', h: 'h' })).status, 'ok')
  assert.equal((await h(new Request('https://fn.example/notion', { method: 'POST', body: JSON.stringify({ action: 'note', page: '../x', text: '', h: null }),
    headers: { origin, authorization: 'Bearer x', 'x-requested-with': 'XmlHttpRequest' } }))).status, 400)
  existe = false
  assert.deepEqual(await req({ action: 'note', page: PAGE, text: 'x', h: null }), { status: 'page' })
})

test('Page entière : texte riche, blocs affichés, modification sans perdre le gras ni les liens', async () => {
  const { rendreBloc, segmentsValides, versRiche } = await import('../supabase/functions/notion/handler.ts')
  const p = rendreBloc({ id: 'b1', type: 'paragraph', paragraph: { rich_text: [
    { type: 'text', plain_text: 'Folva ', annotations: { bold: true } },
    { type: 'text', plain_text: 'site', href: 'https://folva.app', annotations: {} },
  ] } })
  assert.deepEqual(p, { id: 'b1', t: 'paragraph', r: [{ x: 'Folva ', b: 1 }, { x: 'site', h: 'https://folva.app' }], m: 1 })
  const mention = rendreBloc({ id: 'b2', type: 'paragraph', paragraph: { rich_text: [{ type: 'mention', plain_text: '@Damien' }] } })
  assert.equal(mention.m, undefined, 'une mention ne se modifie pas depuis Folva')
  assert.deepEqual(rendreBloc({ id: 'b3', type: 'to_do', to_do: { checked: true, rich_text: [] } }).c, true)
  assert.equal(rendreBloc({ id: 'b4', type: 'image', image: { type: 'file', file: { url: 'https://s3/x.png' }, caption: [] } }).u, 'https://s3/x.png')
  assert.deepEqual(rendreBloc({ id: 'b5', type: 'table_row', table_row: { cells: [[{ type: 'text', plain_text: 'A' }], []] } }).rows, [[[{ x: 'A' }], []]])
  assert.equal(segmentsValides([{ x: 'a', h: 'javascript:alert(1)' }]), null, 'lien dangereux refusé')
  assert.equal(segmentsValides('x'), null)
  const riche = versRiche(segmentsValides([{ x: 'Gras', b: 1, h: 'https://folva.app' }])!)
  assert.deepEqual(riche, [{ type: 'text', text: { content: 'Gras', link: { url: 'https://folva.app' } }, annotations: { bold: true, italic: false, strikethrough: false, underline: false, code: false } }])
})

test('Page entière : la fonction lit les blocs et leurs enfants, puis modifie, ajoute et supprime un bloc', async () => {
  const origin = 'https://folva.example'
  const PAGE = '0123456789abcdef0123456789abcdef', T = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', B = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
  const enfants: Record<string, any[]> = {
    [PAGE]: [
      { id: B, type: 'paragraph', has_children: false, paragraph: { rich_text: [{ type: 'text', plain_text: 'Bonjour', annotations: { bold: true } }] } },
      { id: T, type: 'toggle', has_children: true, toggle: { rich_text: [{ type: 'text', plain_text: 'Repli' }] } },
      { id: 'tab', type: 'table', has_children: true, table: {} },
      { id: 'sp', type: 'child_page', has_children: true, child_page: { title: 'Sous-page' } },
    ],
    [T]: [{ id: 'k1', type: 'to_do', has_children: false, to_do: { checked: false, rich_text: [{ type: 'text', plain_text: 'Dedans' }] } }],
    tab: [{ id: 'r1', type: 'table_row', table_row: { cells: [[{ type: 'text', plain_text: 'A1' }]] } }],
  }
  const ecrits: any[] = []
  const faux = (async (url: string | URL, init?: RequestInit) => {
    const u = new URL(String(url)), m = init?.method ?? 'GET'
    if (u.pathname === '/auth/v1/user') return Response.json({ id: 'u1' })
    if (String(url).endsWith('/oauth/token')) return Response.json({ access_token: 'tok', workspace_name: 'W' })
    if (u.pathname === `/v1/pages/${PAGE}`) return Response.json({ id: PAGE, url: 'https://www.notion.so/p', icon: { type: 'emoji', emoji: '📘' }, cover: { type: 'external', external: { url: 'https://img/c.jpg' } }, properties: { title: { type: 'title', title: [{ plain_text: 'Fiche' }] } } })
    const parts = u.pathname.split('/')
    if (parts[2] === 'blocks' && parts[4] === 'children' && m === 'GET') return Response.json({ has_more: false, results: enfants[parts[3]] ?? [] })
    ecrits.push({ m, chemin: u.pathname, corps: init?.body ? JSON.parse(String(init.body)) : null })
    if (m === 'PATCH' && parts[4] === 'children') return Response.json({ results: [{ id: 'neuf' }] })
    return Response.json({})
  }) as typeof fetch
  const liens = new Map<string, Lien>()
  const h = notionSession({ supabaseUrl: 'https://sb.example', publishableKey: 'pk', clientId: 'cid', clientSecret: 'cs', redirectUri: `${origin}/notion-retour.html`,
    encryptionKey: btoa(String.fromCharCode(...new Uint8Array(32).fill(3))) }, { find: async u => liens.get(u), save: async (u, l) => { liens.set(u, l) }, remove: async u => { liens.delete(u) } }, faux)
  const req = async (body: object) => (await h(new Request('https://fn.example/notion', { method: 'POST', body: JSON.stringify(body),
    headers: { origin, authorization: 'Bearer x', 'x-requested-with': 'XmlHttpRequest', 'content-type': 'application/json' } }))).json()
  const state = new URL((await req({ action: 'start' })).url).searchParams.get('state')
  await req({ action: 'finish', code: 'c', state })

  const { page } = await req({ action: 'lire', page: PAGE })
  assert.equal(page.nom, 'Fiche'); assert.deepEqual(page.icone, { e: '📘' }); assert.equal(page.couverture, 'https://img/c.jpg')
  assert.deepEqual(page.blocs[0].r, [{ x: 'Bonjour', b: 1 }])
  assert.equal(page.blocs[1].k[0].r[0].x, 'Dedans', 'les enfants d’un bloc repliable sont lus')
  assert.deepEqual(page.blocs[2].rows, [[[{ x: 'A1' }]]], 'tableau lu')
  assert.equal(page.blocs[3].n, 'Sous-page'); assert.equal(page.blocs[3].k, undefined, 'une sous-page n’est pas lue avec la page')

  assert.equal((await req({ action: 'bloc', id: 'k1k1k1k1k1k1k1k1k1k1k1k1k1k1k1k1', type: 'to_do', r: [{ x: 'Dedans' }], coche: true })).status, 'ok')
  assert.deepEqual(ecrits.at(-1).corps.to_do.checked, true)
  assert.equal((await req({ action: 'bloc', id: B, type: 'image', r: [] })).status, 'error', 'un bloc image ne se réécrit pas')
  assert.deepEqual(await req({ action: 'ajouter', parent: PAGE, apres: B, r: [] }), { status: 'ok', id: 'neuf' })
  assert.equal(ecrits.at(-1).corps.after, B)
  assert.equal((await req({ action: 'supprimer', id: B })).status, 'ok')
  assert.equal(ecrits.at(-1).m, 'DELETE')
})
