import postgres from 'npm:postgres@3.4.5'
import { notionSession, type Lien } from './handler.ts'

const env = (name: string) => Deno.env.get(name) ?? ''
const sql = postgres(env('SUPABASE_DB_URL'), { max: 3, prepare: false })
const supabaseUrl = env('SUPABASE_URL')

Deno.serve(notionSession({
  supabaseUrl,
  publishableKey: JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS') || '{}').default ?? env('SUPABASE_ANON_KEY'),
  clientId: env('NOTION_CLIENT_ID'),
  clientSecret: env('NOTION_CLIENT_SECRET'),
  redirectUri: env('NOTION_REDIRECT_URI') || 'https://renzvi.vercel.app/notion-retour.html',
  encryptionKey: env('NOTION_ENCRYPTION_KEY'),
}, {
  async find(user) {
    const [row] = await sql<Lien[]>`select workspace, credential, base, base_nom, connus
      from renzvi_internal.notion_connections where user_id = ${user}::uuid`
    return row
  },
  async save(user, l) {
    await sql`insert into renzvi_internal.notion_connections (user_id, workspace, credential, base, base_nom, connus)
      values (${user}::uuid, ${l.workspace}, ${l.credential}, ${l.base}, ${l.base_nom}, ${sql.json(l.connus)})
      on conflict (user_id) do update set workspace = excluded.workspace, credential = excluded.credential,
        base = excluded.base, base_nom = excluded.base_nom, connus = excluded.connus`
  },
  async remove(user) {
    await sql`delete from renzvi_internal.notion_connections where user_id = ${user}::uuid`
  },
}))
