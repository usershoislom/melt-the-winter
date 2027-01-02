// Starts the support server on Supabase. The settings are "secrets" of the function, see server/README.md.
import postgres from 'npm:postgres@3.4.7';
import { server } from './core.js';
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 3, idle_timeout: 20, onnotice: () => {} });
// The addresses are no secret, so they stand here; a secret with the same name wins. The salt only blurs the addresses of callers in the brake.
const env: Record<string, unknown> = {
  SITE: 'https://usershoislom.github.io/melt-the-winter', ADMIN: 'https://usershoislom.github.io/melt-the-winter/admin/',
  ORIGINS: 'https://playmeltit.com,https://usershoislom.github.io,https://appassets.androidplatform.net', SALT: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
};
for (const k of ['SITE', 'ADMIN', 'ORIGINS', 'SALT', 'SETUP_KEY', 'TELEGRAM_TOKEN', 'TELEGRAM_CHAT', 'RESEND_KEY', 'MAIL_FROM']) env[k] = Deno.env.get(k) || env[k] || '';
// @ts-ignore: known only to Supabase
env.later = (p: Promise<unknown>) => EdgeRuntime.waitUntil(p);
const { handle } = server({ sql, env });
Deno.serve(handle);
