import { clamp, ease } from '../world/geo';
import type { World } from '../world/world';
import { SPECS, SPOTS, type Spec } from './fleet';
/** Bizim araç modelimiz: burun yönünde itme, yanda sınırlı tutuş, yön açısı bisiklet formülüyle. x,z iki dingilin ortası; yaw 0 iken burun -z. */
const GRIP = 9, REVERSE = 8;
export interface CarState { x: number; y: number; z: number; yaw: number; vx: number; vz: number; vy: number; steer: number; pitch: number; roll: number; hit: number; spin: number; color: number; brake: boolean; spec: Spec; lean: number; /** Lastiğin kayması 0..1 ve tekerleklerin kilitlenmesi: iz ve duman için. */ slip: number; lock: boolean; /** Yaylanma: gazda kalkan, frende dalan burun ve virajda yatan gövde. */ dive: number; sway: number; /** Yol dışında mı. */ rough: boolean }
export const makeCar = (x: number, y: number, z: number, yaw: number, color: number, spec: Spec = SPECS.oto): CarState => ({ x, y, z, yaw, vx: 0, vz: 0, vy: 0, steer: 0, pitch: 0, roll: 0, hit: 0, spin: 0, color, brake: false, spec, lean: 0, slip: 0, lock: false, dive: 0, sway: 0, rough: false });
export const speedOf = (c: CarState) => -c.vx * Math.sin(c.yaw) - c.vz * Math.cos(c.yaw);
type Ground = Pick<World, 'ground' | 'push' | 'parkedNear' | 'posts' | 'bounds' | 'layer'>;
export function stepCar(c: CarState, gas: number, turn: number, hand: boolean, w: Ground, dt: number, others: { x: number; z: number; yaw: number; spec: Spec }[] = []) {
  const K = c.spec, base = K.axle * 2;
  const s = Math.sin(c.yaw), q = Math.cos(c.yaw); let f = -c.vx * s - c.vz * q, r = c.vx * q - c.vz * s; const lim = Math.min(K.steer, Math.atan((base * GRIP * 0.92) / Math.max(4, f * f)));
  c.steer += (-turn * lim - c.steer) * ease(turn ? 7 : 11, dt); const stop = gas * f < 0 && Math.abs(f) > 0.4; c.brake = stop || hand;
  const L = w.layer(c.x, c.z); c.rough = L === 4 || L === 10 || L === 12 || L === 6; const f0 = f;
  let a = stop ? Math.sign(gas) * K.brake * Math.abs(gas) : gas > 0 ? gas * K.accel * (1 - Math.max(0, f) / K.top) : f > -REVERSE ? gas * 3 : 0; a -= 9.81 * Math.sin(c.pitch) * (Math.abs(f) < 0.3 && !gas ? 0 : 1); f += a * dt;
  const drag = (0.25 + 0.0022 * f * f + (gas ? 0 : 0.9) + (hand ? 6 : 0) + (c.rough ? 1.1 + 0.011 * f * f : 0)) * dt; f = Math.abs(f) <= drag ? 0 : f - Math.sign(f) * drag; const slide = clamp((Math.abs(r) - 0.7) / 3, 0, 1), spin = gas > 0.9 && f > -0.2 && f < 5 && K.half < 2.5 ? 0.55 * (1 - f / 5) : 0; c.lock = (hand && Math.abs(f) > 2) || (stop && Math.abs(gas) > 0.9 && Math.abs(f) > 7); c.slip = Math.max(c.slip * Math.exp(-14 * dt), slide, c.lock ? 0.75 : 0, spin); const grip = (hand ? 0.32 : Math.abs(r) > 2.4 ? 0.6 : 1) * (c.rough ? 0.62 : 1) * GRIP * dt; r = Math.abs(r) <= grip ? 0 : r - Math.sign(r) * grip;
  const w0 = (f / base) * Math.tan(c.steer); c.yaw += w0 * dt * (hand && Math.abs(f) > 5 ? 1.5 : 1); const S = Math.sin(c.yaw), Q = Math.cos(c.yaw);
  // yön değişince hızın bir kısmı yana düşer: kayma buradan doğar
  const keep = hand ? 0.1 : 1, vx0 = c.vx, vz0 = c.vz; c.vx = -f * S + r * Q; c.vz = -f * Q - r * S; if (keep < 1 && Math.abs(f) > 5) { c.vx = vx0 + (c.vx - vx0) * Math.min(1, 3 * dt); c.vz = vz0 + (c.vz - vz0) * Math.min(1, 3 * dt); const l = Math.hypot(f, r) / Math.max(0.01, Math.hypot(c.vx, c.vz)); c.vx *= l; c.vz *= l; }
  c.x += c.vx * dt; c.z += c.vz * dt; c.spin += (f / K.r) * dt;
  const kick = (px: number, pz: number, at: number) => { const l = Math.hypot(px, pz); if (l < 1e-5) return; c.x += px; c.z += pz; const nx = px / l, nz = pz / l, v = c.vx * nx + c.vz * nz; c.yaw += clamp((px * Q - pz * S) * -at * 0.12 * (2.25 / K.half) ** 2, -0.06, 0.06); if (v < 0) { c.hit = Math.max(c.hit, -v); c.vx -= nx * v * 1.15; c.vz -= nz * v * 1.15; c.vx *= 0.985; c.vz *= 0.985; } };
  for (const o of SPOTS.get(K)!) {
    const X = () => c.x - Math.sin(c.yaw) * o, Z = () => c.z - Math.cos(c.yaw) * o; kick(...w.push(X(), Z(), K.width, c.y, 1.4), o);
    const round = (x: number, z: number, R: number) => { const dx = X() - x, dz = Z() - z, d = Math.hypot(dx, dz); if (d < R && d > 1e-4) kick((dx / d) * (R - d), (dz / d) * (R - d), o); }; const body = (x: number, z: number, yaw: number, o2: Spec) => { for (const k of SPOTS.get(o2)!) round(x - Math.sin(yaw) * k, z - Math.cos(yaw) * k, (K.width + o2.width) * 0.96); };
    for (const p of w.parkedNear(X(), Z(), 5)) body(p.x, p.z, p.yaw, SPECS.oto); for (const p of others) if ((p as unknown) !== c && Math.abs(p.x - c.x) + Math.abs(p.z - c.z) < K.half + p.spec.half + 6) body(p.x, p.z, p.yaw, p.spec); for (const [x, z, R] of w.posts(X(), Z(), 1.6)) round(x, z, R + K.width);
  }
  const b = w.bounds; c.x = clamp(c.x, b.minX + 3, b.maxX - 3); c.z = clamp(c.z, b.minZ + 3, b.maxZ - 3);
  const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), h = (u: number, v: number) => w.ground(c.x - sn * u + cs * v, c.z - cs * u - sn * v), [fl, fr, rl, rr] = [h(K.axle, -K.track), h(K.axle, K.track), h(-K.axle, -K.track), h(-K.axle, K.track)] as [number, number, number, number], y = (fl + fr + rl + rr) / 4;
  c.vy -= 9.81 * dt; c.y += c.vy * dt; if (c.y <= y + 0.02) { c.y += (y - c.y) * ease(22, dt); if (c.y < y - 0.12) c.y = y - 0.12; c.vy = Math.max(c.vy, -0.5); c.vy = 0; const k = ease(12, dt); c.pitch += (Math.atan2((fl + fr - rl - rr) / 2, base) - c.pitch) * k; c.roll += (Math.atan2((fr + rr - fl - rl) / 2, Math.max(1, K.track * 2)) - c.roll) * k; }
  if (K.track && dt > 0) { const k = ease(6, dt), g = K.half > 2.5 ? 0.6 : 1; c.dive += (clamp((f - f0) / dt / 9.81, -1, 1) * 0.05 * g - c.dive) * k; c.sway += (clamp((f * w0) / 9.81, -1, 1) * -0.06 * g - c.sway) * k; }
  c.lean += ((K.track ? 0 : clamp(Math.atan((f * w0) / 9.81), -0.75, 0.75)) - c.lean) * ease(7, dt);
}
