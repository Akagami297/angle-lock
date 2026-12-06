export interface Floater { x: number; y: number; text: string; color: string; size: number; age: number; life: number }
export interface Particle { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string; r: number }
export interface Ring { x: number; y: number; age: number; life: number; color: string; r0: number; r1: number }

export class Fx {
  floaters: Floater[] = [];
  parts: Particle[] = [];
  rings: Ring[] = [];
  shake = 0;
  flash = 0;
  flashColor = '#ffffff';
  kick = 0;

  floater(x: number, y: number, text: string, color: string, size = 44, life = 1.1) {
    this.floaters.push({ x, y, text, color, size, age: 0, life });
  }
  burst(x: number, y: number, color: string, n = 22, speed = 420) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.25 + Math.random() * 0.75);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, age: 0, life: 0.4 + Math.random() * 0.4, color, r: 2 + Math.random() * 3.5 });
    }
  }
  ring(x: number, y: number, color: string, r0 = 10, r1 = 70, life = 0.35) {
    this.rings.push({ x, y, age: 0, life, color, r0, r1 });
  }
  update(dt: number) {
    for (const f of this.floaters) { f.age += dt; f.y -= 46 * dt; }
    this.floaters = this.floaters.filter((f) => f.age < f.life);
    for (const p of this.parts) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.vx *= 0.985; }
    this.parts = this.parts.filter((p) => p.age < p.life);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    this.flash = Math.max(0, this.flash - dt * 3.2);
    this.kick = Math.max(0, this.kick - dt * 7);
  }
  clear() { this.floaters = []; this.parts = []; this.rings = []; this.shake = 0; this.flash = 0; this.kick = 0; }
}
