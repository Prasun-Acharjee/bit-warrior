import { describe, it, expect } from 'vitest';
import { pickIntent } from '../../src/engine/enemyAI';
import { mulberry32 } from '../../src/engine/random';
import type { Enemy, Intent } from '../../src/engine/types';

const enemy: Enemy = {
  id: 'TEST', name: 'T', spriteId: 'x', maxHp: 10, isBoss: false,
  moves: [
    { intent: { kind: 'attack', damage: 6, label: 'Bite' }, weight: 1, maxConsecutive: 2 },
    { intent: { kind: 'block', block: 5, label: 'Harden' }, weight: 1 },
  ],
};

describe('pickIntent', () => {
  it('respects maxConsecutive (cannot pick attack 3rd time)', () => {
    const recent: Intent[] = [
      { kind: 'attack', damage: 6, label: 'Bite' },
      { kind: 'attack', damage: 6, label: 'Bite' },
    ];
    for (let seed = 0; seed < 50; seed++) {
      const picked = pickIntent(enemy, mulberry32(seed), recent);
      expect(picked.label).not.toBe('Bite');
    }
  });

  it('is deterministic with seeded RNG', () => {
    const a = pickIntent(enemy, mulberry32(7), []);
    const b = pickIntent(enemy, mulberry32(7), []);
    expect(a).toEqual(b);
  });

  it('falls back to all moves if every move is at cap', () => {
    const oneMove: Enemy = {
      ...enemy,
      moves: [{ intent: { kind: 'attack', damage: 1, label: 'Only' }, weight: 1, maxConsecutive: 1 }],
    };
    const recent: Intent[] = [{ kind: 'attack', damage: 1, label: 'Only' }];
    const picked = pickIntent(oneMove, mulberry32(0), recent);
    expect(picked.label).toBe('Only');
  });
});

describe('pickIntent — phaseTwoMoves', () => {
  it('uses phaseTwoMoves when hpFraction is at or below threshold', () => {
    const phaseEnemy: Enemy = {
      ...enemy,
      moves: [{ intent: { kind: 'attack', damage: 1, label: 'Phase1' }, weight: 1 }],
      phaseTwoBelowHpFraction: 0.5,
      phaseTwoMoves: [{ intent: { kind: 'attack', damage: 99, label: 'Phase2' }, weight: 1 }],
    };
    const phaseTwo = pickIntent(phaseEnemy, mulberry32(0), [], 0.4);
    expect(phaseTwo.label).toBe('Phase2');
    const phaseOne = pickIntent(phaseEnemy, mulberry32(0), [], 0.9);
    expect(phaseOne.label).toBe('Phase1');
  });
});
