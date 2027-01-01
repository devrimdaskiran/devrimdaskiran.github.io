import { clamp } from '../world/geo';
/** Klavye, fare ve parmak tek bir yerde toplanır; oyun yalnız bunu okur. */
export class Input {
  readonly keys = new Set<string>(); private readonly hits = new Set<string>(); lookX = 0; lookY = 0; wheel = 0; stick = { x: 0, y: 0 }; readonly hold = new Set<string>(); on = false; touch = matchMedia('(pointer: coarse)').matches; drag: ((dx: number, dy: number) => void) | null = null; tap: ((x: number, y: number) => void) | null = null;
  constructor(private readonly el: HTMLElement) {
    window.addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || !this.on) return; if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (!e.repeat) this.hits.add(e.code); this.keys.add(e.code); }); window.addEventListener('keyup', (e) => this.keys.delete(e.code)); window.addEventListener('blur', () => this.keys.clear());
    let last: PointerEvent | null = null, id = -1, moved = 0;
    el.addEventListener('pointerdown', (e) => { if (!this.on || id !== -1) return; id = e.pointerId; last = e; moved = 0; try { el.setPointerCapture(id); } catch { /* fare kilitliyken gerekmez */ } if (e.pointerType === 'mouse' && !this.drag) this.lock(); });
    el.addEventListener('pointermove', (e) => { if (!this.on) return; const locked = document.pointerLockElement === el; if (!locked && (e.pointerId !== id || !last)) return; const dx = locked ? e.movementX : e.clientX - last!.clientX, dy = locked ? e.movementY : e.clientY - last!.clientY; last = e; moved += Math.abs(dx) + Math.abs(dy); if (Math.abs(dx) > 300 || Math.abs(dy) > 300) return; if (this.drag) this.drag(dx, dy); else { const k = e.pointerType === 'touch' ? 2.4 : 1; this.lookX += dx * k; this.lookY += dy * k; } });
    const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; last = null; if (moved < 6) this.tap?.(e.clientX, e.clientY); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.wheel += clamp(e.deltaY, -120, 120); }, { passive: false }); el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  lock() { try { void Promise.resolve(this.el.requestPointerLock()).catch(() => {}); } catch { /* izin yoksa sürükleyerek bakılır */ } }
  free() { if (document.pointerLockElement) document.exitPointerLock(); this.keys.clear(); }
  hit(c: string) { return this.hits.delete(c); }
  press(c: string) { this.hits.add(c); }
  down(...c: string[]) { return c.some((k) => this.keys.has(k) || this.hold.has(k)); }
  get x() { return clamp((this.down('KeyD', 'ArrowRight') ? 1 : 0) - (this.down('KeyA', 'ArrowLeft') ? 1 : 0) + this.stick.x, -1, 1); }
  get y() { return clamp((this.down('KeyW', 'ArrowUp') ? 1 : 0) - (this.down('KeyS', 'ArrowDown') ? 1 : 0) + this.stick.y, -1, 1); }
  end() { this.hits.clear(); this.lookX = this.lookY = this.wheel = 0; }
}
