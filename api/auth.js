import { J, body, clean, cookie, del, enter, fail, ip, join, json, limit, logAt, photoAt, read, safe, update, userAt, who, CITY, mark } from './_lib/core.js';
export const GET = safe(async (req) => { const u = who(req), l = await read(logAt(u.uid)); if (!l) return J({ error: 'login' }, 401, cookie(req)); return J({ nick: u.nick, best: l.v.best || 0, count: l.v.items.length }); });
export const POST = safe(async (req) => {
  const b = await json(req);
  if (b.act === 'join') { limit('j' + ip(req), 60, 36e5); const u = await join(b.nick, b.pass); return J({ nick: u.nick }, 200, cookie(req, u)); }
  if (b.act === 'in') { limit('i' + ip(req), 30, 6e5); limit('n' + clean(b.nick).toLowerCase(), 10, 6e5); const u = await enter(b.nick, b.pass); return J({ nick: u.nick }, 200, cookie(req, u)); }
  if (b.act === 'out') return J({ ok: 1 }, 200, cookie(req));
  if (b.act === 'best') { const u = who(req); await update(logAt(u.uid), (l) => { l.best = Math.max(l.best || 0, Math.min(10, Math.max(0, Math.round(+b.n) || 0))); }); return J({ ok: 1 }); }
  if (b.act === 'drop') { const s = who(req); limit('d' + s.uid, 10, 6e5); const u = await enter(s.nick, b.pass); if (u.uid !== s.uid) fail('login', 401); const l = await read(logAt(u.uid)), m = mark(u.uid); if (l?.v.items.some((r) => r.pub)) await update(CITY, (c) => { c.items = c.items.filter((x) => x.o !== m); }, { items: [] }); await del([...(l?.v.items || []).map((r) => photoAt(u.uid, r.id)), logAt(u.uid), userAt(u.nick)]); return J({ ok: 1 }, 200, cookie(req)); }
  fail('act');
});
