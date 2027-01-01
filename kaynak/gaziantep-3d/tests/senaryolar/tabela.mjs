/** Işık sütunu ve sokak tabelasının yakından görüntüsü. */
export default async ({ p, run }) => {
  await p.click('#basla'); await p.waitForFunction(() => __g.traffic && __g.world.marks.ready, null, { timeout: 60000 }); await p.evaluate(() => { __g.auto = false; }); await run(1);
  await p.keyboard.press('KeyT'); await run(0.2); await p.evaluate(async () => { const m = __g.missions.goal; await __g.go(m.x + 22, m.z + 6); __g.yaw = Math.atan2(-(m.x - __g.x), -(m.z - __g.z)); __g.pitch = 0.05; }); await run(1); await p.screenshot({ path: '/tmp/s/t-isik.png' });
  await p.evaluate(async () => { const q = __g.names.posts.filter((x) => x.at).sort((a, b) => Math.hypot(a.x - __g.x, a.z - __g.z) - Math.hypot(b.x - __g.x, b.z - __g.z))[0]; const f = [Math.sin(q.yaw), Math.cos(q.yaw)]; await __g.go(q.at[0] + f[0] * 6, q.at[2] + f[1] * 6, q.yaw); __g.yaw = Math.atan2(-(q.at[0] - __g.x), -(q.at[2] - __g.z)); __g.pitch = 0.12; }); await run(1.2); await p.screenshot({ path: '/tmp/s/t-tabela.png' });
};
