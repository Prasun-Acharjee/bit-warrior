import { describe, it, expect, beforeEach } from 'vitest';
import {
  spawnDamageNumber,
  spawnBitStream,
  spawnXorRing,
  applyScreenShake,
  initialScreenShake,
  startScreenShake,
} from '../../src/render/effects';
import { ParticlePool } from '../../src/render/particles';
import { clearCoords, setCoords } from '../../src/render/coords';

beforeEach(() => {
  clearCoords();
});

describe('spawnDamageNumber', () => {
  it('spawns one upward-moving particle at the sprite center', () => {
    setCoords('enemy', {
      origin: { x: 100, y: 100 },
      cellSize: { w: 10, h: 16 },
      cols: 12, rows: 8,
    });
    const pool = new ParticlePool(10);
    spawnDamageNumber(pool, 'enemy', 6);
    expect(pool.activeCount()).toBe(1);
    let captured: { vy: number; text: string } | null = null;
    pool.forEachActive(p => { captured = { vy: p.vy, text: p.text }; });
    expect(captured).not.toBeNull();
    expect(captured!.text).toBe('6');
    expect(captured!.vy).toBeLessThan(0); // upward
  });

  it('does nothing if sprite has no coords', () => {
    const pool = new ParticlePool(10);
    spawnDamageNumber(pool, 'unknown', 6);
    expect(pool.activeCount()).toBe(0);
  });
});

describe('spawnBitStream', () => {
  it('spawns multiple bit particles between two sprite centers', () => {
    setCoords('a', { origin: { x: 0,   y: 0 }, cellSize: { w: 10, h: 16 }, cols: 4, rows: 4 });
    setCoords('b', { origin: { x: 200, y: 0 }, cellSize: { w: 10, h: 16 }, cols: 4, rows: 4 });
    const pool = new ParticlePool(50);
    spawnBitStream(pool, 'a', 'b', 'mixed');
    expect(pool.activeCount()).toBeGreaterThan(0);
  });

  it('does nothing if either sprite is missing', () => {
    setCoords('a', { origin: { x: 0, y: 0 }, cellSize: { w: 10, h: 16 }, cols: 4, rows: 4 });
    const pool = new ParticlePool(50);
    spawnBitStream(pool, 'a', 'missing', 'mixed');
    expect(pool.activeCount()).toBe(0);
  });
});

describe('spawnXorRing', () => {
  it('spawns one ring particle centered on the sprite', () => {
    setCoords('enemy', {
      origin: { x: 0, y: 0 }, cellSize: { w: 10, h: 16 }, cols: 4, rows: 4,
    });
    const pool = new ParticlePool(10);
    spawnXorRing(pool, 'enemy');
    expect(pool.activeCount()).toBe(1);
    let radius = -1;
    pool.forEachActive(p => { radius = p.radius ?? -1; });
    expect(radius).toBeGreaterThanOrEqual(0);
  });
});

describe('applyScreenShake', () => {
  it('decays intensity linearly over duration', () => {
    const start = startScreenShake(1.0, 200);
    const after = applyScreenShake(start, 100);
    expect(after.elapsedMs).toBe(100);
    expect(after.intensity).toBeCloseTo(0.5); // half-elapsed = half-intensity
  });

  it('zeros out when elapsed exceeds duration', () => {
    const start = startScreenShake(1, 100);
    const after = applyScreenShake(start, 200);
    expect(after.intensity).toBe(0);
  });

  it('falloff is consistent across multiple steps', () => {
    let s = startScreenShake(1.0, 200);
    s = applyScreenShake(s, 50);
    expect(s.intensity).toBeCloseTo(0.75); // 1 × (1 - 50/200)
    s = applyScreenShake(s, 50);
    expect(s.intensity).toBeCloseTo(0.5);  // 1 × (1 - 100/200)
  });

  it('initialScreenShake is the no-shake state', () => {
    expect(initialScreenShake.intensity).toBe(0);
  });
});
