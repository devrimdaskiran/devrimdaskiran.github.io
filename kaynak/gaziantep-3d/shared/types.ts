/** tools/uret.py'nin yazdığı dosyaların biçimi. Yerel eksen: x doğu, z güney, y yukarı, metre. */
export const CHUNK = 250;
export const KERB = 0.14;
/** Zemin katmanları, uret.py ile aynı sıra. */
export const G = { ASPHALT: 0, PAVING: 1, WALK: 2, URBAN: 3, GRASS: 4, PLAZA: 5, BALLAST: 6, WATER: 7, PAINT: 8, KERB: 9, ROCK: 10, STEEL: 11, SOIL: 12 } as const;
export type Shop = [edge: number, name: string, kind: string];
export interface Building {
  /** Köşeler, parçanın köşesine göre desimetre: x0,z0,x1,z1,... */
  p: number[];
  f: number;
  /** Kat sayısı nereden: 0 haritadaki kayıt, 1 uydudan yükseklik tahmini, 2 taban alanından tahmin. */
  s: 0 | 1 | 2;
  k: 'ev' | 'tas' | 'cami' | 'kamu' | 'ticari' | 'hangar' | 'ozel';
  /** Kurum: 1 resmî, 2 hastane, 3 okul. */ q?: 1 | 2 | 3;
  /** Kenar başına: 0 bitişik, 1 açık, 2 sokağa bakan. */
  e: string;
  y: number; t: number;
  r?: 1 | 2; c?: 1; d?: Shop[]; n?: string;
  /** İz yapay zekâ ile bulunmuş (Microsoft). */
  m?: 1;
}
export type Prop = [x: number, z: number, yaw: number, seed: number];
/** Parçanın JSON bölümü; ardından zemin baytları gelir (biçimi uret.py `chunk`). */
export interface ChunkFile { b: Building[]; p: { agac?: Prop[]; lamba?: Prop[]; araba?: Prop[]; duba?: Prop[]; cop?: Prop[]; bank?: Prop[] } }
export interface Region {
  id: string; name: string; origin: [number, number]; chunks: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Paket başına parça sayısı ve harita karosu başına parça sayısı (kenar). */ pack: number; tile: number;
  yb: number; cell: number; nx: number; nz: number; castle: number[] | null;
  spawns: { name: string; x: number; z: number; yaw: number }[];
  /** Sonradan yüklenir (yerler.json). */ streets: [string, number, number, number[][]][]; hoods: [string, number, number, string, number[]][]; places: [string, string, number, number][];
  stats: { bina: number; gercekKat: number; gba: number; ml: number; mekan: number; tunel: number; ust: number; kopru: number; sokak: number; mahalle: number };
}
/** Bir oyuncunun ağdan geçebilecek bütün durumu; çok oyunculu sürüm bunu gönderecek. */
export interface Pose { x: number; y: number; z: number; yaw: number; speed: number; car: number | null }
/** Trafik ağı, tools/trafik.py: şerit = [bitiş düğümü, kavşak mı, hız m/s, noktalar dm, dar bölge ya da -1], dönüş = [şerit, şerit, noktalar dm]. */
export interface TrafficFile { lanes: [number, number, number, number[], number][]; turns: [number, number, number[]][] }
/** Yaya çizgileri, tools/yaya.py: [yoğunluk, noktalar dm]; bağlar çizgi ucu (sıra*2 baş, +1 son) başına. */
export interface WalkFile { paths: [number, number[]][]; links: number[][] }
