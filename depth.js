// Объём: карточка наклоняется за курсором, слои внутри лежат на разной глубине (--z в CSS).
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover)').matches;
export function depth(root, sel, max = 9) {
  if (still || !fine) return; let q = 0, ev = null, on = null;
  const flat = () => { if (on) { on.style.setProperty('--rx', '0deg'); on.style.setProperty('--ry', '0deg'); on = null; } };
  root.addEventListener('pointermove', (e) => { ev = e; q ||= requestAnimationFrame(() => { q = 0; const c = ev.target.closest?.(sel); if (c !== on) flat(); if (!c) return; on = c; const r = c.getBoundingClientRect(); c.style.setProperty('--ry', `${(((ev.clientX - r.left) / r.width - .5) * max * 2).toFixed(1)}deg`); c.style.setProperty('--rx', `${((.5 - (ev.clientY - r.top) / r.height) * max * 1.4).toFixed(1)}deg`); }); }, { passive: true });
  root.addEventListener('pointerleave', flat);
}
