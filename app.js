import { door, doorHTML, wipe } from './door.js';
import * as L from './vendor/leaflet-src.esm.js';
import { NAME, A, LANGS, lang, setLang, loc } from './words.js';
import { look, warm, progress, shrink } from './brain.js';
import { darkness, guess } from './plume.js';
import { exif } from './exif.js';
import { air, ahead } from './air.js';
import * as store from './store.js';
import * as cloud from './cloud.js';
import { B } from './words2.js';
import { eyes } from './eyes.js';
import { slash } from './slash.js';
import { live } from './live.js';
import { deck } from './deck.js';
import { story } from './story.js';
import { airView } from './airview.js';
import { C } from './words3.js';
import { video, duty } from './scan.js';
import { windView } from './wind.js';
import { cases } from './case.js';

const $ = (s, r = document) => r.querySelector(s), v = $('#v'), ALL = Object.fromEntries(Object.keys(A).map((l) => [l, { ...A[l], ...B[l], ...C[l] }])), t = () => ALL[lang()], esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const I = { cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/>', pic: '<path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/><circle cx="15.500" cy="9" r="1.300"/>', map: '<path d="M9 5 4 7v12l5-2 6 2 5-2V5l-5 2zM9 5v12M15 7v12"/>', log: '<path d="M6 4h12v16H6zM9 9h6M9 13h6"/>', pin: '<path d="M12 21c4-5 6-8 6-11a6 6 0 0 0-12 0c0 3 2 6 6 11z"/><circle cx="12" cy="10" r="2"/>', wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3"/>' }, ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`; Object.assign(I, { air: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3"/>', game: '<rect x="4" y="6" width="11" height="14" rx="2"/><path d="m9 4 10 2.500-2.600 11"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>', up: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>', stack: '<path d="M9 21l1-12h4l1 12zM12 6c0-2 3-1 3-3M9.500 14h5"/>', house: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>' });
let cur = null, map = null, run = 0, examples = [], halt = null, dirty = false, everyone = false;
const toast = (s) => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
const when = (at) => new Intl.DateTimeFormat(loc[lang()], { dateStyle: 'long', timeStyle: 'short' }).format(at);
const cls = (r) => r.fix || (Math.max(...r.p) < .6 ? 'unsure' : ['smoke', 'steam', 'clear'][r.p.indexOf(Math.max(...r.p))]);
const level = (r) => (cls(r) === 'smoke' && r.d && !r.d.bad && !r.d.lighter ? r.d.grade : null);
const windText = (r) => { const w = r.wind; if (!w) return ''; return t().windOut(w.speed.toLocaleString(loc[lang()], { maximumFractionDigits: 1 }), t().dirs[Math.round(((w.from + 180) % 360) / 45) % 8], w.pm == null ? null : Math.round(w.pm)); };
const draw = (blob) => createImageBitmap(blob, { imageOrientation: 'from-image' });

/* ---------- Каркас ---------- */
function frame() {
  document.documentElement.lang = lang(); $('header .brand').textContent = NAME(); const h = location.hash.split('/')[1] || 'shot';
  $('.langs').innerHTML = LANGS.map(([k, n]) => `<button data-l="${k}" lang="${k}" aria-pressed="${k === lang()}">${n}</button>`).join('');
  $('#tabs').innerHTML = [['shot', 'cam'], ['map', 'map'], ['air', 'air'], ['game', 'game'], ['log', 'log']].map(([r, i], n) => `<a href="#/${r}" ${h === r || (['result', 'live', 'inbox', 'example', 'video', 'duty'].includes(h) && !n) || (h === 'wind' && n === 1) || (['letter', 'case'].includes(h) && n === 4) ? 'aria-current="page"' : ''}>${ico(i)}<span>${t().tabs[n]}</span></a>`).join('');
}
$('.langs').onclick = (e) => { const l = e.target.dataset.l; if (l) { setLang(l); route().then(() => { if (document.activeElement === document.body) $(`[data-l=${l}]`).focus(); }); } };
async function route(e) {
  const [, h = 'shot', id] = location.hash.split('/'); halt?.(); halt = null; v.onclick = null; bye(); map = null; frame(); run++; if (e && !id) { const n = { shot: 0, map: 1, air: 2, game: 3, log: 4 }[h]; wipe(h, n == null ? '' : t().tabs[n]); } if (dirty) { dirty = false; cloud.sync().catch(() => {}); }
  if (h === 'result' && !cur) return location.replace('#/shot');
  await ({ map: vMap, log: vLog, letter: () => vLetter(id), result: vResult, example: () => example(+id), live: vLive, air: vAir, game: vGame, inbox, video: () => { halt = video(v, t(), ico, start); }, duty: () => { halt = duty(v, t(), ico, loc[lang()], start); }, wind: vWind, case: () => vCase(id) }[h] || vShot)();
  if (e) { scrollTo(0, 0); v.focus({ preventScroll: true }); }
}
addEventListener('hashchange', (e) => { if (!location.hash.startsWith('#/letter')) $('#toast').classList.remove('on'); route(e); });

/* ---------- Снять ---------- */
function vShot() {
  const L1 = t(); v.className = 'shot'; v.innerHTML = `${doorHTML(`<h1>${L1.shotH}</h1><p>${L1.shotP}</p><div class="acts"><label class="btn">${ico('cam')}${L1.cam}<input type="file" accept="image/*" capture="environment"></label><label class="btn two">${ico('pic')}${L1.pick}<input type="file" accept="image/*"></label><a class="btn sun" href="#/live">${ico('eye')}${L1.live}</a></div><p class="priv">${L1.privacy}</p>`)}
  <ul class="kit">${[['video', 'examples/3d8add9759', '60% 40%', 'cover', '#cf4310', '#fff'], ['duty', 'img/s2', '86% 0', 'cover', '#ffc83d', '#17222b'], ['wind', 'img/pan', '4% 0', 'auto 150%', '#2c6e49', '#fff']].map(([h, im, p, z, c, f], i) => `<li><a href="#/${h}" style="--i:url(${im}.webp);--p:${p};--z:${z};--c:${c};--f:${f}"><h2>${L1.kit[i][0]}</h2><p>${L1.kit[i][1]}</p></a></li>`).join('')}</ul>
  <div class="exs"><h2>${L1.ex}</h2><ul>${examples.map((x, i) => `<li><a href="#/example/${i}"><img src="examples/${x.id}.webp" alt="${L1.demo} ${i + 1}" loading="lazy"></a></li>`).join('')}</ul></div>`;
  v.querySelectorAll('input').forEach((i) => { i.onchange = () => i.files[0] && start(i.files[0]); }); halt = door(v.querySelector('.door'));
}
// фото, выбранное на главной странице
async function inbox() { const me = run, no = () => { if (me === run) location.replace('#/shot'); }; try { const c = await caches.open('inbox'), r = await c.match('inbox'); if (!r) return no(); const b = await r.blob(), f = new File([b], 'photo', { type: b.type, lastModified: +r.headers.get('x-at') || Date.now() }); await c.delete('inbox'); if (me === run) await start(f); } catch { no(); } }
async function vLive() { const me = run, stop = await live(v, t(), ico, (b) => start(new File([b], 'live.jpg', { type: 'image/jpeg' }))); if (me === run) halt = stop; else stop(); }
async function example(i) { const x = examples[i]; if (!x) return location.replace('#/shot'); const me = run; let b; try { const q = await fetch(`examples/${x.id}.webp`); if (!q.ok) throw 0; b = await q.blob(); } catch { if (me === run) { toast(t().badFile); location.replace('#/shot'); } return; } if (me === run) await start(b, x); }
async function start(file, demo) {
  const me = run;
  let bm; try { bm = await draw(file); } catch { toast(t().badFile); return location.hash !== '#/shot' && location.replace('#/shot'); }
  const k = Math.min(1, 1280 / Math.max(bm.width, bm.height)), c = shrink(bm, Math.round(bm.width * k), Math.round(bm.height * k)), meta = demo ? {} : await exif(file), jpg = await new Promise((r) => c.toBlob(r, 'image/jpeg', .85)); if (me !== run) return;
  if (cur) URL.revokeObjectURL(cur.src);
  cur = { id: Date.now() + '', at: meta.at || (!demo && file.lastModified) || Date.now(), lat: meta.lat, lng: meta.lng, fromPhoto: meta.lat != null, demo, note: '', c, w: c.width, h: c.height, src: URL.createObjectURL(jpg) };
  if (location.hash === '#/result') route(); else demo ? location.replace('#/result') : ((/inbox|live|example/.test(location.hash) ? location.replace('#/result') : (location.hash = '#/result')));
}

/* ---------- Ответ ---------- */
async function vResult() {
  const me = run, r = cur, T = t(); v.className = 'result';
  v.innerHTML = `<div class="photo" style="--w:${r.w};--h:${r.h}"><img src="${r.src}" alt=""><div class="scan"></div></div><div class="panel" aria-live="polite"><div class="load"><h1>${T.thinking}</h1><p hidden>${T.once}</p><progress max="1" hidden></progress></div></div>`;
  if (!r.p) {
    const pr = $('progress'), p = $('.load p'); progress.on = (x) => { if (!pr.isConnected) return; if (x < 1) { pr.hidden = p.hidden = false; $('.load h1').textContent = T.loading; } else { $('.load h1').textContent = T.thinking; } pr.value = x; };
    try { const o = await look(r.c); r.p = o.p; r.im = r.c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, r.w, r.h); r.heat = o.heat; r.pts = guess(r.im, o.heat); } catch (e) { console.error(e); if (me !== run) return; $('.panel').innerHTML = `<h1>${T.failH}</h1><p>${T.failP}</p><button class="btn">${T.retry}</button>`; $('.scan').remove(); $('.panel button').onclick = route; return; }
  }
  if (me !== run) return; $('.scan').remove(); answer();
}
function answer() {
  const r = cur, T = t(), k = cls(r), top = Math.max(...r.p); r.d = darkness(r.im, r.pts.smoke, r.pts.sky);
  $('.panel').innerHTML = `<div class="ans ${k}"><h1>${k === 'unsure' ? T.unsure : T.cls[k]}</h1>${k === 'unsure' || r.fix ? '' : `<p class="sure">${Math.round(top * 100)}% ${T.sure}</p>`}</div><div class="dk" ${k === 'smoke' ? '' : 'hidden'}></div><p class="why">${T.why[k]}</p>
  <div class="acts tools"><button class="btn two" data-a="see" aria-pressed="false">${ico('eye')}<span>${T.eyes}</span></button><button class="btn two" data-a="card">${ico('up')}${T.story}</button></div>
  <fieldset><legend>${k === 'unsure' ? T.why.unsure : T.fix}</legend>${['smoke', 'steam', 'clear'].map((c) => `<button data-c="${c}" aria-pressed="${c === k}">${T.opts[c]}</button>`).join('')}</fieldset>
  <div class="more" ${k === 'smoke' ? '' : 'hidden'}>${r.demo ? `<p class="demo"><b>${T.demo}.</b> ${T.demoNo}</p><p class="cr">${T.credit}: <a href="${esc(r.demo.page)}" target="_blank" rel="noopener">${esc(r.demo.artist)}</a>, ${esc(r.demo.lic)}</p>` : `
  <h2>${T.where}</h2><div class="geo"><button class="btn two" data-a="here">${ico('pin')}${T.here}</button><span>${r.fromPhoto ? T.found : T.tap}</span></div><div id="map" class="pick"></div>
  <label>${T.when}<input type="datetime-local" id="at"></label><label>${T.note}<input id="note" maxlength="140" placeholder="${T.noteP}"></label>
  <div class="wd"><button class="btn two" data-a="wind">${ico('wind')}${T.wind}</button><p>${T.windP}</p></div>${cloud.me() ? `<label class="chk"><input type="checkbox" id="pub"><span>${T.pub}<small>${T.pubP}</small></span></label>` : ''}<button class="btn big" data-a="save">${T.save}</button>`}</div><a class="again" href="#/shot">${T.again}</a>`;
  dark(); marks(); $('.panel').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { r.fix = b.dataset.c; bye(); map = null; $('.photo .slash')?.remove(); answer(); $(`[data-c=${r.fix}]`).focus({ preventScroll: true }); } else ({ here, wind, save, see, card: () => share(r) })[b.dataset.a]?.(b); };
  if (k === 'smoke' && !r.demo) form();
}
function see(b) { const r = cur, T = t(), ph = $('.photo'), old = $('.slash', ph), on = !old; b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? T.eyesOff : T.eyes; ph.classList.toggle('seen', on); if (old) return old.remove(); const im = new Image(), d = document.createElement('div'); im.src = r.src; im.alt = ''; ph.append(d); slash(d, { a: im, b: eyes(r.c, r.heat, r.w, r.h), la: T.photo, lb: T.net, label: T.edge }).sweep(); ph.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
async function share(r) { const T = t(), k = cls(r), g = level(r), blob = r.blob || await new Promise((q) => r.c.toBlob(q, 'image/jpeg', .9)); try { const b = await story({ blob, title: k === 'unsure' ? '?' : T.opts[k], grade: g, sub: g == null ? T.cls[k] || T.unsure : `${T.gr(g)}. ${T.grade[g]}`, date: new Intl.DateTimeFormat(loc[lang()], { dateStyle: 'long' }).format(r.at), color: { smoke: '#b23a22', steam: '#2b86dd', clear: '#2c6e49', unsure: '#17222b' }[k] }), f = new File([b], 'tutin.png', { type: 'image/png' }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'tutin.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast(T.storyOk); } catch (e) { if (e.name !== 'AbortError') { console.error(e); toast(T.failP); } } }
function dark() { const r = cur, T = t(), d = r.d, box = $('.dk'); if (!box) return; box.innerHTML = d.bad || d.lighter ? `<p>${d.bad ? T.dark : T.lighter}</p>` : `<div class="lv" aria-hidden="true">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= d.grade ? 'on' : ''}" style="--n:${n}"></i>`).join('')}</div><p class="g">${T.gr(`<strong>${d.grade}</strong>`)}. ${T.grade[d.grade]}</p><p>${T.op(Math.round(d.op * 100))}</p>`; }
function marks() {
  const r = cur, T = t(), ph = $('.photo'); ph.querySelectorAll('.mk').forEach((m) => m.remove()); $('.drag')?.remove(); if (cls(r) !== 'smoke') return;
  for (const k of ['smoke', 'sky']) {
    const b = document.createElement('button'); b.className = 'mk ' + k; b.innerHTML = `<span>${k === 'smoke' ? T.mSmoke : T.mSky}</span>`; const set = () => { b.style.left = r.pts[k].x * 100 + '%'; b.style.top = r.pts[k].y * 100 + '%'; }, move = (x, y) => { r.pts[k] = { x: Math.min(.98, Math.max(.02, x)), y: Math.min(.98, Math.max(.02, y)) }; set(); r.d = darkness(r.im, r.pts.smoke, r.pts.sky); dark(); };
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); b.classList.add('hold'); }; b.onpointermove = (e) => { if (!b.classList.contains('hold')) return; const q = ph.getBoundingClientRect(); move((e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height); }; b.onpointerup = b.onpointercancel = () => b.classList.remove('hold');
    b.onkeydown = (e) => { const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (s) { e.preventDefault(); move(r.pts[k].x + s[0] * .02, r.pts[k].y + s[1] * .02); } }; set(); ph.append(b);
  }
  ph.insertAdjacentHTML('beforeend', `<p class="drag">${T.drag}</p>`);
}

