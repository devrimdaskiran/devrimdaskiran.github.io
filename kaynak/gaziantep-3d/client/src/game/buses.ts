import { hash } from '../world/geo';
/** Gerçek otobüs hatları (tools/otobus.py, belediyenin açık verisi). yollar: [hat, şeritler, [[sıradaki yeri, s dm, durak]...]] */
export interface LinesFile { hatlar: [string, string, number, number][]; yollar: [number, number[], [number, number, number][]][]; duraklar: [string, number, number, number[]][]; baglar: [number, number, number[]][] }
export class Buses {
  /** Şerit -> [yol, sıradaki yeri] */ private readonly on = new Map<number, [number, number][]>(); readonly links = new Map<string, number[]>(); /** Durağın bağlı olduğu şerit ve yeri. */ readonly spot = new Map<number, [number, number]>(); /** Otobüs durağa yanaşınca çağrılır. */ onStop: ((stop: number, bus: { x: number; z: number; yaw: number; half: number; width: number }) => void) | null = null; served = 0;
  constructor(readonly f: LinesFile) { f.yollar.forEach(([, l, h], w) => { l.forEach((i, k) => { const a = this.on.get(i); if (a) a.push([w, k]); else this.on.set(i, [[w, k]]); }); for (const [k, s, d] of h) if (!this.spot.has(d)) this.spot.set(d, [l[k]!, s / 10]); }); for (const [a, b, p] of f.baglar) this.links.set(`${a}_${b}`, p); }
  has(lane: number) { return this.on.has(lane); }
  /** Bu şeritten geçen hatlardan birini sefer sayısına göre seçer. */
  choose(lane: number, r: number): [number, number] | null { const l = this.on.get(lane)?.filter(([w, k]) => this.f.yollar[w]![1].length - k > 3); if (!l?.length) return null; // önünde yakın bir durak olan hat öne geçer: oyuncu otobüsü dururken de görsün
    const W = ([w, k]: [number, number]) => (4 + this.f.hatlar[this.f.yollar[w]![0]]![3]) * (this.f.yollar[w]![2].some((h) => h[0] > k && h[0] < k + 12) ? 10 : 1); let t = r * l.reduce((a, q) => a + W(q), 0); for (const q of l) { t -= W(q); if (t <= 0) return q; } return l[0]!; }
  line(way: number) { return this.f.yollar[way]![0]; } kind(way: number) { return this.f.hatlar[this.line(way)]![2]; }
  lane(way: number, k: number) { return this.f.yollar[way]![1][k] ?? -1; }
  /** Sıradaki durak: way üstünde k. şeritte s metreden sonrası. */
  next(way: number, k: number, s: number) { return this.f.yollar[way]![2].find((h) => h[0] === k && h[1] / 10 > s) ?? null; }
  wait(stop: number) { return 4 + hash(stop, 3.1) * 5; }
}
