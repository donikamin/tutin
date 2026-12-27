// Аккаунт и синхронизация журнала. Без входа ничего не отправляет.
import * as store from './store.js';
export const me = () => localStorage.tutinMe || '';
const gone = () => JSON.parse(localStorage.tutinGone || '[]'), setGone = (l) => { l.length ? (localStorage.tutinGone = JSON.stringify(l)) : localStorage.removeItem('tutinGone'); };
async function call(path, opt = {}) { let r; try { r = await fetch('api/' + path, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(25000), ...opt }); } catch { throw Object.assign(new Error('net'), { code: 'net' }); } if (r.ok) return r; const code = (await r.json().catch(() => ({}))).error || 'net'; if (r.status === 401 && code === 'login') localStorage.removeItem('tutinMe'); throw Object.assign(new Error(code), { code }); }
const post = (path, data) => call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }).then((r) => r.json());
export async function login(act, nick, pass) { const r = await post('auth', { act, nick, pass }); localStorage.tutinMe = r.nick; setGone([]); return r; }
export async function drop(pass) { await post('auth', { act: 'drop', pass }); localStorage.removeItem('tutinMe'); setGone([]); for (const r of await store.all()) if (r.up || r.pub) await store.put({ ...r, up: false, pub: false }); }
export async function logout(ask) { try { await sync(); } catch { /* останется на устройстве */ } const l = await store.all(); if (l.some((r) => !r.up) && !ask()) return false; await post('auth', { act: 'out' }); for (const r of l) if (r.up) await store.del(r.id); localStorage.removeItem('tutinMe'); setGone([]); return true; }
export async function remove(id) { await store.del(id); if (me()) setGone([...gone(), id]); }
export const best = (n) => { if (n > (+localStorage.tutinBest || 0)) localStorage.tutinBest = n; if (me()) post('auth', { act: 'best', n }).catch(() => {}); };
export const city = () => call('city').then((r) => r.json()).then((r) => r.items);
const meta = ({ blob, up, ...r }) => r;
let busy = null, again = false; export const state = { now: '', on: null }; const tell = (s) => { state.now = s; state.on?.(s); };
export function sync() { if (!me()) return Promise.resolve(0); if (busy) { again = true; return busy; } tell('sync'); busy = run().then((n) => { tell('synced'); return n; }, (e) => { tell(e.code === 'full' ? 'full' : 'syncNo'); throw e; }).finally(() => { busy = null; if (again) { again = false; sync().catch(() => {}); } }); return busy; }
async function run() {
  const r = await (await call('log')).json(), l = await store.all(), pend = gone(), push = [], R = new Map(r.items.map((x) => [x.id, x])), dead = new Set(r.gone); let changed = 0; if (r.best > (+localStorage.tutinBest || 0)) localStorage.tutinBest = r.best;
  for (const x of l) { const y = R.get(x.id); if (dead.has(x.id)) { await store.del(x.id); changed++; } else if (!y) { await call('photo?id=' + x.id, { method: 'PUT', headers: { 'content-type': 'image/jpeg' }, body: x.blob }); push.push(x); } else if ((x.rev || 0) > y.rev) push.push(x); else if (y.rev > (x.rev || 0) || !x.up) { await store.put({ ...y, blob: x.blob, up: true }); changed++; } }
  const have = new Set(l.map((x) => x.id)), miss = r.items.filter((y) => !have.has(y.id) && !pend.includes(y.id));
  for (let i = 0; i < miss.length; i += 4) await Promise.all(miss.slice(i, i + 4).map(async (y) => { const blob = await (await call('photo?id=' + y.id)).blob(); await store.put({ ...y, blob: new Blob([blob], { type: 'image/jpeg' }), up: true }); changed++; }));
  if (push.length || pend.length) { await post('log', { items: push.map(meta), gone: pend }); setGone(gone().filter((x) => !pend.includes(x))); const cur = new Map((await store.all()).map((x) => [x.id, x])); for (const x of push) { const c = cur.get(x.id); if (c && (c.rev || 0) === (x.rev || 0)) await store.put({ ...c, up: true }); } }
  return changed;
}
