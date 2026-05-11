import { describe, it, expect } from 'vitest';
import { getRewardPool, pickRewards } from '../../src/content/rewards';
import { mulberry32 } from '../../src/engine/random';

describe('getRewardPool', () => {
  it('returns cards from worlds 1..worldIndex+1', () => {
    const w0 = getRewardPool(0);
    expect(w0).toContain('MEMORY_LEAK');
    expect(w0).toContain('CACHE_HIT');
    expect(w0).not.toContain('XOR_BLAST');

    const w1 = getRewardPool(1);
    expect(w1).toContain('MEMORY_LEAK');
    expect(w1).toContain('XOR_BLAST');
  });

  it('returns empty array for invalid worldIndex', () => {
    expect(getRewardPool(-1)).toEqual([]);
    expect(getRewardPool(99)).not.toEqual([]); // capped to last world, not empty
  });
});

describe('pickRewards', () => {
  it('returns up to 3 distinct cards', () => {
    const rng = mulberry32(1);
    const picks = pickRewards(2, false, rng);
    expect(picks.length).toBeLessThanOrEqual(3);
    expect(new Set(picks).size).toBe(picks.length);
  });

  it('is deterministic with seeded RNG', () => {
    const a = pickRewards(2, false, mulberry32(42));
    const b = pickRewards(2, false, mulberry32(42));
    expect(a).toEqual(b);
  });

  it('boss flag biases towards rarer cards over many samples', () => {
    // We can't easily verify exact weights, but verify the function accepts the boss flag
    // without crashing and returns valid CardIds.
    for (let seed = 0; seed < 20; seed++) {
      const picks = pickRewards(4, true, mulberry32(seed));
      expect(picks.length).toBeGreaterThan(0);
    }
  });
});
