// Снимки страниц: node ml/shot.mjs задания.json
import { execFileSync } from 'child_process'; import fs from 'fs';
const [name] = process.argv.slice(2), job = JSON.parse(fs.readFileSync(new URL('./shots.json', import.meta.url)))[name];
const pw = (...a) => execFileSync('playwright-cli', [`-s=t${name}`, ...a.map((x) => `"${x}"`)], { shell: true, encoding: 'utf8' });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync('ml/look', { recursive: true });
pw('open', 'about:blank', '--browser=msedge'); pw('resize', job.w, job.h); pw('goto', job.url); await nap(job.start || 2000);
let n = 0;
for (const s of job.steps) { if (s.js) { const o = pw('eval', `() => { ${s.js} }`); if (s.say) console.log(name, o.slice(0, 700)); } if (s.wait) await nap(s.wait); if (s.shot !== false) pw('screenshot', `--filename=ml/look/${name}${n++}.png`); }
console.log(name, pw('console', 'error').split('\n').slice(0, 6).join(' | ')); pw('close');
