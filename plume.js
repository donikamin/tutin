// Темнота дыма по шкале Рингельмана: сравниваем яркость дыма с яркостью чистого неба рядом.
const lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const lum = (d, i) => .2126 * lin[d[i]] + .7152 * lin[d[i + 1]] + .0722 * lin[d[i + 2]];
// средняя яркость внутри круга, без 20% самых тёмных и светлых точек (провода, блики)
export function spot(im, x, y, r = .035) { const { data, width: W, height: H } = im, R = Math.max(3, r * Math.min(W, H)), cx = x * W, cy = y * H, v = []; for (let j = Math.max(0, cy - R | 0); j < Math.min(H, cy + R); j++) for (let i = Math.max(0, cx - R | 0); i < Math.min(W, cx + R); i++) if ((i - cx) ** 2 + (j - cy) ** 2 <= R * R) v.push(lum(data, (j * W + i) * 4)); if (!v.length) return 0; v.sort((a, b) => a - b); const c = v.slice(v.length * .2 | 0, Math.max(1, Math.ceil(v.length * .8))); return c.reduce((a, b) => a + b, 0) / c.length; }
export function darkness(im, smoke, sky) { const s = spot(im, smoke.x, smoke.y), k = spot(im, sky.x, sky.y); if (k < .015) return { bad: 'dark' }; const op = Math.max(0, Math.min(1, 1 - s / k)); return { op, grade: Math.round(op * 5), lighter: s > k * 1.03 }; }
// куда поставить круги сначала: самая «дымная» клетка и самый светлый кусок неба без дыма
export function guess(im, heat0) {
  // 32x32 клетки складываем в 16x16
  const G = 16, N = Math.sqrt(heat0.length), q = N / G, heat = new Float32Array(G * G); for (let i = 0; i < heat0.length; i++) heat[(i / N / q | 0) * G + (i % N / q | 0)] += heat0[i] / (q * q);
  const sm = (x, y) => { let s = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (heat[(y + j) * G + x + i] !== undefined && x + i >= 0 && x + i < G) { s += heat[(y + j) * G + x + i]; n++; } return s / n; };
  const c = []; for (let y = 1; y < G - 3; y++) for (let x = 1; x < G - 1; x++) c.push({ x: (x + .5) / G, y: (y + .5) / G, h: sm(x, y) });
  const hi = Math.max(...c.map((a) => a.h)), lo = Math.min(...c.map((a) => a.h)); c.forEach((a) => { a.h = (a.h - lo) / (hi - lo || 1); a.l = spot(im, a.x, a.y, .025); });
  const rough = (x, y) => { const v = []; for (const dx of [-.02, 0, .02]) for (const dy of [-.02, 0, .02]) v.push(Math.cbrt(spot(im, x + dx, y + dy, .008))); const m = v.reduce((a, b) => a + b) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
  // дым: среди уверенных клеток берём самое плотное место, ветки и провода отсекает неровность
  const up = c.filter((a) => a.y < .5).map((a) => a.l).sort((a, b) => a - b), top = Math.cbrt(up[up.length * .7 | 0] || .1), dense = (a) => a.h + (top - Math.cbrt(a.l)) * .9 - rough(a.x, a.y) * 2.5 - a.y * .25;
  const smoke = c.filter((a) => a.h > .62).reduce((a, b) => (dense(b) > dense(a) ? b : a));
  // небо: идём от верхнего края вниз, пока картинка гладкая; дома, деревья и провода обрывают путь
  const open = []; for (let x = 0; x < G; x++) for (let y = 0; y < G * .7; y++) { const q = { x: (x + .5) / G, y: (y + .5) / G }; q.l = spot(im, q.x, q.y, .025); const r = rough(q.x, q.y); if (r > .06 || q.l < .02) break; q.r = r; q.h = c.find((a) => a.x === q.x && a.y === q.y)?.h ?? .5; if (Math.hypot(q.x - smoke.x, q.y - smoke.y) > .16) open.push(q); }
  const list = open.length ? open : c.filter((a) => a.y < .4 && Math.hypot(a.x - smoke.x, a.y - smoke.y) > .2), ls = list.map((a) => a.l).sort((a, b) => a - b), mid = ls[ls.length * .6 | 0] || .1, cost = (a) => Math.abs(Math.cbrt(a.l) - Math.cbrt(mid)) * 2 + a.h * .8 + (a.r || 0) * 6 + Math.hypot(a.x - smoke.x, a.y - smoke.y) * .7 + (a.x < .06 || a.x > .94 || a.y < .06 ? .15 : 0);
  const sky = (list.length ? list : c).reduce((a, b) => (cost(b) < cost(a) ? b : a)); return { smoke: { x: smoke.x, y: smoke.y }, sky: { x: sky.x, y: sky.y } };
}
