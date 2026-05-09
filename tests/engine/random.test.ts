import { describe, it, expect } from 'vitest';
import { mulberry32, type Random } from '../../src/engine/random';

describe('mulberry32', () => {
  it('produces deterministic sequence for the same seed', () => {
    const a: Random = mulberry32(42);
    const b: Random = mulberry32(42);
    const seqA = Array.from({ length: 5 }, () => a.next());
    const seqB = Array.from({ length: 5 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('produces different sequences for different seeds', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect(a.next()).not.toBe(b.next());
  });

  it('next() returns values in [0, 1)', () => {
    const r = mulberry32(123);
    for (let i = 0; i < 100; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('intRange(min, max) returns integers in [min, max)', () => {
    const r = mulberry32(99);
    for (let i = 0; i < 100; i++) {
      const v = r.intRange(5, 10);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThan(10);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it('pickWeighted returns one of the indices proportional to weights', () => {
    const r = mulberry32(7);
    const counts = [0, 0, 0];
    for (let i = 0; i < 10000; i++) {
      counts[r.pickWeighted([1, 2, 7])]!++;
    }
    // weight 7 should dominate, weight 1 should be rare
    expect(counts[2]!).toBeGreaterThan(counts[1]!);
    expect(counts[1]!).toBeGreaterThan(counts[0]!);
  });
});
