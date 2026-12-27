// Связь страницы с потоком нейросети.
import { SIZE } from './judge.js';
let w, n = 0; const wait = new Map(); export const progress = { on: null };
function worker() { if (w) return w; w = new Worker(new URL('./brain-worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { if (data.part !== undefined) return progress.on?.(data.part); const q = wait.get(data.id); wait.delete(data.id); data.err ? q?.[1](new Error(data.err)) : q?.[0](data.ok); }; w.onerror = (e) => { wait.forEach((q) => q[1](new Error(e.message || 'worker'))); wait.clear(); w = null; }; return w; }
const ask = (m) => new Promise((a, b) => { const id = ++n; wait.set(id, [a, b]); worker().postMessage({ id, ...m }); });
export const warm = () => ask({});
// уменьшаем в два прохода, чтобы мелкие детали не рассыпались
export function shrink(src, w, h) { let sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height, cur = src; while (sw > w * 2 && sh > h * 2) { const c = document.createElement('canvas'); c.width = sw = Math.ceil(sw / 2); c.height = sh = Math.ceil(sh / 2); c.getContext('2d').drawImage(cur, 0, 0, sw, sh); cur = c; } const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, w, h); return c; }
export const look = (src) => ask({ px: shrink(src, SIZE, SIZE).getContext('2d').getImageData(0, 0, SIZE, SIZE).data });
