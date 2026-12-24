'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowDown, ChevronDown, Maximize2, Minimize2, X } from 'lucide-react'
import { header, listThreads, messageContent, type MailContent, type Message, type Thread } from '../components/ui/gmail-client'
import EmailApplication01, { MAIL_FOLDERS, type Email } from '@/components/ui/shadcn-studio-email-application-01'
import { PermissionChoices, saveChoices, savedChoices, type Choice, type Choices } from './permissions'
import { prepareMessage, type PendingDraft } from './send'
import { GMAIL, useGmailSession, type GmailReturn, type GmailSessionRequest, type MailService } from './session'
import { lienOutlook, outlookMail } from '../components/ui/outlook-mail'
import { setMailService } from '@/components/ui/shadcn-studio-email-application-01'
import { Logo } from '../components/Bits'
function messageDate(raw?: string) {
  const date = new Date(Number(raw))
  return Number(raw) > 0 && Number.isFinite(date.getTime()) ? date : undefined
}
const addressFromHeader = (value: string) => value.trim().replace(/^(?:"[^"\r\n]*"|[^,<>\r\n]*)\s*<([^<>]+)>\s*$/, '$1')
const sender = (from: string) => from.replace(/<[^<>]+>\s*$/, '').trim().replace(/^"|"$/g, '') || from || 'Expéditeur inconnu'
const subject = (thread: Thread) => header(thread.messages?.[0], 'subject') || '(Sans objet)'
const flowzviMark = <Logo />

function mailSummary(thread: Thread): Email {
  const messages = thread.messages ?? []
  const latest = messages.at(-1)
  const labels = Array.from(new Set(messages.flatMap(message => message.labelIds ?? [])))
  return {
    id: thread.id,
    subject: subject(thread),
    from: sender(header(latest, 'from')),
    preview: thread.snippet ?? '',
    date: messageDate(latest?.internalDate),
    isRead: !labels.includes('UNREAD'),
    isStarred: labels.includes('STARRED'),
    labels,
    messageCount: messages.length,
  }
}

const OUTLOOK: MailService = {
  nom: 'Outlook', appel: outlookMail,
  autorisation: url => url.origin === 'https://login.microsoftonline.com',
  retour: { cle: 'flowzvi:outlook-oauth', extra: { pour: 'mail' } },
}
// La fonction serveur « outlook » sert l'Agenda et Mail : ici, seulement les droits mails (lecture et envoi vont ensemble).
type OutlookResult = { status: string; email?: string; token?: string; expiresAt?: number; mails?: boolean; url?: string }
export type OutlookRequest = (body: object) => Promise<OutlookResult>
const versOutlook = (request: OutlookRequest): GmailSessionRequest => async body => {
  // Se déconnecter de Mail laisse l'Agenda relié.
  const r = await request(body.action === 'start' ? { action: 'start', agenda: false, mails: true } : body.action === 'disconnect' ? { action: 'retirer', droit: 'mails' } : body)
  if (r.status === 'authorize') return { status: 'authorize', url: r.url! }
  if (r.status === 'reconnect') return { status: 'reconnect', email: r.email! }
  if (r.status !== 'ready' || !r.mails) return { status: 'missing' }
  return { status: 'ready', email: r.email!, token: r.token!, expiresAt: r.expiresAt!, read: true, send: true }
}

type Props = {
  userId: string
  requestOutlook?: OutlookRequest
  returnedOutlook?: GmailReturn
  // Aucun compte relié : la page ouvre la fenêtre de connexion commune (dash/integration.js).
  onConnect?: (etat: { expire?: string; message?: string; deconnecte?: boolean }) => void
  outlookIcon?: string
  configured: boolean
  requestSession: GmailSessionRequest
  returned?: GmailReturn
  gmailIcon: string
  addTask: (subject: string, source: string) => Promise<void>
  onClose: () => void
  onReadRevoked?: () => void
}

export default function Courrier({ userId, configured, requestSession, returned, gmailIcon, requestOutlook, returnedOutlook, onConnect, outlookIcon = '/landing/logos/outlook.svg', addTask, onClose, onReadRevoked }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [outlookRequest] = useState(() => requestOutlook && versOutlook(requestOutlook))
  const outlook = useGmailSession(Boolean(outlookRequest), outlookRequest ?? (async () => ({ status: 'missing' })), returnedOutlook, OUTLOOK)
  const google = useGmailSession(configured, requestSession, returned)
  // Outlook pour tous ; Gmail reste seulement pour les comptes déjà reliés.
  const relie = (x: typeof google) => x.status === 'ready' || x.status === 'reconnect'
  const gmail = relie(outlook) ? outlook : relie(google) || !outlookRequest || google.status === 'retry' && outlook.status === 'missing' ? google : outlook
  const attente = Boolean(outlookRequest) && !relie(outlook) && !relie(google) && (outlook.status === 'checking' || google.status === 'checking')
  const aRelier = Boolean(outlookRequest) && !attente && gmail === outlook && (outlook.status === 'missing' || outlook.status === 'reconnect')
  const etaitRelie = useRef(false)
  useEffect(() => {
    if (outlook.status === 'ready') etaitRelie.current = true
    if (!aRelier) return
    onConnect?.({ deconnecte: etaitRelie.current && outlook.status === 'missing', expire: outlook.status === 'reconnect' ? outlook.email : undefined, message: outlook.error || undefined })
  }, [aRelier, outlook.status])
  const service = gmail === outlook ? OUTLOOK : GMAIL
  const icone = service === OUTLOOK ? outlookIcon : gmailIcon || '/dash/gmail.png'
  setMailService(service.nom)
  const { email, error } = gmail
  const connected = gmail.status === 'ready'
  const key = `flowzvi:mail-permissions:${userId}`
  const imageKey = `flowzvi:mail-images:${userId}:${email}`
  const [imageChoice, setImageChoice] = useState<{ key: string; enabled: boolean }>()
  let autoImages = false
  try { autoImages = localStorage.getItem(imageKey) === 'true' } catch {}
  if (imageChoice?.key === imageKey) autoImages = imageChoice.enabled
  function setAutoImages(enabled: boolean) {
    setImageChoice({ key: imageKey, enabled })
    try { localStorage.setItem(imageKey, String(enabled)) } catch {}
  }
  const draftKey = `flowzvi:mail-draft:${userId}`
  const [saved, setSaved] = useState(() => savedChoices(key))
  const choices: Choices = saved ?? { read: gmail.read ? 'allow' : 'later', send: gmail.send ? 'allow' : 'later' }
  const canRead = Boolean(connected && gmail.read && choices.read === 'allow')
  const canSend = Boolean(connected && gmail.send && choices.send === 'allow')
  const sending = useRef(false)
  const [resume, setResume] = useState<PendingDraft>()
  const [confirmSend, setConfirmSend] = useState<PendingDraft>()
  const [draftError, setDraftError] = useState('')
  const expired = gmail.status === 'reconnect'
  const [folder, setFolder] = useState('INBOX')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [unread, setUnread] = useState(false)
  const [threads, setThreads] = useState<Thread[]>([])
  const [nextPage, setNextPage] = useState('')
  const [listLoading, setListLoading] = useState(false)
  const [listError, setListError] = useState('')
  const [revision, setRevision] = useState(0)
  const [selected, setSelected] = useState<Thread>()
  const [reading, setReading] = useState(false)
  const [detail, setDetail] = useState<{ id: string; messages: (Message & { body: MailContent })[] }>()
  const [detailError, setDetailError] = useState('')
  const [detailRevision, setDetailRevision] = useState(0)
  const [taskFeedback, setTaskFeedback] = useState<{ id: string; text: string }>()
  const [savingTask, setSavingTask] = useState(false)
  const shell = useRef<HTMLElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const reader = useRef<HTMLElement>(null)
  const listRequests = useRef<AbortController>(null)
  const selectedButton = useRef<HTMLButtonElement>(null)
  const listScroll = useRef(0)

  useEffect(() => {
    const dialog = shell.current?.closest('dialog')
    const viewport = window.visualViewport
    const fitViewport = () => {
      if (!viewport) return
      dialog?.style.setProperty('--mail-viewport-top', `${viewport.offsetTop}px`)
      dialog?.style.setProperty('--mail-viewport-height', `${viewport.height}px`)
    }
    const reset = () => setExpanded(false)
    fitViewport()
    dialog?.addEventListener('close', reset)
    viewport?.addEventListener('resize', fitViewport)
    viewport?.addEventListener('scroll', fitViewport)
    return () => {
      dialog?.removeEventListener('close', reset)
      viewport?.removeEventListener('resize', fitViewport)
      viewport?.removeEventListener('scroll', fitViewport)
    }
  }, [])

  function clearMailbox() {
    setFolder('INBOX')
    setSearch('')
    setQuery('')
    setUnread(false)
    setThreads([])
    setNextPage('')
    setSelected(undefined)
    setReading(false)
    setDetail(undefined)
    setTaskFeedback(undefined)
  }

  useEffect(() => {
    if (!connected) clearMailbox()
  }, [connected])

  useEffect(() => {
    const dialog = shell.current?.closest('dialog')
    if (connected || gmail.status === 'checking') dialog?.removeAttribute('aria-describedby')
    else dialog?.setAttribute('aria-describedby', 'courrier-description')
    if (dialog?.open && !dialog.contains(document.activeElement)) {
      dialog.querySelector<HTMLButtonElement>('.courrier-close')?.focus({ preventScroll: true })
    }
  }, [connected, gmail.status])

  async function loadList(page = '', controller = new AbortController()) {
    if (!canRead) { setThreads([]); setNextPage(''); setListLoading(false); setListError(''); return }
    listRequests.current?.abort()
    listRequests.current = controller
    setListLoading(true)
    setListError('')
    if (!page) {
      setThreads([])
      setNextPage('')
      if (list.current) list.current.scrollTop = 0
    }
    try {
      const result = await listThreads(gmail.readMessages, folder, [query, unread ? 'is:unread' : ''].filter(Boolean).join(' '), page, controller.signal)
      if (controller.signal.aborted) return
      setThreads(previous => page ? [...previous, ...result.threads.filter(thread => !previous.some(item => item.id === thread.id))] : result.threads)
      setNextPage(result.nextPage)
    } catch {
      if (!controller.signal.aborted) setListError(`Impossible de joindre ${service.nom}. Réessaie.`)
    } finally {
      if (!controller.signal.aborted) setListLoading(false)
    }
  }

  useEffect(() => {
    setSelected(undefined)
    setReading(false)
    void loadList()
    return () => listRequests.current?.abort()
  }, [canRead, email, folder, query, unread, revision])

  const selectedId = selected?.id
  const taskStatus = taskFeedback?.id === selectedId ? taskFeedback?.text ?? '' : ''
  useEffect(() => {
    if (!canRead || !selectedId) return
    const controller = new AbortController()
    setDetail(previous => previous?.id === selectedId ? previous : undefined)
    setDetailError('')
    gmail.readMessages<Thread>(`threads/${encodeURIComponent(selectedId)}?format=full`, controller.signal)
      .then(async thread => {
        const messages = await Promise.all((thread.messages ?? []).map(async message => ({
          ...message,
          body: await messageContent(message, gmail.readMessages, controller.signal),
        })))
        if (!controller.signal.aborted) setDetail({ id: thread.id, messages })
      })
      .catch(() => { if (!controller.signal.aborted) setDetailError(`Impossible de joindre ${service.nom}. Réessaie.`) })
    return () => controller.abort()
  }, [canRead, email, selectedId, detailRevision])

  useEffect(() => {
    if (!connected) return
    try {
      const savedDraft = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null')
      sessionStorage.removeItem(draftKey)
      if (savedDraft?.email !== email || !(savedDraft.expiresAt > Date.now())) return
      const draft: PendingDraft = savedDraft.draft
      if (draft.reply && !canRead) {
        // La réponse reste disponible si la lecture est réautorisée.
        sessionStorage.setItem(draftKey, JSON.stringify(savedDraft))
        return
      }
      setResume(draft)
      if (draft.reply) {
        setSelected({ id: draft.reply.threadId })
        setReading(true)
      }
    } catch {}
  }, [connected, canRead, email, draftKey])

  useEffect(() => {
    const update = (event: StorageEvent) => {
      if (event.key === key || event.key === null) setSaved(savedChoices(key))
    }
    addEventListener('storage', update)
    return () => removeEventListener('storage', update)
  }, [key])

  function closeSendConsent() {
    setConfirmSend(undefined)
    requestAnimationFrame(() => {
      const actions = shell.current?.querySelector('.mail-draft-actions')
      const button = actions?.querySelector<HTMLButtonElement>('.mail-send') ?? actions?.querySelector('button')
      button?.focus({ preventScroll: true })
    })
  }

  function setChoice(permission: keyof Choices, value: Choice) {
    const next = { ...choices, [permission]: value }
    setSaved(next)
    if (permission === 'send' && value === 'deny' && confirmSend) closeSendConsent()
    saveChoices(key, next)
    if (permission === 'read' && value !== 'allow') onReadRevoked?.()
    return next
  }

  function authorize(next: Choices = choices) {
    return gmail.connect(next.read === 'allow', next.send === 'allow', connected)
  }

  async function authorizeSend() {
    if (!confirmSend || gmail.busy) return
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ email, draft: confirmSend, expiresAt: Date.now() + 600_000 }))
    } catch {
      setDraftError('Impossible de conserver ce brouillon. Copie ton texte avant de continuer.')
      return
    }
    if (!await authorize(setChoice('send', 'allow'))) {
      try { sessionStorage.removeItem(draftKey) } catch {}
    }
  }

  async function sendDraft(draft: PendingDraft) {
    if (resume?.reply && resume.reply.threadId === draft.reply?.threadId) {
      draft = { ...resume, body: draft.body }
    }
    const message = prepareMessage(email, draft, draft.reply)
    if (choices.send === 'deny' || sending.current) return false
    if (!canSend) {
      setDraftError('')
      setConfirmSend(draft)
      requestAnimationFrame(() => shell.current?.querySelector<HTMLElement>('.courrier-send-consent button')?.focus({ preventScroll: true }))
      return false
    }
    sending.current = true
    try {
      await gmail.sendMessage(email, message)
      if (draft.reply) {
        if (draft.reply.threadId === resume?.reply?.threadId) setResume(undefined)
        setDetailRevision(value => value + 1)
      }
      else if (folder === 'SENT') void loadList()
      return true
    } finally { sending.current = false }
  }

  function openThread(id: string, button: HTMLButtonElement) {
    const thread = threads.find(item => item.id === id)
    if (!thread) return
    selectedButton.current = button
    listScroll.current = list.current?.scrollTop ?? 0
    if (selectedId !== id) setTaskFeedback(undefined)
    setSelected(thread)
    setReading(true)
    requestAnimationFrame(() => {
      const back = reader.current?.querySelector<HTMLButtonElement>('.mail-return')
      const heading = reader.current?.querySelector<HTMLElement>('h3')
      const target = back?.getClientRects().length ? back : heading
      target?.focus({ preventScroll: true })
    })
  }

  function backToList() {
    setReading(false)
    setSelected(undefined)
    requestAnimationFrame(() => {
      if (list.current) list.current.scrollTop = listScroll.current
      selectedButton.current?.focus({ preventScroll: true })
    })
  }

  const conversationUrl = (id: string) => service === OUTLOOK ? lienOutlook(id) : `https://mail.google.com/mail/u/${encodeURIComponent(email)}/#all/${encodeURIComponent(id)}`

  async function createTask(thread: Thread) {
    setSavingTask(true)
    try {
      await addTask(subject(thread), conversationUrl(thread.id))
      setTaskFeedback({ id: thread.id, text: 'Tâche enregistrée' })
    } catch (error) {
      setTaskFeedback({ id: thread.id, text: error instanceof Error ? error.message : 'Impossible d’enregistrer la tâche.' })
    } finally { setSavingTask(false) }
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault()
    setQuery(search.trim())
  }

  const currentDetail = detail?.id === selectedId ? detail : undefined
  const selectedEmail = selected && {
    ...mailSummary(currentDetail ?? selected),
    messages: currentDetail?.messages?.map(message => {
      const from = header(message, 'from')
      const fromEmail = addressFromHeader(from)
      const replyTo = fromEmail.toLowerCase() === email.toLowerCase()
        ? header(message, 'to') : header(message, 'reply-to') || from
      return {
        id: message.id,
        from: sender(from),
        fromEmail,
        replyTo: addressFromHeader(replyTo),
        messageId: header(message, 'message-id'),
        references: header(message, 'references'),
        body: message.body,
        autoImages,
        date: messageDate(message.internalDate),
      }
    }),
  }
  if (!connected) {
    const checking = gmail.status === 'checking' || attente || aRelier
    const retry = gmail.status === 'retry'
    return (
      <section className="courrier courrier-connect" ref={shell}>
        <button type="button" className="courrier-icon courrier-close" aria-label="Fermer Mail" onClick={onClose}>
          <X size={24} strokeWidth={1.5} aria-hidden="true" />
        </button>
        {checking ? <p id="courrier-title" role="status">Ouverture de Mail…</p> : <>
          <div className="courrier-connect-logos" aria-hidden="true">
            <span className="courrier-connect-tile">{flowzviMark}</span>
            <ArrowDown size={22} strokeWidth={1.5} />
            <span className="courrier-connect-tile courrier-connect-gmail"><img src={icone} width="32" height="32" alt="" /></span>
          </div>
          <h1 id="courrier-title">Connecter {service.nom}</h1>
          <p id="courrier-description">Consulte tes mails et transforme un message en tâche.</p>
          {expired && <p className="courrier-connect-status system-message">Ta connexion {service.nom} a expiré. <span translate="no">{email}</span></p>}
          {service === GMAIL && !configured && <p className="courrier-connect-status system-message">La connexion Gmail n’est pas configurée dans cet environnement.</p>}
          {error && <p className="courrier-connect-status system-message" role="alert">{error}</p>}
          {(service === OUTLOOK || configured) && !retry && <PermissionChoices choices={choices} onChange={setChoice} busy={gmail.busy} />}
          <div className={retry || error || expired || gmail.busy ? "courrier-connect-actions system-message" : "courrier-connect-actions"}>
            <button type="button" className="courrier-google" disabled={(service === GMAIL && !configured) || gmail.busy || (!retry && choices.read !== 'allow' && choices.send !== 'allow')} onClick={retry ? gmail.retry : () => void authorize()}>
              {!retry && <img src={service === OUTLOOK ? outlookIcon : '/dash/google-g.png'} width="18" height="18" alt="" />}
              {gmail.busy ? 'Connexion…' : retry ? 'Réessayer' : service === OUTLOOK ? 'Continuer avec Microsoft' : 'Continuer avec Google'}
            </button>
            <button type="button" className="courrier-cancel" onClick={onClose}>Annuler</button>
          </div>
        </>}
      </section>
    )
  }

  const resizeLabel = expanded ? 'Réduire Mail' : 'Agrandir Mail'

  return (
    <section className="courrier" ref={shell} data-expanded={expanded}>
      <header className="courrier-head">
        <h1 id="courrier-title">{flowzviMark}Mail</h1>
        {email && (
          <details className="courrier-account">
            <summary aria-label={`Réglages du compte ${service.nom}`}>
              <img src={icone} alt="" width="24" height="24" /><span translate="no" title={email}>{email}</span><ChevronDown size={14} aria-hidden="true" />
            </summary>
            <div className="courrier-account-detail">
              <strong>Compte {service.nom}</strong>
              <span translate="no">{email}</span>
              <PermissionChoices choices={choices} onChange={setChoice} busy={gmail.busy} />
              <label><input type="checkbox" checked={autoImages} onChange={event => setAutoImages(event.target.checked)} /> Toujours afficher les images distantes</label>
              {((choices.read === 'allow' && !gmail.read) || (choices.send === 'allow' && !gmail.send)) &&
                <button type="button" className="courrier-control" disabled={gmail.busy} onClick={() => void authorize()}>{service === OUTLOOK ? 'Continuer avec Microsoft' : 'Continuer avec Google'}</button>}
              <button type="button" className="courrier-control" disabled={gmail.busy} onClick={() => { onReadRevoked?.(); void gmail.disconnect() }}>
                {gmail.busy ? 'Déconnexion…' : 'Déconnecter de Mail'}
              </button>
              {error && <p role="alert">{error}</p>}
            </div>
          </details>
        )}
        <button type="button" className="courrier-icon courrier-resize" aria-label={resizeLabel} title={resizeLabel} onClick={() => setExpanded(value => !value)}>
          {expanded ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}
        </button>
        <button type="button" className="courrier-icon courrier-close" aria-label="Fermer Mail" title="Fermer Mail" onClick={onClose}><X size={20} aria-hidden="true" /></button>
      </header>
      {resume && !canSend && !confirmSend && choices.send !== 'deny' && (
        <p role="status" className="courrier-send-consent">Brouillon retrouvé. L’envoi reste à autoriser.</p>
      )}
      {confirmSend && <div className="courrier-send-consent" role="group" aria-label="Autorisation d’envoi">
        <p>{service === OUTLOOK ? 'Microsoft' : 'Google'} doit autoriser Folva à envoyer des mails depuis ce compte. Ton brouillon sera conservé pendant la connexion.</p>
        <div>
          <button type="button" className="courrier-control" disabled={gmail.busy} onClick={() => void authorizeSend()}>Autoriser l’envoi avec {service === OUTLOOK ? 'Microsoft' : 'Google'}</button>
          <button type="button" className="courrier-control" disabled={gmail.busy} onClick={closeSendConsent}>Plus tard</button>
          <button type="button" className="courrier-control" disabled={gmail.busy} onClick={() => setChoice('send', 'deny')}>Refuser</button>
        </div>
        {(error || draftError) && <p role="alert">{error || draftError}</p>}
      </div>}
      <EmailApplication01
        mailData={threads.map(mailSummary)}
        folders={canRead ? MAIL_FOLDERS : []}
        canRead={canRead}
        paused={Boolean(confirmSend)}
        resume={resume}
        onSend={choices.send === 'deny' ? undefined : sendDraft}
        folder={folder}
        onFolderChange={setFolder}
        search={search}
        onSearchChange={value => { setSearch(value); if (!value) setQuery('') }}
        onSearchSubmit={submitSearch}
        unread={unread}
        onUnreadChange={setUnread}
        selectedEmail={selectedEmail}
        onSelect={openThread}
        reading={reading}
        onBack={backToList}
        listRef={list}
        readerRef={reader}
        loading={listLoading}
        listStatus={<div className="courrier-list-status">
          {listLoading && <p role="status">Chargement des conversations…</p>}
          {listError && <><p role="alert">{listError}</p>
            <button type="button" className="courrier-control system-message" onClick={() => nextPage ? void loadList(nextPage) : setRevision(value => value + 1)}>Réessayer</button></>}
          {!canRead && <p>Accès à la lecture désactivé.</p>}
          {!canRead && choices.read !== 'deny' && <button type="button" className="courrier-control"
            disabled={gmail.busy} onClick={() => void authorize(setChoice('read', 'allow'))}>Autoriser la lecture</button>}
          {canRead && !listLoading && !listError && !threads.length && <p>{query ? 'Aucun résultat.' : 'Aucune conversation.'}</p>}
          {!listLoading && !listError && nextPage && <button type="button" className="courrier-control" onClick={() => void loadList(nextPage)}>Charger la suite</button>}
        </div>}
        detailStatus={detailError ? <div role="alert"><p>{detailError}</p>
          <button type="button" className="courrier-control" onClick={() => setDetailRevision(value => value + 1)}>Réessayer</button></div> :
          !currentDetail ? <p role="status">Chargement du message…</p> : undefined}
        source={selectedId && currentDetail && email ? conversationUrl(selectedId) : undefined}
        composeUrl={email ? service === OUTLOOK ? 'https://outlook.office.com/mail/deeplink/compose' : `https://mail.google.com/mail/u/${encodeURIComponent(email)}/?view=cm&fs=1` : undefined}
        taskAction={selected ? {
          disabled: !currentDetail || savingTask || taskStatus === 'Tâche enregistrée',
          status: taskStatus,
          onClick: () => void createTask(selected),
        } : undefined}
      />
    </section>
  )
}