/* ---------- Место, время, ветер ---------- */
const HOME = [52.287, 76.967], tiles = (m) => { L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m); m.attributionControl.setPrefix(''); return m; };
const dot = (r) => L.divIcon({ className: 'dot', html: `<b style="--g:${level(r) ?? 0}">${level(r) ?? ''}</b>`, iconSize: [38, 38] });
function form() {
  const r = cur; map = tiles(L.map('map', { scrollWheelZoom: false }).setView(r.lat != null ? [r.lat, r.lng] : HOME, r.lat != null ? 14 : 11)); map.pin = null; if (r.lat != null) pin(); map.on('click', (e) => { r.lat = e.latlng.lat; r.lng = e.latlng.wrap().lng; pin(); clearWind(); });
  map.on('keypress', (e) => { if (e.originalEvent.key !== 'Enter' || e.originalEvent.target !== map.getContainer()) return; const c = map.getCenter().wrap(); r.lat = c.lat; r.lng = c.lng; pin(); clearWind(); });
  const at = $('#at'), d = new Date(r.at - new Date(r.at).getTimezoneOffset() * 6e4); at.value = d.toISOString().slice(0, 16); at.onchange = () => { const x = new Date(at.value).getTime(); if (x) { r.at = x; clearWind(); } }; if ($('#pub')) { $('#pub').checked = !!r.pub; $('#pub').onchange = (e) => { r.pub = e.target.checked; }; } $('#note').value = r.note; $('#note').oninput = (e) => { r.note = e.target.value; }; if (r.wind) showWind(windText(r));
}
const clearWind = () => { cur.wind = null; const p = $('.wd p'); if (p) p.textContent = t().windP; }, showWind = (s) => { $('.wd p').textContent = s; };
function pin() { const r = cur, ll = [r.lat, r.lng]; if (map.pin) map.pin.setLatLng(ll); else { map.pin = L.marker(ll, { icon: dot(r), draggable: true }).addTo(map); map.pin.on('dragend', () => { const q = map.pin.getLatLng(); r.lat = q.lat; r.lng = q.lng; clearWind(); }); } }
function here(b) { const me = run; b.disabled = true; const no = () => { b.disabled = false; toast(t().geoNo); }; if (!navigator.geolocation) return no(); navigator.geolocation.getCurrentPosition(({ coords: c }) => { b.disabled = false; if (me !== run || !map) return; cur.lat = c.latitude; cur.lng = c.longitude; pin(); clearWind(); map.setView([cur.lat, cur.lng], 15); }, no, { enableHighAccuracy: true, timeout: 12000 }); }
async function wind(b) { const r = cur, me = run; if (r.lat == null) return toast(t().needPlace); b.disabled = true; const k = [r.lat, r.lng, r.at] + '', old = () => me !== run || k !== [r.lat, r.lng, r.at] + ''; try { const w = await air(r.lat, r.lng, r.at); if (old()) { b.disabled = false; return; } r.wind = w; showWind(w ? windText(r) : t().windOld); } catch { if (!old()) showWind(t().windNo); } b.disabled = false; }
async function save(b) {
  const r = cur; if (r.lat == null) { $('#map').scrollIntoView({ block: 'center', behavior: 'smooth' }); return toast(t().needPlace); } b.disabled = true;
  try { const blob = await new Promise((q) => r.c.toBlob(q, 'image/jpeg', .85)); const { id, at, lat, lng, note, p, fix, pts, d, wind: w } = r; await store.put({ id, rev: Date.now(), at, lat, lng, note, p, fix, pts, d, wind: w, pub: !!r.pub, blob }); toast(t().saved); cloud.sync().catch(() => {}); cur = null; location.hash = '#/letter/' + id; } catch (e) { console.error(e); b.disabled = false; toast(t().saveNo); }
}

