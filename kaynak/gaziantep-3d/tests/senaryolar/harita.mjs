/** Haritaya yakınlaşınca ayrıntılı karolar gelir. */
export default async ({ p, ok, shot }) => {
  await p.click('#basla'); const got = []; p.on('response', (r) => { if (/\/h\d+_\d\.json/.test(r.url())) got.push(r.status()); }); await p.keyboard.press('KeyM'); await p.waitForTimeout(500); await p.mouse.move(500, 350); for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, -300); await p.waitForTimeout(150); } await p.waitForTimeout(3000); await shot('yakin'); ok(got.length > 0 && got.every((s) => s === 200), `${got.length} ayrıntı dosyası geldi`);
};
