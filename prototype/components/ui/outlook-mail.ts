// Outlook dans Mail : traduit les appels « façon Gmail » de Courrier en appels Microsoft Graph, et rend des
// réponses au format Gmail (Thread, Message). Courrier, la lecture des messages et l'envoi restent les mêmes.
// Une ligne de la liste = un message ; ouvrir un message montre toute sa conversation Outlook.
import { GmailError, type Message, type Thread } from './gmail-client'

const GRAPH = 'https://graph.microsoft.com/v1.0/me'
const DOSSIERS: Record<string, string> = { INBOX: 'inbox', DRAFT: 'drafts', SENT: 'sentitems', SPAM: 'junkemail', TRASH: 'deleteditems' }
const CHAMPS = 'id,conversationId,subject,from,toRecipients,replyTo,receivedDateTime,isRead,flag,bodyPreview,internetMessageId,webLink,hasAttachments'

type Adresse = { emailAddress?: { name?: string; address?: string } }
type GraphMessage = {
  id: string; conversationId?: string; subject?: string; from?: Adresse; toRecipients?: Adresse[]; replyTo?: Adresse[]
  receivedDateTime?: string; isRead?: boolean; flag?: { flagStatus?: string }; bodyPreview?: string
  internetMessageId?: string; webLink?: string; hasAttachments?: boolean; body?: { contentType?: string; content?: string }
}
type Piece = { id: string; name?: string; contentType?: string; contentId?: string; contentBytes?: string; '@odata.type'?: string }

const b64u = (texte: string) => btoa(Array.from(new TextEncoder().encode(texte), b => String.fromCharCode(b)).join(''))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const adresse = (a?: Adresse) => {
  const { name = '', address = '' } = a?.emailAddress ?? {}
  return name && address && name !== address ? `"${name.replace(/"/g, '')}" <${address}>` : address || name
}
// Les liens « Ouvrir dans Outlook », gardés pendant la session (Graph les donne avec chaque message).
const liens = new Map<string, string>()
const enListe = new Map<string, Thread>()
export const lienOutlook = (id: string) => liens.get(id) ?? 'https://outlook.office.com/mail/'
export const lienOutlookValide = (url: string) => /^https:\/\/outlook\.(office|office365|live)\.com\/[^\s]*$/.test(url) && url.length <= 2000

function enGmail(m: GraphMessage, pieces: Piece[] = []): Message {
  if (m.webLink) liens.set(m.id, m.webLink)
  const entetes = [
    ['Subject', m.subject ?? ''], ['From', adresse(m.from)], ['To', (m.toRecipients ?? []).map(adresse).join(', ')],
    ['Reply-To', (m.replyTo ?? []).map(adresse).join(', ')], ['Message-ID', m.internetMessageId ?? ''],
  ].filter(([, v]) => v).map(([name, value]) => ({ name, value }))
  const parts = [
    ...(m.body?.content ? [{ mimeType: m.body.contentType === 'html' ? 'text/html' : 'text/plain', body: { data: b64u(m.body.content) } }] : []),
    // Les images seulement (logos, photos) : les autres pièces jointes s'ouvrent dans Outlook.
    ...pieces.filter(p => /^image\//i.test(p.contentType ?? '') && p.contentBytes).map(p => ({
      mimeType: p.contentType, filename: p.contentId ? '' : p.name ?? '',
      headers: p.contentId ? [{ name: 'Content-ID', value: `<${p.contentId}>` }] : [],
      body: { data: p.contentBytes },
    })),
  ]
  return {
    id: m.id, threadId: m.conversationId, snippet: m.bodyPreview ?? '',
    internalDate: String(Date.parse(m.receivedDateTime ?? '') || ''),
    labelIds: [...(m.isRead === false ? ['UNREAD'] : []), ...(m.flag?.flagStatus === 'flagged' ? ['STARRED'] : [])],
    payload: { mimeType: 'multipart/mixed', headers: entetes, parts },
  }
}

