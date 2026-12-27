// Фото видит только хозяин.
import { ID, J, body, fail, get, limit, logAt, photoAt, put, read, safe, who } from './_lib/core.js';
const id = (req) => { const v = new URL(req.url).searchParams.get('id'); return ID.test(v) ? v : fail('id'); };
export const GET = safe(async (req) => { const u = who(req), r = await get(photoAt(u.uid, id(req))); if (!r) fail('none', 404); return new Response(r.data, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } }); });
export const PUT = safe(async (req) => { const u = who(req), k = id(req); limit('p' + u.uid, 100, 36e5); const b = await body(req, 15e5); if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) fail('type', 415); const l = await read(logAt(u.uid)); if (!l) fail('login', 401); if (l.v.items.length >= 300) fail('full', 409); await put(photoAt(u.uid, k), b, { type: 'image/jpeg' }); return J({ ok: 1 }); });
