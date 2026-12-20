import ICAL from 'npm:ical.js@2.2.1'
import { agendaImport } from './handler.ts'

const env = (name: string) => Deno.env.get(name) ?? ''
const supabaseUrl = env('SUPABASE_URL')

Deno.serve(agendaImport({
  supabaseUrl,
  publishableKey: JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS') || '{}').default ?? env('SUPABASE_ANON_KEY'),
  // Origines du tableau autorisées, séparées par des virgules (ex. « https://folva.app,https://renzvi.vercel.app »).
  origins: (env('AGENDA_ORIGINS') || 'https://folva.app,https://renzvi.vercel.app').split(',').map(s => s.trim()).filter(Boolean),
}, ICAL))
