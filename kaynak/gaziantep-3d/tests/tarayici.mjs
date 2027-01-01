// Derlenmiş oyunu gerçek Chrome'da açar: node tests/tarayici.mjs [senaryo]. Önce: npm run build && npx vite preview --port 4199
import { chromium } from 'playwright-core';
const only = process.argv[2], out = process.env.OUT ?? '/tmp/s', mobile = only === 'mobil';
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(mobile ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1000, height: 600 } });
const p = await ctx.newPage(), errs = []; let bad = 0; p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/KHR_parallel_shader_compile|GPU stall|fonts\.g|ERR_/.test(m.text()) && !(only === "gbasiz" && m.location().url.includes("yukseklik-gba"))) errs.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => errs.push(String(e)));
const ok = (c, s) => { console.log(c ? 'TAMAM ' : 'HATA  ', s); if (!c) bad++; }, shot = (n) => p.screenshot({ path: `${out}/${only ?? 'x'}-${n}.png`, timeout: 60000 });
await p.route(/fonts\.g/, (r) => r.abort());
await p.addInitScript(() => localStorage.setItem('gaziantep3d', JSON.stringify({ mode: 'dusuk' }))); const t0 = Date.now(); await p.goto('http://localhost:4199/'); await p.waitForFunction(() => !document.querySelector('#basla').disabled, null, { timeout: 60000 }); console.log('açılış', Date.now() - t0, 'ms');
/** Kare döngüsünü beklemeden oyunu ileri sarar. */
const run = (s) => p.evaluate((n) => { const g = __g; let t = g.last; for (let i = 0; i < n; i++) { t += 1000 / 60; const r = g.renderer.render; g.renderer.render = () => {}; const fps = g.auto; g.auto = false; g.frame(t); g.auto = fps; g.renderer.render = r; } }, Math.round(s * 60));
const pose = () => p.evaluate(() => ({ ...__g.pose(), view: __g.view, on: __g.input.on, layer: __g.world.layer(__g.x, __g.z) }));
const S = await import(`./senaryolar/${only}.mjs`); await S.default({ p, ok, shot, run, pose, ctx }); for (const e of errs) console.log('KONSOL', e); ok(!errs.length, 'konsolda hata yok'); await b.close(); process.exit(bad ? 1 : 0);
