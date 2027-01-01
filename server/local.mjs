// The support server on this computer, with a PostgreSQL database: for trying out, and for an own server later.
//   DATABASE_URL=postgres://... node local.mjs            settings as in README.md, plus PORT
//   LOCAL=1: nothing is delayed, and a game may join as a made-up family. Without mail and Telegram keys letters wait in melt.outbox
// The files of a folder (STATIC) are served too, so that the admin page and the game can be tried from one address.
import http from 'http'; import fs from 'fs'; import path from 'path'; import postgres from 'postgres'; import { server } from './supabase/functions/melt/core.js';
export async function start(env = process.env) {
  const sql = postgres(env.DATABASE_URL, { onnotice: () => {} }); await sql.unsafe(fs.readFileSync(new URL('supabase/functions/melt/schema.sql', import.meta.url), 'utf8'));
  const srv = http.createServer(), port = await new Promise(r => srv.listen(+env.PORT || 0, env.HOST || '127.0.0.1', () => r(srv.address().port))), here = `http://localhost:${port}`;
  const app = server({ sql, env: { SITE: here, ADMIN: here + '/admin/', ORIGINS: here, ...env } }), types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
  srv.on('request', async (q, r) => {
    const name = decodeURIComponent(q.url.split(/[?#]/)[0]);
    if (env.STATIC && (q.method === 'GET') && !name.startsWith('/melt')) { const root = path.resolve(env.STATIC); let f = path.join(root, name); if (!f.startsWith(root)) { r.writeHead(403).end(); return; } if (name.endsWith('/')) f += 'index.html'; return fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'access-control-allow-origin': '*' }); r.end(b); }); }
    const body = []; for await (const c of q) { body.push(c); if (body.reduce((n, x) => n + x.length, 0) > 2e6) { r.writeHead(413).end(); return; } }
    const a = await app.handle(new Request(here + q.url, { method: q.method, headers: q.headers, body: body.length ? Buffer.concat(body) : undefined })); r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(Buffer.from(await a.arrayBuffer()));
  });
  return { sql, app, url: here, stop: async () => { srv.closeAllConnections?.(); srv.close(); await sql.end(); } };
}
if (import.meta.url === `file://${process.argv[1]}`) { const s = await start(); console.log('Support server:', s.url + '/melt/health'); setInterval(() => s.app.chores().catch(() => {}), 60000); }
