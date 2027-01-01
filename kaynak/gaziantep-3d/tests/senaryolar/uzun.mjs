/** Uzun oyun: aynı yerler iki tur gezilir; ikinci turda bellek, doku ve geometri sayısı büyümemeli. */
export default async ({ p, ok, run, ctx }) => {
  const yer = [[0, 0], [-4200, 1500], [3200, -2100], [-7600, 4100], [5200, 5200]];
  await p.click('#basla'); await run(0.3); await p.waitForFunction(() => __g.crowd && __g.traffic && __g.world.marks.ready && __ui.places, null, { timeout: 60000 });
  await p.evaluate(() => { __g.auto = false; }); const c = await ctx.newCDPSession(p); await c.send('HeapProfiler.enable'); const o = [], r0 = await p.evaluate(() => [__g.x, __g.z]);
  for (let t = 0; t < 3; t++) { for (const [dx, dz] of yer) { await p.evaluate(([x, z]) => { window.__ok = 0; __ui.go({ name: 'x', x, z, yaw: 0 }).then(() => { window.__ok = 1; }); }, [r0[0] + dx, r0[1] + dz]); await p.waitForFunction(() => window.__ok, null, { timeout: 60000 }); await run(4); }
    await p.waitForTimeout(500); await c.send('HeapProfiler.collectGarbage'); const { usedSize } = await c.send('Runtime.getHeapUsage');
    o.push(await p.evaluate((h) => { const i = __g.renderer.info; let n = 0; __g.scene.traverse(() => n++); return { mb: Math.round(h / 2 ** 20), geo: i.memory.geometries, doku: i.memory.textures, nesne: n, prog: i.programs.length }; }, usedSize)); console.log(t, JSON.stringify(o[t])); }
  const [, a, b] = o; ok(b.mb < a.mb * 1.08 + 5, `bellek ${a.mb} MB, sonra ${b.mb} MB`); ok(b.geo < a.geo * 1.05 + 10, `geometri ${a.geo}, sonra ${b.geo}`); ok(b.doku <= a.doku + 4, `doku ${a.doku}, sonra ${b.doku}`); ok(b.nesne < a.nesne * 1.05 + 20, `nesne ${a.nesne}, sonra ${b.nesne}`);
};
