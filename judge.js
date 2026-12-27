// Общий код распознавания. Вход: 224x224, 256 клеток по 384 признака.
export const CLASSES = ['smoke', 'steam', 'clear'];
const M = [.485, .456, .406], S = [.229, .224, .225], D = 384; export const SIZE = 224, G = SIZE / 14;
export function tensorData(px) { const n = SIZE * SIZE, o = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) o[c * n + i] = (px[i * 4 + c] / 255 - M[c]) / S[c]; return o; }
export function softmax(z) { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b); return e.map((v) => v / s); }
// Шаг 1: в каких клетках облако дыма или пара
export function heat(h, { find: f }) { const o = new Float32Array(G * G); for (let p = 0; p < G * G; p++) { const z = [0, 0, 0]; for (let k = 0; k < D; k++) { const v = (h[(p + 1) * D + k] - f.mu[k]) / f.sd[k]; for (let c = 0; c < 3; c++) z[c] += f.w[c][k] * v; } o[p] = Math.max(z[0], z[1]) - z[2]; } return o; }
// Шаг 2: общий вид кадра + среднее по кадру + среднее по 20 клеткам облака
export function features(h, map, top) { const f = new Float32Array(D * 3), n = G * G, best = [...map.keys()].sort((a, b) => map[b] - map[a]).slice(0, top); for (let k = 0; k < D; k++) { f[k] = h[k]; for (let p = 1; p <= n; p++) f[D + k] += h[p * D + k] / n; for (const p of best) f[D * 2 + k] += h[(p + 1) * D + k] / top; } return f; }
export function classify(f, head) { return softmax(head.w.map((w, c) => { let z = head.b[c]; for (let k = 0; k < f.length; k++) z += w[k] * (f[k] - head.mu[k]) / head.sd[k]; return z; })); }
export function judge(h, head) { const map = heat(h, head); return { p: classify(features(h, map, head.find.top), head), heat: map }; }