/* ---------- Карта и журнал ---------- */
async function vMap() {
  const me = run, T = t(), l = everyone ? await cloud.city().catch(() => null) : await store.all(); if (me !== run) return; v.className = 'mapv';
  v.innerHTML = `<div class="hd"><h1>${everyone ? T.tabs[1] : T.mapH}</h1><div class="seg" role="group"><button data-w="0" aria-pressed="${!everyone}">${T.mine}</button><button data-w="1" aria-pressed="${everyone}">${T.all}</button></div><a class="btn sun" href="#/wind">${ico('wind')}${T.wn.h}</a><p>${everyone ? (l ? (l.length ? T.cityP : T.cityE) : T.cityNo) : l.length ? T.mapP : T.emptyP}</p></div><div id="map"></div>`; $('.seg').onclick = async (e) => { const w = e.target.dataset.w; if (w) { everyone = w === '1'; await route(); $(`[data-w="${w}"]`)?.focus({ preventScroll: true }); } };
  map = tiles(L.map('map').setView(HOME, 11)); if (!l?.length) return; const g = L.featureGroup().addTo(map), grade = (r) => (everyone ? r.g : level(r)), wind = (r) => r.wind || r.w;
  for (const r of l) { const n = grade(r), w = wind(r), m = L.marker([r.lat, r.lng], { icon: L.divIcon({ className: 'dot', html: `<b style="--g:${n ?? 0}">${n ?? ''}</b>`, iconSize: [38, 38] }), title: when(r.at) }).addTo(g); if (everyone) m.bindPopup(`<b>${n == null ? T.opts.smoke : `${T.gr(n)}. ${T.grade[n]}`}</b><br>${when(r.at)}`); else m.on('click keypress', (e) => { if (e.type === 'click' || e.originalEvent.key === 'Enter') location.hash = '#/letter/' + r.id; }); if (w?.speed) { const to = (w.from + 180) % 360, km = Math.min(5, .4 + w.speed * .5), e = ahead(r.lat, r.lng, to, km); L.polygon([[r.lat, r.lng], ahead(r.lat, r.lng, to - 11, km), e, ahead(r.lat, r.lng, to + 11, km)], { color: '#17222b', weight: 1, fillColor: '#17222b', fillOpacity: .16 + (n ?? 0) * .07 }).addTo(g); } }
  map.fitBounds(g.getBounds().pad(.25), { maxZoom: 14 });
}

