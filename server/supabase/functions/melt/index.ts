// Starts the support server on Supabase. The settings are "secrets" of the function, see server/README.md.
import postgres from 'npm:postgres@3.4.7';
import { server } from './core.js';
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 3, idle_timeout: 20, onnotice: () => {} });
const env: Record<string, unknown> = {};
for (const k of ['SITE', 'ADMIN', 'ORIGINS', 'SALT', 'SETUP_KEY', 'TELEGRAM_TOKEN', 'TELEGRAM_CHAT', 'RESEND_KEY', 'MAIL_FROM']) env[k] = Deno.env.get(k) || '';
// @ts-ignore: known only to Supabase
env.later = (p: Promise<unknown>) => EdgeRuntime.waitUntil(p);
const { handle } = server({ sql, env });
Deno.serve(handle);
