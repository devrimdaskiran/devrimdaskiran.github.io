/** Araç ölçüleri. Bütün gövdeler iki dingilin ortasında, burnu -z yönünde durur. */
export interface Spec { half: number; width: number; axle: number; track: number; r: number; accel: number; brake: number; top: number; steer: number; cam: number; look: number; eye: [number, number, number]; lamp: [number, number, number] }
const oto: Spec = { half: 2.25, width: 0.95, axle: 1.37, track: 0.76, r: 0.32, accel: 5.2, brake: 9.5, top: 38, steer: 0.6, cam: 6.4, look: 1.5, eye: [-0.34, 1.19, 0.12], lamp: [0.5, 0.64, 0.8] };
export const SPECS = {
  oto,
  spor: { ...oto, accel: 8.4, brake: 11.5, top: 52, cam: 5.9, look: 1.25, width: 0.95, eye: [-0.34, 1.0, 0.25], lamp: [0.5, 0.56, 0.74] } as Spec,
  minibus: { half: 3.1, width: 1.05, axle: 1.85, track: 0.86, r: 0.36, accel: 3.6, brake: 8.5, top: 31, steer: 0.62, cam: 8.6, look: 2.1, eye: [-0.45, 1.85, -1.75], lamp: [0.72, 0.8, 1.0] } as Spec,
  otobus: { half: 6, width: 1.27, axle: 3.05, track: 1.05, r: 0.48, accel: 2.3, brake: 6.5, top: 24, steer: 0.75, cam: 13.5, look: 2.8, eye: [-0.62, 2.15, -5.05], lamp: [0.92, 0.78, 1.0] } as Spec,
  motor: { half: 1.05, width: 0.36, axle: 0.7, track: 0, r: 0.31, accel: 6.6, brake: 9, top: 36, steer: 0.55, cam: 4.8, look: 1.35, eye: [0, 1.62, 0.05], lamp: [0, 0.9, 0.82] } as Spec,
};
/** Gövdeyi kaplayan dairelerin orta çizgideki yerleri. */
export const spots = (s: Spec) => { const e = s.half - s.width, n = Math.max(2, Math.ceil((2 * e) / 1.5) + 1); return Array.from({ length: n }, (_, i) => -e + (2 * e * i) / (n - 1)); };
export const SPOTS = new Map(Object.values(SPECS).map((s) => [s, spots(s)]));
