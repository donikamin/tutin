// Все клетки снимка + цвет каждой клетки. node patches.mjs <часть> <всего>
import sharp from 'sharp'; import fs from 'fs'; import * as ort from 'onnxruntime-web/wasm';
const [part, all] = process.argv.slice(2).map(Number); ort.env.wasm.numThreads = 1; const s = await ort.InferenceSession.create(fs.readFileSync('../model/onnx/model_quantized.onnx')); fs.mkdirSync('patch', { recursive: true });
const M = [.485, .456, .406], S = [.229, .224, .225], N = 224 * 224, ids = Object.keys(JSON.parse(fs.readFileSync('labels.json'))).sort().filter((_, i) => i % all === part), t0 = Date.now();
for (const id of ids) for (const f of [0, 1]) { const out = `patch/${id}_${f}.f32`; if (fs.existsSync(out)) continue; let im = sharp(`raw/${id}.jpg`).rotate().resize(224, 224, { fit: 'fill' }); if (f) im = im.flop(); const px = await im.toColourspace('srgb').removeAlpha().raw().toBuffer(), x = new Float32Array(3 * N), col = new Float32Array(256 * 3), ch = px.length / N;
  for (let i = 0; i < N; i++) { const p = (i / 224 / 14 | 0) * 16 + (i % 224 / 14 | 0); for (let c = 0; c < 3; c++) { const v = px[i * ch + Math.min(c, ch - 1)] / 255; x[c * N + i] = (v - M[c]) / S[c]; col[p * 3 + c] += v / 196; } }
  const o = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, 224, 224]) }))[s.outputNames[0]].data; fs.writeFileSync(out, Buffer.concat([Buffer.from(new Float32Array(o).buffer), Buffer.from(col.buffer)])); }
console.log(part, ids.length, Date.now() - t0, 'мс');
