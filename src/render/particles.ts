// src/render/particles.ts

export type ParticleKind = 'damage' | 'bit' | 'ring';

export interface Particle {
  /** Pixel position. */
  x: number;
  y: number;
  /** Velocity (px / sec). */
  vx: number;
  vy: number;
  /** Remaining life in ms. */
  life: number;
  /** Total life in ms when spawned (for fade calc). */
  totalLife: number;
  kind: ParticleKind;
  /** For 'damage' / 'bit' particles: the character(s) to draw. */
  text: string;
  /** For 'ring' particles: current radius in px. */
  radius?: number;
}

export interface SpawnInput {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // ms
  kind: ParticleKind;
  text?: string;
  radius?: number;
}

const GRAVITY = 200; // px/s² — for gentle damage-number fall (slows the float)

export class ParticlePool {
  private pool: (Particle | null)[];
  private count = 0;

  constructor(capacity: number) {
    this.pool = new Array<Particle | null>(capacity).fill(null);
  }

  activeCount(): number {
    return this.count;
  }

  spawn(input: SpawnInput): Particle | null {
    if (this.count >= this.pool.length) return null;
    const slot = this.pool.indexOf(null);
    if (slot === -1) return null;
    const p: Particle = {
      x: input.x,
      y: input.y,
      vx: input.vx,
      vy: input.vy,
      life: input.life,
      totalLife: input.life,
      kind: input.kind,
      text: input.text ?? '',
      ...(input.radius !== undefined ? { radius: input.radius } : {}),
    };
    this.pool[slot] = p;
    this.count++;
    return p;
  }

  /** Step every active particle by dtMs milliseconds. */
  tick(dtMs: number): void {
    const dt = dtMs / 1000;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p) continue;
      // Apply gravity (only to non-ring kinds)
      if (p.kind !== 'ring') p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'ring' && typeof p.radius === 'number') {
        p.radius += 200 * dt; // expand 200px/s
      }
      p.life -= dtMs;
      if (p.life <= 0) {
        this.pool[i] = null;
        this.count--;
      }
    }
  }

  forEachActive(fn: (p: Particle) => void): void {
    for (const p of this.pool) {
      if (p) fn(p);
    }
  }

  clear(): void {
    this.pool.fill(null);
    this.count = 0;
  }
}
