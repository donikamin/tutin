// Общая часть сервера: хранилище, вход, ограничения.
import { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const kdf = promisify(scrypt), CLOUD = !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
export const J = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
export const fail = (code, status = 400) => { throw Object.assign(new Error(code), { code, status }); };
const secret = () => process.env.TUTIN_SECRET || (process.env.VERCEL ? fail('setup', 500) : 'local-dev-only');
export const mac = (s) => createHmac('sha256', secret()).update(s).digest('base64url');

/* ---------- Хранилище: Vercel Blob в сети, папка .data на компьютере ---------- */
const blob = CLOUD ? await import('@vercel/blob') : null, fs = CLOUD ? null : await import('node:fs/promises');
const file = (p) => `${process.env.TUTIN_DATA || '.data'}/${p}`, tag = (b) => createHash('sha1').update(b).digest('hex');
export async function get(p) {
  if (!CLOUD) { const data = await fs.readFile(file(p)).catch(() => null); return data && { data, etag: tag(data) }; }
  const r = await blob.get(p, { access: 'private', useCache: false }); if (!r || r.statusCode !== 200) return null;
  return { data: Buffer.from(await new Response(r.stream).arrayBuffer()), etag: r.blob.etag.replace(/^W\//, '') }; // сжатый ответ приходит со слабой меткой W/, для ifMatch нужна обычная
}
// once: только если файла ещё нет; etag: только если его никто не успел поменять
let line = Promise.resolve(); // на компьютере пишем по очереди
export const put = (...a) => { if (CLOUD) return save(...a); const r = line.then(() => save(...a)); line = r.catch(() => {}); return r; };
async function save(p, data, { type = 'application/json', once = false, etag } = {}) {
  if (!CLOUD) { await fs.mkdir(file(p).replace(/\/[^/]+$/, ''), { recursive: true }); if (etag) { const o = await get(p); if (o?.etag !== etag) fail('stale', 409); } return fs.writeFile(file(p), data, { flag: once ? 'wx' : 'w' }).catch((e) => { if (e.code === 'EEXIST') fail('exists', 409); throw e; }); }
  try { await blob.put(p, data, { access: 'private', contentType: type, addRandomSuffix: false, allowOverwrite: !once, cacheControlMaxAge: 60, ...(etag ? { ifMatch: etag } : {}) }); } catch (e) { if (e instanceof blob.BlobPreconditionFailedError) fail('stale', 409); if (once && /already exists/i.test(e.message)) fail('exists', 409); throw e; }
}
export const del = (l) => { l = [l].flat(); if (!l.length) return; return CLOUD ? blob.del(l) : Promise.all(l.map((p) => fs.rm(file(p), { force: true }))); };
export async function read(p) { const r = await get(p); return r && { v: JSON.parse(r.data), etag: r.etag }; }
const rows = new Map(); // правки одного файла идут по очереди, а между серверами спорит etag
export function update(p, fn, first) { const r = (rows.get(p) || Promise.resolve()).then(() => change(p, fn, first)); const q = r.catch(() => {}).then(() => { if (rows.get(p) === q) rows.delete(p); }); rows.set(p, q); return r; }
async function change(p, fn, first) { for (let i = 0; i < 8; i++) { const o = await read(p); if (!o && !first) fail('login', 401); const v = o ? o.v : structuredClone(first), res = await fn(v); try { await put(p, JSON.stringify(v), o ? { etag: o.etag } : { once: true }); return res ?? v; } catch (e) { if (!['stale', 'exists'].includes(e.code)) throw e; await new Promise((q) => setTimeout(q, 60 + Math.random() * 200 * (i + 1))); } } fail('busy', 503); }

/* ---------- Вход ---------- */
export const clean = (n) => String(n ?? '').normalize('NFKC').trim(), userAt = (n) => `u/${createHash('sha256').update(clean(n).toLowerCase()).digest('hex')}.json`, logAt = (u) => `l/${u}.json`, photoAt = (u, id) => `p/${u}/${id}.jpg`;
const hash = async (pw, salt) => (await kdf(String(pw).normalize('NFKC'), salt, 32)).toString('hex');
const okNick = (n) => /^[\p{L}\p{N}_.-]{3,20}$/u.test(n);
export async function join(nick, pw) { nick = clean(nick); if (!okNick(nick)) fail('nick'); if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) fail('pass'); const salt = randomBytes(16).toString('hex'), uid = randomUUID(); try { await put(userAt(nick), JSON.stringify({ uid, nick, salt, hash: await hash(pw, salt), made: Date.now() }), { once: true }); } catch (e) { if (e.code === 'exists') fail('taken', 409); throw e; } await put(logAt(uid), JSON.stringify({ items: [], gone: [], best: 0 }), { once: true }); return { uid, nick }; }
export async function enter(nick, pw) { nick = clean(nick); const u = okNick(nick) && typeof pw === 'string' && pw.length <= 200 ? (await read(userAt(nick)))?.v : null, h = await hash(u ? pw : 'x', u?.salt || 'x'); if (!u || !timingSafeEqual(Buffer.from(h), Buffer.from(u.hash))) fail('wrong', 401); return u; }
const LIFE = 60 * 864e5, name = 'tutin';
export function cookie(req, u) { const v = u ? Buffer.from(JSON.stringify({ u: u.uid, n: u.nick, x: Date.now() + LIFE })).toString('base64url') : '', https = new URL(req.url).protocol === 'https:' || process.env.VERCEL; return { 'set-cookie': `${name}=${u ? `${v}.${mac('s' + v)}` : ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${u ? LIFE / 1000 : 0}${https ? '; Secure' : ''}` }; }
export function who(req) { const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)tutin=([\w-]+)\.([\w-]+)/); if (!m) fail('login', 401); const a = Buffer.from(mac('s' + m[1])), b = Buffer.from(m[2]); if (a.length !== b.length || !timingSafeEqual(a, b)) fail('login', 401); const s = JSON.parse(Buffer.from(m[1], 'base64url')); if (s.x < Date.now()) fail('login', 401); return { uid: s.u, nick: s.n }; }

