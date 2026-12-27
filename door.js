// Вход в приложение: лист дыма рвётся и распахивается, за ним небо. Из телефона вылетают снимки с ответом нейросети.
import { half, rnd } from './paper.js';
import { depth } from './depth.js';
import { G } from './words4.js';
import { lang } from './words.js';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`); let shown = false, items = null, k = 0;
const cloud = (i) => { const n = 54, p = Array.from({ length: n }, (_, j) => { const a = j / n * 6.283, r = 38 + Math.abs(Math.sin(a * 3.5 + i)) * 10 + rnd(i * 40 + j) * 2, y = 58 + Math.sin(a) * r * .95; return `${(50 + Math.cos(a) * r).toFixed(1)}% ${Math.min(82 + rnd(j) * 3, y).toFixed(1)}%`; }); return `clip-path:polygon(${p.join(',')})`; };
export const doorHTML = (note) => { const D = G[lang()].door, first = !shown && !still; shown = true; return `<section class="door${first ? ' shut' : ''}"><div class="sc3"><div class="cl" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i style="${cloud(i)}"></i>`).join('')}</div><div class="me"><img src="img/c4.webp" alt=""><div class="pr" aria-hidden="true"><div class="f"><img alt=""></div><div class="b"><small>${D.says}</small><b></b><span></span></div></div></div></div><div class="nt">${note}<a class="lnk" href="index.html">${D.story}</a></div>${first ? [0, 1].map((s) => `<div class="lf s${s}" aria-hidden="true"><i style="clip-path:${half(s, { seed: 33, tilt: 16 })}"></i><i class="pp" style="clip-path:${half(s, { seed: 33, tilt: 16, gap: 1 })}"></i></div>`).join('') : ''}</section>`; };
export function door(host) {
  const pr = host.querySelector('.pr'), D = G[lang()].door; let live = true;
  // снимок сначала загружаем: без интернета показываем только те, что уже есть
  const ready = async () => { for (let n = 0; n < 3; n++) { const x = items[k++ % items.length], i = new Image(); i.src = `examples/${x.id}.webp`; try { await i.decode(); return x; } catch { /* нет сети */ } } return null; }; let soon = null;
  const put = (x) => { if (!x || !live) return; const b = pr.querySelector('.b'); pr.querySelector('.f img').src = `examples/${x.id}.webp`; b.className = 'b v' + x.said; b.querySelector('b').textContent = D.v[x.said]; b.querySelector('span').textContent = `${x.artist}, ${x.lic}`; pr.classList.add('on'); };
  const next = async () => { if (!items || !live) return; if (soon) { const x = soon; soon = null; put(x); } else put(await ready()); if (live && !still) soon = await ready(); };
  // дым и пар по очереди, только снимки, где нейросеть права
  (items ? Promise.resolve() : fetch('examples/game.json').then((r) => r.json()).then((l) => { const a = [0, 1].map((c) => l.filter((x) => x.was === c && x.said === c)); items = a[0].slice(0, 6).flatMap((x, i) => [x, a[1][i]]).filter(Boolean); }).catch(() => {})).then(next);
  pr.addEventListener('animationiteration', next); const io = new IntersectionObserver(([e]) => host.classList.toggle('off', !e.isIntersecting)); io.observe(host);
  const shut = [...host.querySelectorAll('.lf')]; shut.at(-1)?.addEventListener('animationend', () => { shut.forEach((e) => e.remove()); host.classList.remove('shut'); }, { once: true });
  depth(host.parentNode, '.door .sc3, .kit a, .exs a', 7); return () => { live = false; io.disconnect(); };
}
// Переход между экранами: лист проезжает и открывает новый
const COL = { shot: ['#cf4310', '#fff'], map: ['#2c6e49', '#fff'], air: ['#2b86dd', '#fff'], game: ['#ffc83d', '#17222b'], log: ['#17222b', '#fff'], live: ['#17222b', '#fff'], video: ['#cf4310', '#fff'], duty: ['#ffc83d', '#17222b'], wind: ['#2c6e49', '#fff'] };
export function wipe(h, word) { if (still || !COL[h]) return; document.querySelector('#wipe')?.remove(); const e = document.createElement('div'), s = 3 + Object.keys(COL).indexOf(h); e.id = 'wipe'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<i style="clip-path:${half(1, { seed: s, tilt: 6 })}"></i><i style="background-color:${COL[h][0]};clip-path:${half(1, { seed: s, tilt: 6, gap: .5 })}"></i><b style="color:${COL[h][1]}">${esc(word)}</b>`; document.body.append(e); e.addEventListener('animationend', () => e.remove()); }
