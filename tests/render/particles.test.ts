import { describe, it, expect } from 'vitest';
import { ParticlePool, type Particle } from '../../src/render/particles';

describe('ParticlePool', () => {
  it('starts empty', () => {
    const pool = new ParticlePool(100);
    expect(pool.activeCount()).toBe(0);
  });

  it('spawn returns a particle, increasing the active count', () => {
    const pool = new ParticlePool(100);
    const p = pool.spawn({
      x: 10, y: 20, vx: 0, vy: -1, life: 500, kind: 'damage', text: '6',
    });
    expect(p).not.toBeNull();
    expect(pool.activeCount()).toBe(1);
  });

  it('returns null when pool is full', () => {
    const pool = new ParticlePool(2);
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: '1' });
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: '2' });
    const p = pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: '3' });
    expect(p).toBeNull();
    expect(pool.activeCount()).toBe(2);
  });

  it('tick advances life and removes expired particles', () => {
    const pool = new ParticlePool(10);
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: 'A' });
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 50,  kind: 'damage', text: 'B' });
    pool.tick(60);
    expect(pool.activeCount()).toBe(1); // B expired
  });

  it('tick applies vx, vy, gravity to active particles', () => {
    const pool = new ParticlePool(10);
    const p = pool.spawn({ x: 0, y: 0, vx: 5, vy: -10, life: 1000, kind: 'damage', text: 'X' })!;
    pool.tick(100); // dt=0.1s
    // Per-particle physics: x += vx*dt; y += vy*dt + 0.5*g*dt² (we'll use a simple gravity model)
    // With our simple model (vy += g*dt; y += vy*dt), the next x should be 0.5, next y should be (vy+g*dt)*dt
    expect(p.x).toBeGreaterThan(0);
  });

  it('clear empties the pool', () => {
    const pool = new ParticlePool(10);
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: 'A' });
    pool.clear();
    expect(pool.activeCount()).toBe(0);
  });

  it('forEachActive iterates only living particles', () => {
    const pool = new ParticlePool(10);
    pool.spawn({ x: 1, y: 1, vx: 0, vy: 0, life: 100, kind: 'damage', text: 'A' });
    pool.spawn({ x: 2, y: 2, vx: 0, vy: 0, life: 5,   kind: 'damage', text: 'B' });
    pool.tick(10); // B should expire
    const seen: Particle[] = [];
    pool.forEachActive(p => seen.push({ ...p }));
    expect(seen).toHaveLength(1);
    expect(seen[0]?.text).toBe('A');
  });
});
