// Нейросеть работает в отдельном потоке прямо в телефоне. Фото никуда не уходит.
import * as ort from './vendor/ort.wasm.min.mjs';
import { tensorData, judge, SIZE } from './judge.js';
ort.env.wasm.wasmPaths = new URL('./vendor/', import.meta.url).href; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1; // с заголовками COOP и COEP считает в 4 потока
let ready;
async function grab(url, onPart) {
  const r = await fetch(url); if (!r.ok) throw new Error('model ' + r.status);
  const all = 24446700, rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onPart(Math.min(1, got / all)); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
const load = () => ready ||= (async () => {
  const [bytes, head] = await Promise.all([grab('model/onnx/model_quantized.onnx', (p) => postMessage({ part: p })), fetch('model/head.json').then((r) => { if (!r.ok) throw new Error('head ' + r.status); return r.json(); })]);
  return { s: await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] }), head };
})().catch((e) => { ready = null; throw e; });
onmessage = async ({ data: { id, px } }) => {
  try {
    const { s, head } = await load(); if (!px) return postMessage({ id, ok: 1 });
    const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', tensorData(px), [1, 3, SIZE, SIZE]) });
    postMessage({ id, ok: judge(out[s.outputNames[0]].data, head) });
  } catch (e) { postMessage({ id, err: String(e?.message || e) }); }
};