/* ---------- Воздух и игра ---------- */
function vAir() { halt = airView(v, t(), ico, { toast, id: location.hash.split('/')[2] }); }
async function vGame() { const me = run, T = t(), items = await fetch('examples/game.json').then((r) => r.json()).catch(() => null); if (me !== run) return; v.className = 'gamev'; v.innerHTML = `<h1 class="vh">${T.gameH}</h1><div></div>`; if (items) deck(v.lastElementChild, { items, words: () => t().game, onDone: cloud.best }); }

/* ---------- Журнал и аккаунт ---------- */
function account(l) {
  const T = t(), n = cloud.me(), top = l.reduce((m, r) => Math.max(m, level(r) ?? -1), -1);
  return `<div class="acc">${n ? `<h1>${T.hi(esc(n))}</h1><p id="sy" role="status">${T[cloud.state.now] || T.err[cloud.state.now] || ''}</p><div class="acts"><button class="btn two" data-out>${T.out}</button><button class="lnk" data-dropq>${T.drop}</button></div><form class="dropf" hidden><p>${T.dropP}</p><label>${T.pass}<input type="password" name="pass" autocomplete="current-password" required></label><p class="er" role="alert"></p><button class="btn">${T.drop}</button></form>` : `<h1>${T.accH}</h1><p>${T.accP}</p><form class="join" data-act="join"><label>${T.nick}<input name="nick" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required></label><label>${T.pass}<input type="password" name="pass" autocomplete="new-password" minlength="8" maxlength="200" required></label><p class="ps">${T.passP}</p><p class="er" role="alert"></p><div class="acts"><button class="btn">${T.join}</button><button type="button" class="btn two" data-flip>${T.has}</button></div></form>`}</div>
  <dl class="stat">${[l.length, top < 0 ? '0' : top, localStorage.tutinBest || 0].map((x, i) => `<div><dd>${x}</dd><dt>${T.st[i]}</dt></div>`).join('')}</dl>`;
}
const face = (r, k) => `<img class="f${k}" src="${URL.createObjectURL(r.blob)}" alt="">`;
function doss(l) { const c = cases(l), T = t(); return c.length ? `<div class="hd"><h2>${T.cs.many}</h2></div><ul class="dos">${c.map((x) => { const top = Math.max(-1, ...x.l.map((r) => level(r) ?? -1)); return `<li><a href="#/case/${x.l[0].id}">${x.l.slice(-3).map(face).join('')}<b>${esc(x.l.findLast((r) => r.note)?.note || T.cs.noName)}</b><span>${T.cs.n(x.l.length)}${top > 0 ? `. ${T.cs.top(top)}` : ''}</span></a></li>`; }).join('')}</ul>` : ''; }
async function vWind() { const xy = (location.hash.split('/')[2] || '').split(',').map(Number), spot = xy.length === 2 && xy.every(Number.isFinite) && Math.abs(xy[0]) <= 90 && Math.abs(xy[1]) <= 180 ? xy : null, me = run, l = await store.all(); if (me !== run) return; const p = l.find((r) => cls(r) === 'smoke'), had = localStorage.tutinWind; halt = windView(v, t(), ico, { L, tiles, at: spot || (!had && p ? [p.lat, p.lng] : null), loc: loc[lang()], toast, setMap: (m) => { map = m; } }); }
async function vCase(id) {
  const me = run, T = t(), S = T.cs, c = cases(await store.all()).find((x) => x.l.some((r) => r.id === id)); if (me !== run) return; if (!c) return location.replace('#/log'); const l = c.l, a = l[0], z = l.at(-1), name = l.findLast((r) => r.note)?.note, short = (r) => new Intl.DateTimeFormat(loc[lang()], { day: 'numeric', month: 'short', ...(new Date(a.at).toDateString() === new Date(z.at).toDateString() ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(r.at), top = Math.max(-1, ...l.map((r) => level(r) ?? -1));
  v.className = 'letter casev'; const rows = l.map((r, i) => `${i + 1}. ${when(r.at)}. ${level(r) == null ? T.opts[cls(r)] || T.unsure : `${T.gr(level(r))}, ${T.grade[level(r)].toLowerCase()}`}${r.wind ? `. ${windText(r)}` : ''}`).join('\n');
  v.innerHTML = `<div class="hd"><h1>${esc(name || S.noName)}</h1><p>${S.p}</p></div><figure><img src="${URL.createObjectURL(z.blob)}" alt="" class="prn"><div class="ba"></div></figure><div><dl class="stat"><div><dd>${l.length}</dd><dt>${S.shots}</dt></div><div><dd>${top < 0 ? '0' : top}</dd><dt>${T.st[1]}</dt></div><div><dd>${Math.max(1, Math.round((z.at - a.at) / 864e5))}</dd><dt>${S.days}</dt></div></dl><ol class="tl">${l.map((r) => `<li><a href="#/letter/${r.id}"><i class="${cls(r)}" style="--h:${.12 + (level(r) ?? 0) / 5 * .88}"></i><b>${level(r) ?? '·'}</b><span>${short(r)}</span></a></li>`).join('')}</ol><h2>${S.letH}</h2><textarea id="tx" rows="15" aria-label="${S.letH}"></textarea><div class="acts"><button class="btn" data-a="copy">${T.copy}</button><button class="btn two" data-a="print">${T.print}</button><a class="btn two" href="https://eotinish.kz" target="_blank" rel="noopener">${T.site}</a></div><a class="again" href="#/log">${T.back}</a></div>`;
  $('#tx').value = S.letter({ n: l.length, place: `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}\nhttps://www.openstreetmap.org/?mlat=${c.lat.toFixed(5)}&mlon=${c.lng.toFixed(5)}#map=16/${c.lat.toFixed(5)}/${c.lng.toFixed(5)}`, note: name, rows, name: localStorage.tutinName || '' });
  const im = (r) => { const i = new Image(); i.src = URL.createObjectURL(r.blob); i.alt = ''; return i; }; slash($('.ba'), { a: im(a), b: im(z), la: short(a), lb: short(z), label: S.edge }).sweep();
  $('.acts').onclick = async (e) => { const k = e.target.closest('button')?.dataset.a, tx = $('#tx'); if (k === 'copy') { try { await navigator.clipboard.writeText(tx.value); } catch { tx.select(); document.execCommand('copy'); } toast(T.copied); } if (k === 'print') print(); };
}
async function vLog() {
  if (cloud.me() && Date.now() - (pull.at || 0) > 4000) pull(); // вдруг другое устройство что-то изменило
  const me = run, l = await store.all(), T = t(); if (me !== run) return; v.className = 'log';
  v.innerHTML = `${account(l)}${l.length ? `${doss(l)}<div class="hd"><h2>${T.logH}</h2><button class="btn two" data-csv>${T.exp}</button></div><ul>${l.map((r) => `<li><a href="#/letter/${r.id}"><img src="${URL.createObjectURL(r.blob)}" alt=""><span><b>${level(r) == null ? T.cls[cls(r)] || T.unsure : `${T.gr(level(r))}. ${T.grade[level(r)]}`}</b>${when(r.at)}${r.note ? `<br>${esc(r.note)}` : ''}</span></a><button data-del="${r.id}">${T.del}</button></li>`).join('')}</ul>` : `<div class="hd"><h2>${T.empty}</h2><p>${T.emptyP}</p><a class="btn" href="#/shot">${ico('cam')}${T.cam}</a></div>`}`;
  const say = (f, e) => { $('.er', f).textContent = T.err[e.code] || T.err.net; };
  v.onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.del; if (id && confirm(T.delQ)) { await cloud.remove(id); cloud.sync().catch(() => {}); route(); } if ('csv' in b.dataset) csv(l); if ('out' in b.dataset) { b.disabled = true; try { await cloud.logout(() => confirm(T.outQ)); route(); } catch { toast(T.err.net); b.disabled = false; } } if ('dropq' in b.dataset) { $('.dropf').hidden = false; $('.dropf input').focus(); }
    if ('flip' in b.dataset) { const f = $('.join'), on = f.dataset.act === 'join'; f.dataset.act = on ? 'in' : 'join'; $('.btn', f).textContent = on ? T.enter : T.join; b.textContent = on ? T.hasNo : T.has; $('.ps', f).hidden = on; f.pass.autocomplete = on ? 'current-password' : 'new-password'; $('.er', f).textContent = ''; f.nick.focus(); } };
  const j = $('.join'), d = $('.dropf'); if (j) j.onsubmit = async (e) => { e.preventDefault(); const b = $('.btn', j); b.disabled = true; $('.er', j).textContent = ''; try { await cloud.login(j.dataset.act, j.nick.value, j.pass.value); if (me !== run) return; route(); cloud.sync().then((n) => { if (n && location.hash === '#/log') route(); }).catch(() => {}); } catch (x) { say(j, x); b.disabled = false; } };
  if (d) d.onsubmit = async (e) => { e.preventDefault(); const b = $('.btn', d); b.disabled = true; try { await cloud.drop(d.pass.value); toast(T.dropped); route(); } catch (x) { say(d, x); b.disabled = false; } };
}
cloud.state.on = (s) => { const e = $('#sy'); if (e) e.textContent = t()[s] || t().err[s] || ''; };
function csv(l) { const num = (n) => (lang() === 'en' ? String(n ?? '') : String(n ?? '').replace('.', ',')), safe = (s) => { s = String(s ?? ''); if (/^[=+\-@\t]/.test(s) && isNaN(s.replace(',', '.'))) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }, rows = l.map((r) => [new Date(r.at).toISOString(), num(r.lat.toFixed(5)), num(r.lng.toFixed(5)), t().opts[cls(r)] || '?', level(r) ?? '', level(r) == null ? '' : Math.round(r.d.op * 100), num(r.wind?.speed), num(r.wind?.from), num(r.wind?.pm), r.note].map(safe).join(';')); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [t().dl, ...rows].join('\r\n')], { type: 'text/csv' })); a.download = 'tutin.csv'; a.click(); }

