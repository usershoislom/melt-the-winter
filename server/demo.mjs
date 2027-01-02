// Everything at once on this computer, to try out and to test: the server, the game that knows it, the page for parents and the admin page.
//   DATABASE_URL=postgres://... PORT=8090 node demo.mjs       (an empty database: everything in its schema "melt" is deleted first)
import fs from 'fs'; import os from 'os'; import path from 'path'; import postgres from 'postgres'; import { start } from './local.mjs'; import { otpAt } from './supabase/functions/melt/tools.js';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), swap = (f, ...pairs) => { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw Error(`${f} has no ${a}`); s = s.replaceAll(a, b); } fs.writeFileSync(f, s); };
export async function demo(env = {}) {
  const url = env.DATABASE_URL || process.env.DATABASE_URL || 'postgres://postgres@127.0.0.1:5433/melt', wipe = postgres(url, { onnotice: () => {} }); await wipe`drop schema if exists melt cascade`; await wipe.end();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'melt-demo-')), s = await start({ DATABASE_URL: url, LOCAL: '1', SETUP_KEY: 'only-for-this-computer', STATIC: dir, ...env }), server = s.url + '/melt';
  fs.cpSync(path.join(ROOT, 'game'), dir, { recursive: true }); swap(path.join(dir, 'link.js'), ["SERVER = ''", `SERVER = '${server}'`]);
  for (const f of ['help.html', 'help-page.js', 'help-text.js', 'owner.js']) fs.copyFileSync(path.join(ROOT, 'shell/web', f), path.join(dir, f)); swap(path.join(dir, 'help.html'), ['%SERVER%', s.url]); swap(path.join(dir, 'help-page.js'), ['%SERVER%', server]);
  if (fs.existsSync(path.join(ROOT, 'admin'))) { fs.cpSync(path.join(ROOT, 'admin'), path.join(dir, 'admin'), { recursive: true }); swap(path.join(dir, 'admin/index.html'), ['%SERVER%', s.url]); fs.writeFileSync(path.join(dir, 'admin/address.js'), `const SERVER = '${server}';`); }
  const call = async (p, b = {}, t) => { const r = await fetch(`${server}/${p}`, { method: 'POST', headers: t ? { authorization: 'Bearer ' + t } : {}, body: JSON.stringify(b) }), o = await r.json(); if (!r.ok) throw Object.assign(Error(`${p}: ${o.error}`), { status: r.status }); return o; };
  const boss = { login: 'boss', pass: 'snow melts slowly' }, { otp } = await call('admin/setup', { setup: 'only-for-this-computer', ...boss }), digits = (off = 0) => otpAt(otp, Math.floor(Date.now() / 30000) + off), { token } = await call('admin/login', { ...boss, otp: await digits(-1) });
  return { ...s, dir, server, call, boss, otp, digits, admin: (p, b) => call('admin/' + p, b, token), stop: async () => { await s.stop(); fs.rmSync(dir, { recursive: true, force: true }); } };
}
if (import.meta.url === `file://${process.argv[1]}`) { const d = await demo({ PORT: process.env.PORT || '8090' }); await d.admin('pretend', { on: true }); console.log(`Game: ${d.url}/\nAdmin page: ${d.url}/admin/  login ${d.boss.login}, password "${d.boss.pass}", secret for the phone app ${d.otp}, digits now ${await d.digits()}`); }
