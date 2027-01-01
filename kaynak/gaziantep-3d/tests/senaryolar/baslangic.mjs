/** Haritadaki her başlangıç yerine gidilir: oyuncu bina dışında, ayakta ve önü açık olmalı. */
export default async ({ p, ok, shot, run }) => {
  await p.click('#basla'); await run(0.3); const n = await p.evaluate(() => __g.region.spawns.length), from = +(process.env.BAS ?? 0), to = +(process.env.SON ?? n);
  for (let i = from; i < Math.min(n, to); i++) { if (process.env.YALNIZ && !process.env.YALNIZ.split(',').includes(String(i))) continue; await p.evaluate((i) => __ui.go(__g.region.spawns[i]), i); await p.waitForTimeout(400); await p.waitForFunction(() => document.querySelector('#gecis').hidden, null, { timeout: 60000 }); await run(0.5); const r = await p.evaluate((i) => { const g = __g, s = g.region.spawns[i]; return { ad: s.name, uzak: Math.round(Math.hypot(g.x - s.x, g.z - s.z)), ic: !!g.world.solidAt(g.x, g.y + 1, g.z), boom: +g.boom.toFixed(1) }; }, i); ok(!r.ic && r.uzak < 60, `${r.ad}: ${r.uzak} m, kamera ${r.boom} m`); await p.waitForTimeout(700); await shot(i); }
};
