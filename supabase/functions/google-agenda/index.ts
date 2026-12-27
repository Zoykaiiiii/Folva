import postgres from 'npm:postgres@3.4.5'
import { googleAgendaSession, type Lien } from './handler.ts'

const env = (name: string) => Deno.env.get(name) ?? ''
const sql = postgres(env('SUPABASE_DB_URL'), { max: 3, prepare: false })
const supabaseUrl = env('SUPABASE_URL')
const publishableKey = JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS') || '{}').default ?? env('SUPABASE_ANON_KEY')

Deno.serve(googleAgendaSession({
  supabaseUrl,
  publishableKey,
  // La même appli Google que Gmail, sauf si des clés à part sont remplies.
  clientId: env('GOOGLE_AGENDA_CLIENT_ID') || env('GMAIL_CLIENT_ID'),
  clientSecret: env('GOOGLE_AGENDA_CLIENT_SECRET') || env('GMAIL_CLIENT_SECRET'),
  redirectUri: env('GOOGLE_AGENDA_REDIRECT_URI') || 'https://folva.app/google-retour.html',
  encryptionKey: env('GOOGLE_AGENDA_ENCRYPTION_KEY') || env('GMAIL_ENCRYPTION_KEY'),
}, {
  async plan(_user, authorization) {
    const r = await fetch(`${supabaseUrl}/rest/v1/rpc/renzvi_plan`, {
      method: 'POST', headers: { authorization, apikey: publishableKey, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) throw new Error('Abonnement indisponible')
    return await r.json()
  },
  async find(user) {
    const [row] = await sql<Lien[]>`select email, credential from renzvi_internal.google_agenda_connections where user_id = ${user}::uuid`
    return row
  },
  async save(user, { email, credential }) {
    await sql`insert into renzvi_internal.google_agenda_connections (user_id, email, credential) values (${user}::uuid, ${email}, ${credential})
      on conflict (user_id) do update set email = excluded.email, credential = excluded.credential`
  },
  async replace(user, avant, credential) {
    const r = await sql`update renzvi_internal.google_agenda_connections set credential = ${credential} where user_id = ${user}::uuid and credential = ${avant}`
    return r.count === 1
  },
  async remove(user) {
    await sql`delete from renzvi_internal.google_agenda_connections where user_id = ${user}::uuid`
  },
}))
