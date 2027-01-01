/**
 * Oyun içi hata bildirimi. Yer ve bakış yönü kendiliğinden eklenir, kişisel bilgi istenmez.
 * Gönderim sırası: artifact veritabanı (varsa), ayar.json'daki adres (anahtar varsa Web3Forms biçiminde), ikisi de yoksa bu cihazda bekler ve kopyalanabilir.
 */
export interface Bildirim { id: string; tur: string; metin: string; yer: string; x: number; z: number; enlem: number; boylam: number; yon: number; arac: string; zaman: string; surum: string }
interface Doc { set(v: unknown): Promise<unknown> }
type Db = { doc(p: string): Doc } | null;
const KEY = 'gaziantep3d-bildirim', SURUM = '11';
export const TURLER = ['Bina yanlış', 'Yol ya da kaldırım yanlış', 'Eksik yer', 'Ad yanlış', 'Oyun hatası', 'Öneri'];
/** Oyun ekseni (UTM 37K, Kale merkezli) -> yaklaşık enlem, boylam. */
export function konum(x: number, z: number): [number, number] { const g = (0.975 * Math.PI) / 180, E = x * Math.cos(g) + z * Math.sin(g), N = x * Math.sin(g) - z * Math.cos(g); return [+(37.0663 + N / 110970).toFixed(6), +(37.38334 + E / (111320 * Math.cos((37.0663 * Math.PI) / 180))).toFixed(6)]; }
export const bekleyen = (): Bildirim[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Bildirim[]; } catch { return []; } };
const sakla = (l: Bildirim[]) => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-50))); return true; } catch { return false; } };
const late = <T,>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
let yol: Promise<{ db: Db; adres: string; anahtar: string }> | undefined;
const bul = () => (yol ??= (async () => {
  const c = (window as unknown as { claude?: { use?(n: string): Promise<unknown> } }).claude; let db: Db = null; if (c?.use) try { db = (await late(c.use('db'), 8000)) as Db; } catch { /* yok */ }
  let adres = '', anahtar = ''; if (!db) try { const r = await fetch('./ayar.json', { cache: 'no-store' }); if (r.ok) { const a = (await r.json()) as { bildirim?: string; anahtar?: string }; adres = String(a.bildirim ?? ''); anahtar = String(a.anahtar ?? ''); } } catch { /* ayar yok */ } return { db, adres, anahtar };
})());
async function yolla(b: Bildirim): Promise<boolean> {
  try { const { db, adres, anahtar } = await bul(); if (db) { const t = await late(db.doc(`bildirim/${b.id}`).set({ ...b }).then(() => true), 10000); return t === true; } if (!adres) return false; const r = await late(fetch(adres, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(anahtar ? { access_key: anahtar, subject: `[Gaziantep 3D] ${b.tur}`, from_name: 'Gaziantep 3D', message: metin([b]), surum: b.surum } : b) }), 10000); return !!r && r.ok; } catch { return false; }
}
/** Önceden gidemeyenleri yeniden dener. */
export async function yenidenDene() { for (const b of bekleyen()) { if (!(await yolla(b))) return; sakla(bekleyen().filter((q) => q.id !== b.id)); } }
export async function bildir(b: Omit<Bildirim, 'id' | 'zaman' | 'surum' | 'enlem' | 'boylam'>): Promise<'gitti' | 'bekliyor' | 'saklanamadi'> {
  const [enlem, boylam] = konum(b.x, b.z), q: Bildirim = { ...b, enlem, boylam, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, zaman: new Date().toISOString(), surum: SURUM }; if (await yolla(q)) { void yenidenDene(); return 'gitti'; } return sakla([...bekleyen(), q]) ? 'bekliyor' : 'saklanamadi';
}
export const metin = (l: Bildirim[]) => l.map((b) => `[${b.tur}] ${b.metin}\nYer: ${b.yer} (${b.enlem}, ${b.boylam}; oyunda ${b.x}, ${b.z})\n${b.zaman}`).join('\n\n');
