// Какие места снимка нейросеть приняла за облако дыма или пара.
export function eyes(src, heat, w, h, solid = true) {
  const G = Math.sqrt(heat.length), c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = w; c.height = h; m.width = m.height = G; const g = c.getContext('2d'), k = m.getContext('2d'), im = k.createImageData(G, G), s = [...heat].sort((a, b) => a - b), lo = s[s.length * .45 | 0], hi = s[s.length * .97 | 0];
  heat.forEach((v, i) => { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1))), q = t * t * (3 - 2 * t); im.data.set([255, 214 - q * 150, 70 - q * 45, q * (solid ? 235 : 190)], i * 4); }); k.putImageData(im, 0, 0);
  if (solid) { g.filter = 'grayscale(1) brightness(.5) contrast(1.1)'; g.drawImage(src, 0, 0, w, h); g.filter = 'none'; g.fillStyle = 'rgba(23,34,43,.45)'; g.fillRect(0, 0, w, h); } g.imageSmoothingQuality = 'high'; g.filter = `blur(${Math.round(w / G / 3)}px)`; g.drawImage(m, 0, 0, w, h); g.filter = 'none'; return c;
}
