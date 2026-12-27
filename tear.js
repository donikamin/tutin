// Лист рвётся там, где ведёшь рукой. Дыра остаётся. Порвал достаточно: лист уходит целиком.
const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
const FRAG = `precision highp float;
uniform vec2 res, mouse, from; uniform float open, pose; uniform vec3 holes[8]; uniform sampler2D T, A, B, M;
float rnd(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ p += 60.; vec2 i = floor(p), f = clamp(p - i, 0., 1.); f = f*f*(3. - 2.*f); return mix(mix(rnd(i), rnd(i + vec2(1,0)), f.x), mix(rnd(i + vec2(0,1)), rnd(i + vec2(1,1)), f.x), f.y); }
void main(){
  vec2 uv = gl_FragCoord.xy / res, asp = vec2(res.x / res.y, 1.), p = (uv - .5) * asp;
  float d = (texture2D(M, uv).r - .42) * .16;
  for (int i = 0; i < 8; i++) if (holes[i].z > 0.) d = max(d, holes[i].z - length(p - holes[i].xy));
  d = max(d, open * (length(asp) + .25) - length(p - from) - .06);
  d += (vn(p * 11.) - .5) * .045 + (vn(p * 38.) - .5) * .018 + (vn(p * 120.) - .5) * .006;
  float px = 1.5 / res.y, rim = mix(.007, .021, vn(p * 9.));
  vec2 s = (uv - .5) * .97 + .5;
  vec3 top = texture2D(T, s + mouse * .006).rgb * (1. - .05 * vn(p * vec2(220., 190.))) * (1. - .2 * smoothstep(rim + .05, rim, -d));
  vec3 low = mix(texture2D(A, s + mouse * .006).rgb, texture2D(B, s + mouse * .006).rgb, pose) * mix(.42, 1., smoothstep(0., .05, d));
  vec3 fib = vec3(.99, .98, .955) * (1. - .09 * vn(p * vec2(240., 90.)));
  vec3 c = mix(top, fib, smoothstep(rim + px, rim - px, -d));
  gl_FragColor = vec4(mix(c, low, smoothstep(-px, px, d)), 1.);
}`;
export function tear(host, paint, { need = .3, steps = 1, hint = true, onStep = () => {}, onStart = () => {}, onOpen = () => {} } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
  const gl = cv.getContext('webgl', { alpha: false, antialias: false }), pr = gl && gl.createProgram(); let ok = !!gl;
  if (gl) { for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); } gl.linkProgram(pr); ok = gl.getProgramParameter(pr, gl.LINK_STATUS); }
  if (!ok) { const c = document.createElement('canvas'); cv.replaceWith(c); let done = false, stage = 0; const go = () => { c.width = c.clientWidth; c.height = c.clientHeight; c.getContext('2d').drawImage(paint(c.width, c.height, stage)[done ? 1 : 0], 0, 0); }; go(); addEventListener('resize', go); const all = () => { if (done) return; if (!stage) onStart(); if (stage < steps - 1) { stage++; go(); onStep(stage); return; } done = true; go(); onStep(stage + 1); onOpen(); }; host.addEventListener('pointerdown', (e) => e.target.closest('a,button,.panel') || all()); return { all }; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const pos = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['res', 'mouse', 'from', 'open', 'pose', 'holes', 'T', 'A', 'B', 'M'].map((n) => [n, gl.getUniformLocation(pr, n)])), tex = ['T', 'A', 'B', 'M'].map((n, i) => { gl.uniform1i(u[n], i); return gl.createTexture(); }); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const load = (i, c) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
  const mask = document.createElement('canvas'), mg = mask.getContext('2d', { willReadFrequently: true }); let size = '', dirty = true, seen = true, opened = 0, begun = false, from = [0, 0], last = null, holes = [], q = Math.min(devicePixelRatio || 1, 1.5), slow = 0, n = 0, prev = 0, ghost = performance.now() + 1500, strokes = 0, stage = 0, rest = 0; const m = [0, 0], aim = [0, 0];
  const asp = () => cv.clientWidth / cv.clientHeight;
  function build() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || size === w + 'x' + h) return; size = w + 'x' + h; const k = Math.min(devicePixelRatio || 1, 1.5, Math.min(2560, gl.getParameter(gl.MAX_TEXTURE_SIZE)) / Math.max(w, h)); paint(Math.round(w * k), Math.round(h * k), stage).forEach((c, i) => load(i, c)); mask.height = 220; mask.width = Math.round(220 * w / h); mg.fillStyle = '#000'; mg.fillRect(0, 0, mask.width, 220); mg.globalCompositeOperation = 'lighten'; dirty = true; }
  // следующий лист: то, что открылось, становится верхом
  const turn = () => { stage++; opened = 0; last = null; strokes = 0; holes = []; rest = performance.now() + 500; size = ''; build(); if (still) draw(0); };
  const dab = (x, y, r) => { const X = (x / asp() + .5) * mask.width, Y = (.5 - y) * mask.height, R = r * mask.height, s = mg.createRadialGradient(X, Y, 0, X, Y, R); s.addColorStop(0, '#fff'); s.addColorStop(1, '#000'); mg.fillStyle = s; mg.beginPath(); mg.arc(X, Y, R, 0, 7); mg.fill(); dirty = true; };
  const share = () => { const d = mg.getImageData(0, 0, mask.width, mask.height).data; let c = 0, t = 0; for (let i = 0; i < d.length; i += 52) { t++; if (d[i] > 107) c++; } return c / t; };
  function all(p) { if (opened) return; if (p) from = p; opened = performance.now(); if (!begun) { begun = true; onStart(); } setTimeout(() => onStep(stage + 1), still ? 0 : 420); if (stage < steps - 1) setTimeout(turn, still ? 0 : 1550); else setTimeout(onOpen, still ? 0 : 750); if (still) requestAnimationFrame(draw); }
  function draw(now) {
    const W = Math.round(cv.clientWidth * q), H = Math.round(cv.clientHeight * q); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
    if (dirty) { load(3, mask); dirty = false; } holes = holes.filter((h) => now - h.at < h.life); const data = new Float32Array(24); holes.slice(-8).forEach((h, i) => { const a = (now - h.at) / h.life; data.set([h.x, h.y, a < 0 ? 0 : h.r * Math.sin(Math.PI * Math.min(1, a)) ** .7], i * 3); });
    m[0] += (aim[0] - m[0]) * .06; m[1] += (aim[1] - m[1]) * .06; const k = !opened ? 0 : still ? 1 : Math.min(1, (now - opened) / 1500);
    gl.uniform2f(u.res, W, H); gl.uniform2f(u.mouse, m[0], m[1]); gl.uniform2f(u.from, ...from); gl.uniform1f(u.open, k * k * (3 - 2 * k)); gl.uniform1f(u.pose, still ? 0 : Math.floor(now / 520) % 2); gl.uniform3fv(u.holes, data); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function loop(now) { if (!seen) return; requestAnimationFrame(loop); const busy = holes.length || dirty || (opened && now - opened < 1700); if (!busy && now - prev < 40) return; if (busy && prev && now - prev < 400) { slow += now - prev; if (++n === 30) { if (slow / n > 26 && q > .6) q *= .8; n = slow = 0; } }
    if (hint && !begun && now > ghost && !stage) { ghost = now + 4200; host.classList.remove('hinting'); void host.offsetWidth; host.classList.add('hinting'); for (let i = 0; i < 8; i++) holes.push({ x: (host.clientWidth > host.clientHeight * 1.05 ? .3 : 0) - .21 + i * .06, y: -.02 + Math.sin(i * .9) * .05, r: .075, life: 2300, at: now + i * 110 }); } prev = now; draw(now); }
  const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width - .5) * r.width / r.height, .5 - (e.clientY - r.top) / r.height]; };
  const paintTo = (e, big) => { if (opened || performance.now() < rest) return; const [x, y] = at(e); if (!begun) { begun = true; host.classList.remove('hinting'); onStart(); } const a = last || [x, y], L = Math.hypot(x - a[0], y - a[1]), k = Math.max(1, Math.ceil(L / .035)); for (let i = 1; i <= k; i++) dab(a[0] + (x - a[0]) * i / k, a[1] + (y - a[1]) * i / k, big ? .2 : .13 + Math.random() * .05); last = [x, y]; if (++strokes % 6 === 0 && share() > need) all([x, y]); if (still) draw(0); };
  host.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button,input,.panel')) return; last = null; paintTo(e, true); });
  host.addEventListener('pointermove', (e) => { const [x, y] = at(e); aim[0] = x / asp() * 2; aim[1] = y * 2; if (e.target.closest('a,button,input,.panel')) { last = null; return; } if (e.pointerType === 'mouse' || e.buttons) paintTo(e); }); host.addEventListener('pointerleave', () => (last = null)); host.addEventListener('pointerup', () => (last = null));
  build(); let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { build(); if (still) draw(0); }, 200); });
  if (still) draw(0); else { new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(loop); }).observe(cv); requestAnimationFrame(loop); }
  return { all, repaint: () => { size = ''; build(); } };
}
