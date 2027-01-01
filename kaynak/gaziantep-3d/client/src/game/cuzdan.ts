/** Oyuncunun cebi: para, giysi, enerji ve iş sayısı. Yalnız bu tarayıcıda saklanır. */
export interface Cep { para: number; is: number; kazanc: number; giysi: [string, number]; bilgi: number[]; /** Alınan hediyelikler. */ hatira: string[]; /** Satın alınan araç, ekipman ve ev eşyaları. */ sahip: string[]; ev: Ev | null }
export interface Ev { x: number; z: number; nx: number; nz: number; yer: string; fiyat: number }
const K = 'gaziantep3d-cep', ILK: Cep = { para: 250, is: 0, kazanc: 0, giysi: ['adam', 0.41], bilgi: [], hatira: [], sahip: [], ev: null };
/** Otomobil herkesin; gerisi alınır. */
export const ARAC: Record<string, number> = { otomobil: 0, motosiklet: 600, taksi: 1500, minibus: 2500, otobus: 4000, spor: 6000 };
export const EKIPMAN: [string, string, number, string][] = [['canta', 'Büyük kurye çantası', 400, 'Her teslimatta ücret %25 artar'], ['ayakkabi', 'Koşu ayakkabısı', 500, 'Hep %15 daha hızlı koşarsın'], ['termos', 'Termoslu çanta', 800, 'Teslim süresi %30 uzar']];
export const ESYA: [string, string, number][] = [['hali', 'Antep kilimi', 300], ['bitki', 'Saksı bitkileri', 150], ['tablo', 'Kale tabloları', 250], ['koltuk', 'Koltuk takımı', 900], ['kitaplik', 'Kitaplık', 700], ['tv', 'Televizyon', 1200], ['bakir', 'Bakır köşesi', 600]];
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
const evOku = (e: unknown): Ev | null => { const q = e as Ev | null; return q && [q.x, q.z, q.nx, q.nz, q.fiyat].every(Number.isFinite) ? { x: q.x, z: q.z, nx: q.nx, nz: q.nz, yer: String(q.yer ?? ''), fiyat: q.fiyat } : null; };
export class Cuzdan {
  readonly c: Cep; /** Enerjinin biteceği oyun saniyesi. */ enerji = 0; onChange: ((fark: number) => void) | null = null;
  constructor() { let v: Partial<Cep> = {}; try { v = (JSON.parse(localStorage.getItem(K) ?? '{}') ?? {}) as Partial<Cep>; } catch { /* bozuk kayıt baştan başlar */ } this.c = { para: num(v.para, ILK.para), is: num(v.is, 0), kazanc: num(v.kazanc, 0), giysi: Array.isArray(v.giysi) && typeof v.giysi[0] === 'string' && typeof v.giysi[1] === 'number' ? [v.giysi[0], v.giysi[1]] : ILK.giysi, bilgi: Array.isArray(v.bilgi) ? v.bilgi.filter((n) => Number.isInteger(n)) : [], hatira: Array.isArray(v.hatira) ? v.hatira.filter((n) => typeof n === 'string').slice(0, 60) : [], sahip: Array.isArray(v.sahip) ? v.sahip.filter((n) => typeof n === 'string') : [], ev: evOku(v.ev) }; }
  save() { try { localStorage.setItem(K, JSON.stringify(this.c)); } catch { /* gizli pencerede saklanmaz */ } }
  ekle(n: number) { this.c.para = Math.max(0, this.c.para + Math.round(n)); this.save(); this.onChange?.(n); }
  var_(k: string) { return this.c.sahip.includes(k) || ARAC[k] === 0; }
  /** Parası yeterse alır ve saklar. */
  al(k: string, fiyat: number) { if (this.var_(k)) return true; if (this.c.para < fiyat) return false; this.c.sahip.push(k); this.ekle(-fiyat); return true; }
  harca(n: number) { if (this.c.para < n) return false; this.ekle(-n); return true; }
}
export const tl = (n: number) => `${Math.round(n).toLocaleString('tr-TR')} TL`;
