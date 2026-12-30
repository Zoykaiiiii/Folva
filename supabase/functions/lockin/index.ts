import { lockin } from './handler.ts';

const env = (key: string) => Deno.env.get(key) ?? '';
const defaultKey = (registry: string, legacy: string) => JSON.parse(env(registry) || '{}')?.default ?? env(legacy);
Deno.serve(lockin({
  supabaseUrl: env('SUPABASE_URL'),
  publishableKey: defaultKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'),
  serviceKey: defaultKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'),
  motDePasse: env('LOCKIN_MOT_DE_PASSE'),
  // Une clé Whop à part, en lecture seule : celle des paiements garde ses droits à elle.
  apiKey: env('WHOP_LECTURE_KEY'),
  account: env('WHOP_ACCOUNT_ID'),
  origin: new URL(env('WHOP_DASHBOARD_URL')).origin,
  worker: [env('WHOP_WORKER_VARIANT_ID'), env('WHOP_WORKER_ANNUAL_VARIANT_ID')],
}));
