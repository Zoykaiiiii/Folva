import { whop } from './handler.ts';

const env = (key: string) => Deno.env.get(key) ?? '';
const defaultKey = (registry: string, legacy: string) => JSON.parse(env(registry) || '{}')?.default ?? env(legacy);
Deno.serve(whop({
  supabaseUrl: env('SUPABASE_URL'),
  publishableKey: defaultKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'),
  serviceKey: defaultKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'),
  apiKey: env('WHOP_API_KEY'),
  webhookSecret: env('WHOP_WEBHOOK_SECRET'),
  account: env('WHOP_ACCOUNT_ID'),
  variants: { pro: env('WHOP_PRO_VARIANT_ID'), worker: env('WHOP_WORKER_VARIANT_ID') },
  annual: { pro: env('WHOP_PRO_ANNUAL_VARIANT_ID'), worker: env('WHOP_WORKER_ANNUAL_VARIANT_ID') },
  dashboardUrl: env('WHOP_DASHBOARD_URL'),
}));
