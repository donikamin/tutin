// Журнал человека: список записей и пометки об удалённых.
import { J, CITY, ID, del, fail, json, limit, logAt, mark, photoAt, pin, read, record, safe, update, who } from './_lib/core.js';
const level = (r) => ((r.fix || (Math.max(...r.p) >= .6 && r.p[0] === Math.max(...r.p) ? 'smoke' : '')) === 'smoke' && !r.d.bad && !r.d.lighter ? r.d.grade : null);
export const GET = safe(async (req) => { const u = who(req), l = await read(logAt(u.uid)); if (!l) fail('login', 401); return J(l.v); });
export const POST = safe(async (req) => {
  const u = who(req); limit('l' + u.uid, 120, 6e5); const b = await json(req), put = (Array.isArray(b.items) ? b.items : []).slice(0, 300).map(record), gone = (Array.isArray(b.gone) ? b.gone : []).filter((x) => ID.test(x)).slice(0, 300); let city = false;
  const v = await update(logAt(u.uid), (l) => {
    city = false; for (const r of put) { if (l.gone.includes(r.id)) continue; const i = l.items.findIndex((x) => x.id === r.id); if (i < 0) { if (l.items.length >= 300) fail('full', 409); l.items.push(r); city ||= r.pub; } else if (r.rev >= l.items[i].rev) { city ||= r.pub || l.items[i].pub; l.items[i] = r; } }
    for (const id of gone) { const i = l.items.findIndex((x) => x.id === id); if (i >= 0) { city ||= l.items[i].pub; l.items.splice(i, 1); } if (!l.gone.includes(id)) l.gone.push(id); } l.gone = l.gone.slice(-1000);
  });
  if (gone.length) await del(gone.map((id) => photoAt(u.uid, id)));
  // На общую карту уходят только место, время, ступень и ветер. Без имени, фото и текста.
  if (city) { const o = mark(u.uid), mine = v.items.filter((r) => r.pub).slice(-50).map((r) => ({ id: pin(u.uid, r.id), o, lat: +r.lat.toFixed(4), lng: +r.lng.toFixed(4), at: r.at, g: level(r), w: r.wind && { speed: r.wind.speed, from: r.wind.from } })); await update(CITY, (c) => { c.items = [...c.items.filter((x) => x.o !== o), ...mine].sort((a, b) => a.at - b.at).slice(-2000); }, { items: [] }); }
  return J(v);
});
