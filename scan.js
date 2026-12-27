// Разбор видео и дежурный у окна: много кадров подряд, у каждого класс и темнота, внизу график.
import { look, shrink } from './brain.js';
import { darkness, guess } from './plume.js';
const KEY = ['smoke', 'steam', 'clear'], nap = (ms) => new Promise((r) => setTimeout(r, ms));
async function judge(c) {
  const o = await look(c), m = o.p.indexOf(Math.max(...o.p)), key = o.p[m] < .6 ? 'unsure' : KEY[m], r = { key, p: o.p[m], grade: null, op: 0 };
  if (key === 'smoke') { const s = shrink(c, Math.round(c.width / 2), Math.round(c.height / 2)), im = s.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, s.width, s.height), q = guess(im, o.heat), d = darkness(im, q.smoke, q.sky); if (!d.bad && !d.lighter) { r.grade = d.grade; r.op = d.op; } }
  return r;
}
const grab = (vid, max = 960) => { const k = Math.min(1, max / Math.max(vid.videoWidth, vid.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(vid.videoWidth * k); c.height = Math.round(vid.videoHeight * k); c.getContext('2d', { willReadFrequently: true }).drawImage(vid, 0, 0, c.width, c.height); return c; }, jpg = (c) => new Promise((r) => c.toBlob(r, 'image/jpeg', .84));
const title = (T, x) => (x.key === 'unsure' ? T.unsure : T.cls[x.key]) + (x.grade != null ? `. ${T.gr(x.grade)}` : '');

// График и итоги, общие для видео и дежурства
function board(box, T, { label, onPick, onShot }) {
  const l = []; let sel = -1; box.innerHTML = `<div class="strip" role="group" aria-label="${T.sc.chart}"></div><dl class="stat"></dl><div class="acts"></div>`; const strip = box.querySelector('.strip');
  const pick = (i) => { sel = i; strip.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); onPick(l[i]); };
  strip.onclick = (e) => { const b = e.target.closest('button'); if (b) pick([...strip.children].indexOf(b)); };
  const best = () => l.reduce((a, x, i) => (x.key === 'smoke' && (a < 0 || (x.grade ?? -1) + x.op > (l[a].grade ?? -1) + l[a].op) ? i : a), -1);
  return { l, pick, best, add(x) { l.push(x); const b = document.createElement('button'); b.className = x.key; b.style.setProperty('--h', x.key === 'smoke' ? .2 + x.op * .8 : .1); b.setAttribute('aria-label', `${label(x)}: ${title(T, x)}`); strip.append(b); if (l.length > 240) { l.shift(); strip.firstChild.remove(); } strip.scrollLeft = 1e6; const sm = l.filter((y) => y.key === 'smoke'), b2 = best(); box.querySelector('.stat').innerHTML = [[l.length, T.sc.frames], [Math.round(sm.length / l.length * 100) + '%', T.sc.share], [b2 < 0 ? '0' : l[b2].grade ?? '?', T.sc.dark]].map(([a, c]) => `<div><dd>${a}</dd><dt>${c}</dt></div>`).join(''); },
    end() { const i = best(), a = box.querySelector('.acts'); a.innerHTML = i < 0 ? '' : `<button class="btn">${T.sc.open}</button>`; if (i >= 0) { pick(i); a.firstChild.onclick = () => onShot(l[sel < 0 ? i : sel]); } return i; } };
}
const shell = (v, T, cls, h, p, body) => { v.className = 'live scanv ' + cls; v.innerHTML = `<div class="hd"><h1>${h}</h1><p>${p}</p></div><div class="cam2"><video playsinline muted></video><img alt="" hidden><div class="lab" role="status" hidden></div></div><div class="lc">${body}</div><div class="brd" hidden></div>`; return (s) => v.querySelector(s); };
const lab = (q, T, x, when) => { const e = q('.lab'); e.hidden = false; e.className = 'lab ' + x.key; e.innerHTML = `<b>${title(T, x)}</b><span>${when}</span>`; };

export function video(v, T, ico, onShot) {
  const q = shell(v, T, 'vidv', T.sc.vH, T.sc.vP, `<label class="btn big">${ico('film')}${T.sc.vB}<input type="file" accept="video/*"></label><p class="now" role="status"></p>`), vid = q('video'), im = q('.cam2 img'); let on = true, url = '', job = 0; const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  q('.cam2').classList.add('empty');
  q('input').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return; const me = ++job, now = q('.now'), B = q('.brd'); e.target.value = ''; URL.revokeObjectURL(url); url = URL.createObjectURL(f); vid.src = url; vid.hidden = false; im.hidden = true; q('.lab').hidden = true; q('.cam2').classList.remove('empty');
    try { await new Promise((a, b) => { vid.onloadeddata = a; vid.onerror = b; setTimeout(b, 15000); }); } catch { if (me === job && on) now.textContent = T.sc.vNo; return; } if (me !== job || !on) return;
    let D = vid.duration; if (!isFinite(D)) { vid.currentTime = 1e7; await new Promise((r) => { vid.onseeked = r; setTimeout(r, 4000); }); D = vid.duration; } if (!isFinite(D) || !vid.videoWidth) { now.textContent = T.sc.vNo; return; }
    const n = Math.max(6, Math.min(36, Math.round(D))), show = (x) => { im.src = x.url; im.hidden = false; vid.hidden = true; lab(q, T, x, mm(x.t)); }; B.hidden = false; const b = board(B, T, { label: (x) => mm(x.t), onPick: show, onShot: (x) => onShot(new File([x.blob], 'video.jpg', { type: 'image/jpeg', lastModified: f.lastModified })) });
    for (let i = 0; i < n; i++) { const t = D * (i + .5) / n; vid.currentTime = t; await new Promise((r) => { vid.onseeked = r; setTimeout(r, 4000); }); if (me !== job || !on) return; now.textContent = T.sc.step(i + 1, n); const c = grab(vid); let x; try { x = await judge(c); } catch (err) { console.error(err); now.textContent = T.failH; return; } if (me !== job || !on) return; x.t = t; x.blob = await jpg(c); x.url = URL.createObjectURL(x.blob); lab(q, T, x, mm(t)); b.add(x); }
    now.textContent = b.end() < 0 ? T.sc.none : T.sc.done; B.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  return () => { on = false; job++; URL.revokeObjectURL(url); };
}

export function duty(v, T, ico, loc, onShot) {
  const q = shell(v, T, 'dutyv', T.sc.dH, T.sc.dP, `<div class="seg iv" role="group" aria-label="${T.sc.every}">${[[10, T.sc.s(10)], [60, T.sc.m(1)], [300, T.sc.m(5)]].map(([s, n], i) => `<button data-s="${s}" aria-pressed="${!i}">${n}</button>`).join('')}</div><label class="chk"><input type="checkbox" checked><span>${T.sc.bell}<small>${T.sc.bellP}</small></span></label><button class="btn big go">${ico('eye')}${T.sc.dB}</button><p class="now" role="status"></p>`), vid = q('video'), im = q('.cam2 img'); let on = true, run = 0, st, lock, gap = 10, ac; q('.cam2').classList.add('empty');
  const clock = (t) => new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(t), off = () => { run++; st?.getTracks().forEach((t) => t.stop()); st = null; lock?.release?.().catch(() => {}); lock = null; };
  const beep = () => { navigator.vibrate?.([200, 100, 200]); if (!ac) return; for (const [i, f] of [660, 880].entries()) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .28; o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .26); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .28); } };
  const awake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* телефон не дал держать экран */ } }, seen = () => { if (!document.hidden && st) awake(); }; document.addEventListener('visibilitychange', seen);
  q('.iv').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; gap = +b.dataset.s; q('.iv').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); };
  let b = null; const go = q('.go'); go.onclick = async () => {
    if (st) { off(); go.innerHTML = `${ico('eye')}${T.sc.dB}`; q('.now').textContent = b?.l.length ? (b.end() < 0 ? T.sc.none : T.sc.done) : ''; return; }
    const me = ++run; go.disabled = true; try { ac ||= new AudioContext(); ac.resume(); } catch { /* без звука */ }
    try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }); if (!on || me !== run) return s.getTracks().forEach((t) => t.stop()); st = s; vid.srcObject = s; await vid.play(); } catch { if (on) { off(); go.disabled = false; q('.now').textContent = T.liveNo; } return; }
    go.disabled = false; go.textContent = T.sc.stop; q('.cam2').classList.remove('empty'); im.hidden = true; vid.hidden = false; awake(); q('.brd').hidden = false; let back = 0, loud = false;
    b = board(q('.brd'), T, { label: (x) => clock(x.t), onPick: (x) => { im.src = x.url; im.hidden = false; lab(q, T, x, clock(x.t)); clearTimeout(back); if (st) back = setTimeout(() => { im.hidden = true; }, 5000); }, onShot: (x) => { off(); onShot(new File([x.blob], 'duty.jpg', { type: 'image/jpeg', lastModified: x.t })); } });
    while (on && me === run) { const t0 = Date.now(); if (vid.videoWidth) { const c = grab(vid); q('.now').textContent = T.thinking; let x; try { x = await judge(c); } catch (e) { console.error(e); q('.now').textContent = T.failH; break; } if (!on || me !== run) break; x.t = t0; x.blob = await jpg(c); x.url = URL.createObjectURL(x.blob); if (im.hidden) lab(q, T, x, clock(t0)); b.add(x); const hot = x.key === 'smoke' && x.grade >= 3; if (hot && !loud && q('.chk input').checked) beep(); loud = hot; }
      const end = t0 + gap * 1000; while (on && me === run && Date.now() < Math.max(end, t0 + 1500)) { q('.now').textContent = T.sc.next(Math.max(0, Math.ceil((end - Date.now()) / 1000))); await nap(250); } }
  };
  return () => { on = false; off(); document.removeEventListener('visibilitychange', seen); ac?.close?.(); };
}
