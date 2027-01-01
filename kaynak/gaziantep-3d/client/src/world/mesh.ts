/** Yüzey biriktirici: konum, normal, doku koordinatı, katman ve renk. Bina, kale ve araçların hepsi bununla kurulur. */
export interface MeshData { pos: Float32Array; nrm: Int8Array; uv: Float32Array; lay: Uint8Array; col: Uint8Array; idx: Uint32Array }
export type V3 = [number, number, number];
export type RGB = readonly [number, number, number];
export class Mesh {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; lay: number[] = []; col: number[] = []; idx: number[] = [];
  v(x: number, y: number, z: number, n: V3, u: number, w: number, layer: number, c: RGB, k = 1) {
    this.pos.push(x, y, z); this.nrm.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.uv.push(u, w); this.lay.push(layer); this.col.push(Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k), 255); return this.pos.length / 3 - 1;
  }
  /** Köşeler sırayla; yön normale göre düzeltilir. ao: alt iki köşenin koyuluğu. */
  quad(a: V3, b: V3, c: V3, d: V3, layer: number, col: RGB, u0 = 0, u1 = 1, v0 = 0, v1 = 1, ao = 1, out?: V3) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2]; let n: V3 = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; if (Math.hypot(...n) < 1e-6) { const p = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as V3, q = [d[0] - b[0], d[1] - b[1], d[2] - b[2]] as V3; n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; } const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; // iki köşesi çakışan dörtgen: köşegenlerden
    const flip = !!out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0; if (flip) n = [-n[0], -n[1], -n[2]];
    const i = this.v(...a, n, u0, v0, layer, col, ao), j = this.v(...b, n, u1, v0, layer, col, ao), k = this.v(...c, n, u1, v1, layer, col), m = this.v(...d, n, u0, v1, layer, col);
    if (flip) this.idx.push(i, k, j, i, m, k); else this.idx.push(i, j, k, i, k, m);
  }
  tri(a: V3, b: V3, c: V3, layer: number, col: RGB, uv: number[] = [0, 0, 1, 0, 0.5, 1], out: V3 = [0, 1, 0]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let n: V3 = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
    const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0; if (flip) n = [-n[0], -n[1], -n[2]];
    const i = this.v(...a, n, uv[0]!, uv[1]!, layer, col), j = this.v(...b, n, uv[2]!, uv[3]!, layer, col), k = this.v(...c, n, uv[4]!, uv[5]!, layer, col); this.idx.push(i, ...(flip ? [k, j] : [j, k]));
  }
  /** Yatay eksende (ux,uz) dönmüş kutu; merkez x,z ve taban y. */
  box(x: number, y: number, z: number, ux: number, uz: number, a: number, h: number, b: number, layer: number, col: RGB, top = layer, scale = 1) {
    const P = (s: number, t: number, q: number): V3 => [x + ux * a * s - uz * b * t, y + q * h, z + uz * a * s + ux * b * t];
    for (const [s, t, w] of [[1, 0, b], [-1, 0, b], [0, 1, a], [0, -1, a]] as const) { const A = s ? P(s, -1, 0) : P(-1, t, 0), B = s ? P(s, 1, 0) : P(1, t, 0), C = s ? P(s, 1, 1) : P(1, t, 1), D = s ? P(s, -1, 1) : P(-1, t, 1); this.quad(A, B, C, D, layer, col, 0, (w * 2) / scale, 0, h / scale, 1, [ux * s - uz * t, 0, uz * s + ux * t]); }
    this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), top, col, 0, (a * 2) / scale, 0, (b * 2) / scale, 1, [0, 1, 0]); if (y > 1.5) this.quad(P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0), layer, col, 0, 1, 0, 1, 0.6, [0, -1, 0]);
  }
  /** Döner yüzey: profil [yarıçap, yükseklik] çiftleri. */
  lathe(x: number, y: number, z: number, prof: [number, number][], seg: number, layer: number, col: RGB, scale = 1, smooth = true) {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [r0, h0] = prof[i]!, [r1, h1] = prof[i + 1]!, sl = Math.hypot(r1 - r0, h1 - h0) || 1, ny = (r0 - r1) / sl, nr = (h1 - h0) / sl;
      for (let k = 0; k < seg; k++) {
        const t0 = (k / seg) * Math.PI * 2, t1 = ((k + 1) / seg) * Math.PI * 2, tm = (t0 + t1) / 2, N = (t: number): V3 => [Math.cos(smooth ? t : tm) * nr, ny, Math.sin(smooth ? t : tm) * nr], R = Math.max(r0, r1), u0 = (t0 * R) / scale, u1 = (t1 * R) / scale;
        const a = this.v(x + Math.cos(t0) * r0, y + h0, z + Math.sin(t0) * r0, N(t0), u0, h0 / scale, layer, col), b = this.v(x + Math.cos(t1) * r0, y + h0, z + Math.sin(t1) * r0, N(t1), u1, h0 / scale, layer, col), c = this.v(x + Math.cos(t1) * r1, y + h1, z + Math.sin(t1) * r1, N(t1), u1, h1 / scale, layer, col), d = this.v(x + Math.cos(t0) * r1, y + h1, z + Math.sin(t0) * r1, N(t0), u0, h1 / scale, layer, col);
        if (r0 > 1e-3) this.idx.push(a, c, b); if (r1 > 1e-3) this.idx.push(a, d, c);
      }
    }
  }
  done(): MeshData { return { pos: new Float32Array(this.pos), nrm: new Int8Array(this.nrm), uv: new Float32Array(this.uv), lay: new Uint8Array(this.lay), col: new Uint8Array(this.col), idx: new Uint32Array(this.idx) }; }
}
