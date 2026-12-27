// «Что внутри»: восемь листов на весь экран. Прокрутка рвёт верхний лист, под ним следующий.
import { half, rnd } from './paper.js';
import { G } from './words4.js';
import { lang } from './words.js';
const CUTS = [[8, 0], [-10, 1], [34, 0], [-6, 0], [12, 1], [-36, 0], [7, 0]], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BG = [['#ffc83d', '#17222b'], ['#cf4310', '#fff'], ['#17222b', '#fff'], ['#ecdfae', '#17222b'], ['#2c6e49', '#fff'], ['#2b86dd', '#fff'], ['#fbf7ee', '#17222b'], ['#b23a22', '#fff']], GO = ['live', 'video', 'duty', 'wind', 'log', 'example/0', 'example/3', 'log'];
const P = (id) => `examples/${id}.webp`, bars = (a) => a.map((h, i) => `<i style="--h:${h};--i:${i}"></i>`).join('');
const VIS = [
  (F) => `<div class="ph"><div class="pan"></div><u></u><p>${F.smoke}<em></em></p></div>`,
  () => `<div class="reel">${['3d8add9759', '0e746b1ad5', '22be7b3f04', '3e5d0dcc3c', '3d8add9759', '0e746b1ad5'].map((x) => `<img src="${P(x)}" alt="" loading="lazy">`).join('')}</div><div class="bs">${bars([.12, .2, .34, .3, .52, .7, .95, .8, .6, .66, .4, .22])}</div>`,
  () => `<div class="win"><div class="pn"><img src="img/s2.webp" alt="" loading="lazy"></div><span class="tk"></span><b class="bell"><svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/></svg></b></div>`,
  (F) => `<div class="chart"><svg viewBox="0 0 400 400"><path class="rd" d="M-10 300C90 250 120 330 220 270S330 190 420 210M60-10c20 120-20 200 40 420M300-10c-30 90 30 180 0 420"/><path class="rv" d="M-10 90c120 40 150-40 250 10s110 20 170 50"/></svg><i class="cone"></i><b class="st0"></b><b class="hm"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/></svg><span>${F.hit}</span></b></div>`,
  () => `<div class="fan">${['3e5d0dcc3c', '0e746b1ad5', '3d8add9759', '22be7b3f04'].map((x, i) => `<figure style="--i:${i}"><img src="${P(x)}" alt="" loading="lazy"></figure>`).join('')}</div>`,
  () => `<div class="eye"><img src="img/eyes.webp" alt="" loading="lazy"><div class="ey2"><img src="${P('EX0')}" alt="" loading="lazy"></div><i></i></div>`,
  (F) => `<div class="dear">${F.dear.map((x, i) => `<p style="--i:${i}">${x}</p>`).join('')}<img src="${P('EX3')}" alt="" loading="lazy"></div>`,
  () => `<div class="two2"><div class="pc"><i></i><i></i><i></i></div><div class="mob"><i></i></div><img src="${P('3d8add9759')}" alt="" loading="lazy"></div>`,
];
export function rips(sec, F, ex) {
  const n = VIS.length, stage = sec.querySelector('.rs'), nav = sec.querySelector('.rn'), body = (i) => `<div class="tx3">${i ? '' : `<p class="lead">${F.h}</p>`}<h3>${F.s[i][0]}</h3><p>${F.s[i][1]}</p><ul class="fc">${G[lang()].d[i].map((x) => `<li>${x}</li>`).join('')}</ul><a class="btn ${[0, 6].includes(i) ? 'ink' : 'wh'}" href="app.html#/${GO[i]}" target="_blank" rel="noopener">${F.go[i]}</a></div><div class="vis v${i}" aria-hidden="true">${VIS[i](F).replace('EX0', ex[0]).replace('EX3', ex[3])}</div>`;
  stage.innerHTML = VIS.map((_, i) => { const st = `--c:${BG[i][0]};--f:${BG[i][1]};z-index:${n - i}`, [tilt, up] = CUTS[i] || [0, 0]; if (still || i === n - 1) return `<article class="sh" data-i="${i}" style="${st}"><div class="pp">${body(i)}</div></article>`; return `<article class="sh" data-i="${i}" style="${st}">${[0, 1].map((s) => `<div class="hf ${up ? 'up' : ''} h${s}" ${s ? 'aria-hidden="true"' : ''}><div class="rim" style="clip-path:${half(s, { seed: i * 13 + 3, tilt, up, gap: 0 })}"></div><div class="pp" style="clip-path:${half(s, { seed: i * 13 + 3, tilt, up, gap: 1.5 })}">${body(i)}</div></div>`).join('')}<div class="whole pp">${body(i)}</div></article>`; }).join('');
  stage.querySelectorAll('.hf a').forEach((a) => { a.tabIndex = -1; }); nav.innerHTML = F.s.map((s, i) => `<button data-i="${i}" aria-label="${s[0]}"></button>`).join('');
  const sh = [...stage.children], dots = [...nav.children]; let cur = -1, bits = -1;
  const seg = () => (sec.offsetHeight - innerHeight) / (n - 1), to = (i) => scrollTo({ top: sec.offsetTop + seg() * i + 2, behavior: still ? 'auto' : 'smooth' });
  nav.onclick = (e) => { const b = e.target.closest('button'); if (b) still ? sh[b.dataset.i].scrollIntoView() : to(+b.dataset.i); };
  stage.onkeydown = null; stage.onfocusin = null; if (still) return;
  const upd = () => { const p = Math.min(n - 1, Math.max(0, (scrollY - sec.offsetTop) / seg())), i = Math.min(n - 1, Math.floor(p)), f = p - i, t = Math.min(1, Math.max(0, (f - .38) / .6)), k = t * t * (3 - 2 * t);
    sh.forEach((s, j) => { const on = j === i || (j === i + 1 && t > 0); s.style.visibility = on ? 'visible' : 'hidden'; s.classList.toggle('live', on); });
    const s = sh[i]; s.classList.toggle('torn', t > 0); s.style.setProperty('--t', k.toFixed(4)); s.style.setProperty('--r', Math.min(1, t * 2.2).toFixed(4)); if (sh[i + 1]) { sh[i + 1].style.setProperty('--in', k.toFixed(4)); sh[i + 1].classList.remove('torn'); } const c = t > .5 ? i + 1 : i; if (c !== cur) { cur = c; dots.forEach((d, j) => d.setAttribute('aria-current', j === c)); }
    if (t > .12 && bits !== i && f < .9) { bits = i; scrap(BG[i][0]); } if (t === 0) bits = -1; };
  const scrap = (c) => { const e = document.createElement('div'); e.className = 'scr'; e.innerHTML = Array.from({ length: 16 }, (_, k) => `<i style="--x:${(30 + rnd(k + 1) * 40).toFixed(0)}%;--y:${(rnd(k + 40) * 90).toFixed(0)}%;--dx:${((rnd(k + 9) - .5) * 420).toFixed(0)}px;--s:${(10 + rnd(k + 70) * 30).toFixed(0)}px;--c:${k % 3 ? c : '#fff'};--d:${(rnd(k + 5) * .25).toFixed(2)}s"></i>`).join(''); stage.append(e); setTimeout(() => e.remove(), 1700); };
  let q = 0; sec._off?.(); const on = () => { if (!q) q = requestAnimationFrame(() => { q = 0; const r = sec.getBoundingClientRect(); if (r.bottom > -100 && r.top < innerHeight + 100) upd(); }); }; addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); sec._off = () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  stage.onfocusin = null; sec._focus ||= sec.addEventListener('focusin', (e) => { const a = e.target.closest?.('.sh'); if (a && a.style.visibility === 'hidden') to(+a.dataset.i); }) || true; upd();
}
