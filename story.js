import { NAME } from './words.js';
// Картинка для сторис: снимок, ступень и дата на бумажном листе. Место не печатаем.
const rnd = (n) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
export async function story({ blob, title, grade, sub, date, color }) {
  const W = 1080, H = 1920, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const [im, tex] = await Promise.all([createImageBitmap(blob), fetch('img/paper.webp').then((r) => r.blob()).then(createImageBitmap).catch(() => null)]); await Promise.all([document.fonts.load('850 100px Flex', title), document.fonts.load('600 40px Onest', date)]).catch(() => {});
  g.fillStyle = color; g.fillRect(0, 0, W, H); const y1 = 1180, edge = (dy) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); for (let i = 0; i <= 40; i++) g.lineTo(W - i / 40 * W, y1 + dy + 130 * (.5 - i / 40) + rnd(i + dy) * 34 + Math.sin(i * .8) * 14); g.closePath(); };
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = '#fbf7ee'; edge(20); g.fill(); g.restore(); g.save(); edge(0); g.clip(); const k = Math.max(W / im.width, 1290 / im.height); g.drawImage(im, (W - im.width * k) / 2, 0, im.width * k, im.height * k); g.restore();
  if (tex) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .8; g.fillStyle = g.createPattern(tex, 'repeat'); g.fillRect(0, y1 + 60, W, H); g.restore(); }
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; if ('fontStretch' in g) g.fontStretch = 'ultra-expanded'; let s = 190; do { g.font = `850 ${s}px Flex, Onest, sans-serif`; s -= 6; } while (g.measureText(title).width > W - 140); g.fillText(title, 66, 1490); g.font = '700 52px Onest, sans-serif'; g.fillText(sub, 70, 1578);
  if (grade != null) for (let i = 0; i < 5; i++) { g.fillStyle = i < grade ? '#17222b' : 'rgba(255,255,255,.85)'; g.fillRect(70 + i * 190, 1625, 176, 70); }
  g.fillStyle = '#fff'; g.font = '600 40px Onest, sans-serif'; g.fillText(date, 70, 1810); g.font = '850 60px Flex, Onest, sans-serif'; const w = g.measureText(NAME()).width; g.fillText(NAME(), W - 70 - w, 1814); return new Promise((r) => c.toBlob(r, 'image/png'));
}
