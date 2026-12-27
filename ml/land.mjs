// Снимки лендинга: node ml/land.mjs <pc|phone> <a|b>
import { chromium } from 'playwright-core';
const [mode, part, l = 'ru'] = process.argv.slice(2), phone = mode === 'phone', b = await chromium.launch({ channel: 'msedge' }), c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 860 }, hasTouch: phone, isMobile: phone }), p = await c.newPage(), bad = [];
p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text() + ' ' + (m.location().url || '')));
await p.addInitScript((x) => { localStorage.tutinLang = x; }, l); await p.goto('http://localhost:8771/index.html'); await p.waitForTimeout(1800);
const shot = (n) => p.screenshot({ path: `ml/look/${mode}-${l}-${n}.png` });
if (part === 'a') { await shot('h0'); for (let i = 1; i <= 4; i++) { if (i === 2 && !phone) { for (let k = 0; k < 40; k++) await p.mouse.move(900 + Math.sin(k / 3) * 330, 200 + k * 12, { steps: 2 }); await shot('drag'); } await p.evaluate(() => document.querySelector('#rip1').click()); await p.waitForTimeout(2900); await shot('h' + i); } }
else {
  await p.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  for (const id of ['how', 'try', 'sim', 'scale', 'check', 'why', 'lim', 'last']) { await p.evaluate((x) => { const e = document.getElementById(x); if (!e.hidden) e.scrollIntoView(); }, id); await p.waitForTimeout(700); if (id === 'try') { await p.click('#go').catch(() => bad.push('go')); await p.waitForSelector('#out strong', { timeout: 15000 }).catch(() => bad.push('нет ответа')); await p.waitForTimeout(900); } await shot(id); }
  for (const k of [.05, .5, 1]) { await p.evaluate((q) => { const e = document.querySelector('#pan'); scrollTo(0, e.offsetTop + (e.offsetHeight - innerHeight) * q); }, k); await p.waitForTimeout(500); await shot('pan' + k * 100); }
}
console.log(mode, part, l, 'прокрутка вбок:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'ошибки:', [...new Set(bad)].slice(0, 6)); await b.close();
