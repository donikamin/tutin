// Просмотр на своём компьютере вместе с сервером: node tutin/dev.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)); process.chdir(root);
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', wasm: 'application/wasm', woff2: 'font/woff2', onnx: 'application/octet-stream' }, PORT = +process.env.PORT || 8771;
http.createServer(async (q, s) => {
  try {
    const u = new URL(q.url, `http://${q.headers.host}`), p = decodeURIComponent(u.pathname);
    if (/^\/api\/\w+$/.test(p)) { const m = await import(`.${p}.js`), f = m[q.method]; if (!f) { s.writeHead(405).end(); return; } const parts = []; for await (const c of q) parts.push(c); const r = await f(new Request(u, { method: q.method, headers: q.headers, ...(parts.length ? { body: Buffer.concat(parts) } : {}) })); s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer())); return; }
    const f = path.join(root, p.endsWith('/') ? p + 'index.html' : p); if (!f.startsWith(root + path.sep) || /[\\/](\.|node_modules|api)/.test(f.slice(root.length)) || !fs.existsSync(f)) { s.writeHead(404).end(); return; }
    s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'credentialless', 'content-length': fs.statSync(f).size }); fs.createReadStream(f).pipe(s);
  } catch (e) { console.error(e); if (!s.headersSent) s.writeHead(500); s.end(); }
}).listen(PORT, '127.0.0.1', () => console.log('http://localhost:' + PORT));