export async function outlookMail<T>(token: string, path: string, signal: AbortSignal, message?: { raw: string; threadId?: string }): Promise<T> {
  async function graph<R>(url: string, init: RequestInit = {}): Promise<R> {
    const r = await fetch(url.startsWith('https://') ? url : `${GRAPH}${url}`, {
      ...init, headers: { Authorization: `Bearer ${token}`, ...init.headers }, cache: 'no-store', signal,
    })
    if (!r.ok) throw new GmailError(r.status === 403 ? 401 : r.status)
    return r.status === 202 || r.status === 204 ? (null as R) : r.json()
  }
  const [chemin, q = ''] = path.split('?')
  const params = new URLSearchParams(q)

  // Envoi : Graph accepte le message MIME déjà préparé pour Gmail, en base64 standard.
  if (chemin === 'messages/send' && message) {
    const b64 = message.raw.replace(/-/g, '+').replace(/_/g, '/')
    await graph('/sendMail', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: b64 + '='.repeat((4 - b64.length % 4) % 4) })
    return { id: 'envoye' } as T
  }

  // La liste : 20 messages d'un dossier ; « is:unread » et le texte cherché viennent de la recherche de Courrier.
  if (chemin === 'threads') {
    const page = params.get('pageToken') ?? ''
    let url: string
    if (page.startsWith(`${GRAPH}/`)) url = page
    else {
      const label = params.get('labelIds') ?? ''
      const nonLus = / ?is:unread/.test(params.get('q') ?? '')
      const texte = (params.get('q') ?? '').replace(/ ?is:unread/, '').trim().replace(/"/g, '')
      if (label && !DOSSIERS[label]) return { threads: [] } as T // catégories Gmail : rien chez Outlook
      const u = new URLSearchParams({ $top: '20', $select: CHAMPS })
      // Graph refuse $search avec un tri ou un filtre : les non-lus d'une recherche sont filtrés ici.
      if (texte) u.set('$search', `"${texte}"`)
      else { u.set('$orderby', 'receivedDateTime desc'); if (nonLus) u.set('$filter', 'isRead eq false') }
      url = `${label ? `/mailFolders/${DOSSIERS[label]}` : ''}/messages?${u}`
      if (texte && nonLus) url += '&nonLus'
    }
    const filtre = url.endsWith('&nonLus')
    const r = await graph<{ value: GraphMessage[]; '@odata.nextLink'?: string }>(url.replace(/&nonLus$/, ''))
    const vus = r.value.filter(m => !filtre || m.isRead === false)
    for (const m of vus) enListe.set(m.id, { id: m.id, snippet: m.bodyPreview, messages: [enGmail(m)] })
    return { threads: vus.map(m => ({ id: m.id })), nextPageToken: r['@odata.nextLink'] ? r['@odata.nextLink'] + (filtre ? '&nonLus' : '') : undefined } as T
  }

  const fil = chemin.match(/^threads\/([^/]+)$/)
  if (fil) {
    const id = decodeURIComponent(fil[1])
    if (params.get('format') === 'metadata' && enListe.has(id)) return enListe.get(id) as T
    // Toute la conversation du message ouvert, du plus ancien au plus récent.
    const ouvert = await graph<GraphMessage>(`/messages/${encodeURIComponent(id)}?$select=${CHAMPS},body`)
    const autres = ouvert.conversationId ? await graph<{ value: GraphMessage[] }>(`/messages?${new URLSearchParams({
      $filter: `conversationId eq '${ouvert.conversationId.replace(/'/g, "''")}'`, $top: '25', $select: `${CHAMPS},body`,
    })}`).then(r => r.value, () => [ouvert]) : [ouvert]
    const tous = (autres.some(m => m.id === ouvert.id) ? autres : [...autres, ouvert])
      .sort((a, b) => Date.parse(a.receivedDateTime ?? '') - Date.parse(b.receivedDateTime ?? ''))
    const messages = await Promise.all(tous.map(async m => enGmail(m, m.hasAttachments
      ? await graph<{ value: Piece[] }>(`/messages/${encodeURIComponent(m.id)}/attachments?$top=20`).then(r => r.value, () => []) : [])))
    return { id, snippet: ouvert.bodyPreview, messages } as T
  }
  throw new GmailError(404)
}
