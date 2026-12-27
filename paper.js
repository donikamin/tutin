// Рваный край бумаги: ломаная линия с крупным и мелким шумом.
export const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
const wave = (s, i) => { const a = Math.floor(i / 5), f = (i / 5) % 1, k = f * f * (3 - 2 * f); return (rnd(s + a) * (1 - k) + rnd(s + a + 1) * k - .5) * 7 + (rnd(s * 3 + i) - .5) * 2.6; };
// лист делится линией под углом; side 0 — до линии, 1 — после. up — рвётся поперёк. gap — отступ для белой кромки
export function half(side, { seed = 1, tilt = 0, up = false, gap = 0, n = 44 } = {}) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n * 100, d = 50 + tilt * (.5 - i / n) + wave(seed, i) + (side ? 1 : -1) * (gap ? gap * (.5 + rnd(seed * 7 + i)) : 0); p.push(up ? [t, d] : [d, t]); } const far = side ? 101 : -1, c = up ? [[101, far], [-1, far]] : [[far, 101], [far, -1]]; p[0][up ? 0 : 1] = -1; p.at(-1)[up ? 0 : 1] = 101; return `polygon(${[...p, ...c].map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(',')})`; }
// верхний край полосы, шов между блоками
export function edge(seed, lift = 0, n = 90, px = 0) { const p = []; for (let i = 0; i <= n; i++) p.push(`${(i / n * 100).toFixed(1)}% ${((38 + wave(seed, i) * 5 + rnd(seed + i * 2.3) * 9 - lift * (.5 + rnd(seed * 5 + i))) * (px / 100 || 1)).toFixed(1)}${px ? 'px' : '%'}`); return `polygon(${p.join(',')},100% 100%,0 100%)`; }