addEventListener('beforeprint', () => { const p = $('#paper'), tx = $('#tx'); p.innerHTML = tx ? `<h1>${t().repH}</h1><pre>${esc(tx.value)}</pre>` : ''; if (tx) $('h1', p).after($('.letter figure img').cloneNode()); document.body.classList.toggle('paper', !!tx); });

/* ---------- Обращение ---------- */
async function vLetter(id) {
  const me = run, r = (await store.all()).find((x) => x.id === id), T = t(); if (me !== run) return; if (!r) return location.replace('#/log'); v.className = 'letter'; const src = URL.createObjectURL(r.blob), name = localStorage.tutinName || '';
  const make = (n) => T.letter({ when: when(r.at), place: `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}\nhttps://www.openstreetmap.org/?mlat=${r.lat.toFixed(5)}&mlon=${r.lng.toFixed(5)}#map=16/${r.lat.toFixed(5)}/${r.lng.toFixed(5)}`, note: r.note, grade: level(r), wind: windText(r), name: n });
  v.innerHTML = `<figure><img src="${src}" alt=""><figcaption>${when(r.at)}</figcaption></figure><div><h1>${T.letH}</h1><p>${T.letP}</p><label>${T.name}<input id="nm" autocomplete="name" maxlength="80" value="${esc(name)}"></label><textarea id="tx" rows="16" aria-label="${T.letH}"></textarea><div class="acts"><button class="btn" data-a="copy">${T.copy}</button><button class="btn two" data-a="print">${T.print}</button>${navigator.canShare ? `<button class="btn two" data-a="share">${T.share}</button>` : ''}<button class="btn two" data-a="card">${ico('up')}${T.story}</button><a class="btn two" href="https://eotinish.kz" target="_blank" rel="noopener">${T.site}</a></div><a class="again" href="#/log">${T.back}</a></div>`;
  const tx = $('#tx'); const mine = r.text?.[lang()], lg = lang(); let touched = mine != null, late = 0; tx.value = mine ?? make(name); const keep = () => { clearTimeout(late); r.text = { ...r.text, [lg]: tx.value }; r.rev = Date.now(); dirty = !!cloud.me(); return store.put(r); }; tx.oninput = () => { touched = true; clearTimeout(late); late = setTimeout(keep, 250); }; tx.onblur = () => { if (touched) keep(); }; $('#nm').oninput = (e) => { localStorage.tutinName = e.target.value; if (!touched) tx.value = make(e.target.value); };
  $('.acts').onclick = async (e) => { const a = e.target.closest('button')?.dataset.a; if (a === 'copy') { try { await navigator.clipboard.writeText(tx.value); } catch { tx.select(); document.execCommand('copy'); } toast(T.copied); } if (a === 'card') share(r); if (a === 'print') { print(); } if (a === 'share') { const f = new File([r.blob], 'tutin.jpg', { type: 'image/jpeg' }), d = { text: tx.value, files: [f] }; try { await navigator.share(navigator.canShare(d) ? d : { text: tx.value }); } catch (x) { if (x.name !== 'AbortError') toast(T.failH); } } };
}

