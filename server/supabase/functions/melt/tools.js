// Small things that need no database. Only what every JavaScript place has: Supabase (Deno), Node and the browser.
const bytes = new TextEncoder();
export const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const random = n => crypto.getRandomValues(new Uint8Array(n));
export const newKey = () => b64(random(32));
export const sha = async s => b64(await crypto.subtle.digest('SHA-256', bytes.encode(s)));

// The number of a family: easy to read aloud, without letters that look alike.
export function familyCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ', D = '23456789'; let s = '';
  random(8).forEach((v, i) => { s += i < 4 ? L[v % L.length] : D[v % D.length]; if (i === 3) s += '-'; }); return s;
}
export function sixDigits() { let n; do { n = new DataView(random(4).buffer).getUint32(0); } while (n >= 4294e6); return String(n % 1e6).padStart(6, '0'); }

// Equal in the same time, whatever the difference.
export function same(a, b) { a = bytes.encode(a); b = bytes.encode(b); let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a[i] ^ (b[i % (b.length || 1)] ?? 0); return d === 0; }

// Passwords.
const ROUNDS = 600000;
const derive = async (pass, salt, rounds) => b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, await crypto.subtle.importKey('raw', bytes.encode(pass), 'PBKDF2', false, ['deriveBits']), 256));
export async function hashPass(pass) { const salt = random(16); return `${ROUNDS}.${b64(salt)}.${await derive(pass, salt, ROUNDS)}`; }
export async function checkPass(pass, kept) { const [rounds, salt, hash] = kept.split('.'); return same(await derive(pass, unb64(salt), +rounds), hash); }

// Six digits from a phone app (RFC 6238).
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const newOtp = () => [...random(32)].map(v => B32[v % 32]).join('');
function unb32(s) { const out = []; let v = 0, n = 0; for (const c of s) { v = v << 5 | B32.indexOf(c); n += 5; if (n >= 8) { out.push(v >>> n - 8 & 255); n -= 8; } } return new Uint8Array(out); }
export async function otpAt(secret, step) {
  const msg = new DataView(new ArrayBuffer(8)); msg.setUint32(0, Math.floor(step / 2 ** 32)); msg.setUint32(4, step >>> 0);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', unb32(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']), msg.buffer)), o = h[19] & 15;
  return String(((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1e6).padStart(6, '0');
}
// The step that fits, or 0. A code works once: steps up to `last` are spent.
export async function otpStep(secret, code, last = 0, now = Date.now()) { const at = Math.floor(now / 30000); for (const s of [at, at - 1, at + 1]) if (s > last && same(await otpAt(secret, s), String(code))) return s; return 0; }
