import { chromium } from 'playwright-core'; import sharp from 'sharp';
const b = await chromium.launch({ channel: 'msedge' });
await Promise.all(['ru', 'kk', 'en'].map(async (l) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(); await p.addInitScript((x) => { localStorage.tutinLang = x; }, l);
  await p.goto('http://localhost:8771/app.html'); await p.setInputFiles('label.btn.two input', 'examples/3d8add9759.webp'); await p.waitForSelector('.ans'); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400); await sharp(await p.screenshot()).webp({ quality: 84 }).toFile(`shots/result-${l}.webp`); })); await b.close();
