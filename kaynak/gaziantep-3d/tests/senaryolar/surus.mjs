/** Göz denetimi: oyuncunun kullandığı araç, arkadan ve önden, gündüz ve gece. TUR, SAAT seçilir. */
export default async ({ p, shot, run }) => {
  await p.click('#basla'); await run(0.3); await p.waitForFunction(() => __g.crowd && __g.traffic, null, { timeout: 60000 });
  await p.evaluate(([k, h]) => { const g = __g; g.auto = false; g.world.setQuality('yuksek'); g.world.setHour(Number(h)); const a = g.traffic.nearLane(g.x, g.z, 160); g.traffic.cars.length = 0; g.driving = g.spawnCar(a.x, a.z, a.yaw, k === "taksi" ? 0xf2b705 : 0x2f4a6b, k === "taksi", k); g.x = a.x; g.z = a.z; g.yaw = a.yaw; }, [process.env.TUR ?? "sedan", process.env.SAAT ?? '16.5']); await run(1); await run(2.5); await shot('arka' + (process.env.AD ?? ''));
  await p.evaluate(() => { const g = __g; g.renderer.setAnimationLoop(null); const s = g.driving.s, c = g.camera, a = s.yaw + 0.55, d = s.spec.half + 4.5; g.driving.stop.visible = true; c.position.set(s.x - Math.sin(a) * d, s.y + 1.7, s.z - Math.cos(a) * d); c.lookAt(s.x, s.y + 0.7, s.z); c.updateMatrixWorld(); g.paint(); }); await shot('on' + (process.env.AD ?? ''));
};
