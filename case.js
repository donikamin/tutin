// Досье трубы: снимки из одного места (ближе 400 м) складываются вместе.
import { near } from './wind.js';
export function cases(l) { const out = []; for (const r of [...l].sort((a, b) => a.at - b.at)) { const c = out.find((x) => near([x.lat, x.lng], [r.lat, r.lng]) < .4); if (c) c.l.push(r); else out.push({ lat: r.lat, lng: r.lng, l: [r] }); } return out.filter((c) => c.l.length > 1).sort((a, b) => b.l.length - a.l.length); }
