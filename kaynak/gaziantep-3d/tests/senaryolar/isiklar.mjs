/** Işıklı bir kavşağa bakış. Yalnız göz denetimi. */
export default async function ({ p, shot, run }) {
  await p.click('#basla'); await run(0.3); await p.evaluate(() => { __g.auto = false; __g.world.setQuality('orta'); __ui.go({ name: 'x', x: -700, z: -30 }); }); await p.waitForTimeout(400); await p.waitForFunction(() => document.querySelector('#gecis').hidden, null, { timeout: 60000 }); await p.evaluate(() => __g.renderer.setAnimationLoop(null)); await run(16);
  const n = await p.evaluate(() => __g.traffic.signals.shown.length);
  for (let i = 0; i < Math.min(4, n); i++) { await p.evaluate((i) => { const g = __g, a = g.traffic.signals.shown[i], c = g.camera, s = Math.sin(a.yaw), k = Math.cos(a.yaw), y = g.world.ground(a.x, a.z); c.position.set(a.x + s * 13 + k * 1, y + 2.6, a.z + k * 13 - s * 1); c.lookAt(a.x - s * 6, y + 2, a.z - k * 6); c.updateMatrixWorld(); g.man.group.visible = false; g.traffic.draw(c.position); g.crowd.draw(c.position, 1); g.paint(); }, i); await shot(i); await run(6); }
}