examples = await fetch('examples/list.json').then((r) => (r.ok ? r.json() : [])).catch(() => []);
await route(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.connection?.saveData !== true) { let on = false; const heat = () => { if (!on && /^(#\/(shot|result|live|video|duty|inbox|example).*)?$/.test(location.hash)) { on = true; setTimeout(() => warm().then(keepBrain).catch(() => {}), 1200); } }; heat(); addEventListener('hashchange', heat); } // на других экранах нейросеть не нужна
// Первый запуск мог скачать модель мимо кэша: докладываем её, чтобы потом работало без интернета.
async function keepBrain() { if (!('serviceWorker' in navigator)) return; await navigator.serviceWorker.ready; const name = (await caches.keys()).filter((k) => k.startsWith('tutin-')).sort().pop(); if (!name) return; const k = await caches.open(name); for (const u of ['model/onnx/model_quantized.onnx', 'model/head.json', 'vendor/ort.wasm.min.mjs', 'vendor/ort-wasm-simd-threaded.mjs', 'vendor/ort-wasm-simd-threaded.wasm']) if (!(await k.match(u))) await k.add(u); }
function pull() { return (pull.at = Date.now(), cloud.sync()).then((n) => { if (n && /^#\/(log|map)$/.test(location.hash) && !$('.log form :focus')) route(); }).catch(() => {}); }
pull(); addEventListener('online', pull); document.addEventListener('visibilitychange', () => { if (document.hidden ? dirty : cloud.me() && Date.now() - (pull.at || 0) > 6e4) { pull.at = Date.now(); dirty = false; pull(); } });
// открытый журнал сам подтягивает записи с другого устройства, не больше 15 раз подряд
let polls = 0; addEventListener('hashchange', () => { polls = 0; }); setInterval(() => { if (cloud.me() && !document.hidden && location.hash === '#/log' && polls++ < 15) pull(); }, 40000);
// карту убирают и во время плавного приближения: без этого Leaflet падает
function bye() { if (map) { map._animatingZoom = false; map.stop(); map.remove(); } }