/* ---------- Защита ---------- */
const hits = new Map(); export const ip = (req) => req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'local';
export function limit(key, n, ms) { const now = Date.now(); if (hits.size > 5000) hits.clear(); const l = (hits.get(key) || []).filter((t) => now - t < ms); if (l.length >= n) fail('slow', 429); l.push(now); hits.set(key, l); }
export async function body(req, max = 3e5) { if (+req.headers.get('content-length') > max) fail('big', 413); const b = Buffer.from(await req.arrayBuffer()); if (b.length > max) fail('big', 413); return b; }
export const json = async (req) => { if (!/^application\/json/.test(req.headers.get('content-type') || '')) fail('type', 415); try { return JSON.parse(await body(req)); } catch (e) { if (e.code) throw e; fail('json'); } };
export const safe = (f) => async (req) => { try { const o = req.headers.get('origin'); if (req.method !== 'GET' && o && new URL(o).host !== (req.headers.get('x-forwarded-host') || req.headers.get('host'))) fail('origin', 403); return await f(req); } catch (e) { if (!e.status) console.error(e); return J({ error: e.code && e.status ? e.code : 'server' }, e.status || 500); } };

/* ---------- Запись журнала ---------- */
export const ID = /^\d{10,17}$/; const num = (v, a, b, d = null) => (typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b ? v : d), str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const spot = (o) => ({ x: num(o?.x, 0, 1, .5), y: num(o?.y, 0, 1, .5) });
export function record(r) {
  if (!r || !ID.test(r.id)) fail('id'); const lat = num(r.lat, -90, 90), lng = num(r.lng, -180, 180), at = num(r.at, 0, 4e12); if (lat == null || lng == null || at == null) fail('place');
  const p = Array.isArray(r.p) && r.p.length === 3 ? r.p.map((v) => num(v, 0, 1, 0)) : [0, 0, 0], d = r.d || {}, w = r.wind;
  return { id: r.id, rev: num(r.rev, 0, 4e12, 0), at, lat, lng, note: str(r.note, 140), p, fix: ['smoke', 'steam', 'clear'].includes(r.fix) ? r.fix : null, pts: { smoke: spot(r.pts?.smoke), sky: spot(r.pts?.sky) }, d: d.bad ? { bad: 'dark' } : { op: num(d.op, 0, 1, 0), grade: num(d.grade, 0, 5, 0), lighter: !!d.lighter }, wind: w ? { speed: num(w.speed, 0, 150, 0), from: num(w.from, 0, 360, 0), pm: num(w.pm, 0, 5000) } : null, text: Object.fromEntries(['ru', 'kk', 'en'].filter((l) => typeof r.text?.[l] === 'string').map((l) => [l, str(r.text[l], 4000)])), pub: !!r.pub };
}
export const CITY = 'city.json', mark = (uid) => mac('o' + uid).slice(0, 20), pin = (uid, id) => mac(`c${uid}/${id}`).slice(0, 16);
