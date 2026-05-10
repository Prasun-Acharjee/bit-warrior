import { describe, it, expect } from 'vitest';
import { calculateDamage, applyDamage, addStatus, getStatusStacks, tickStatuses } from '../../src/engine/statuses';
import type { StatusInstance } from '../../src/engine/types';

const makeStatuses = (s: StatusInstance[] = []) => s;

describe('calculateDamage', () => {
  it('returns base damage with no statuses', () => {
    expect(calculateDamage(10, [], [])).toBe(10);
  });

  it('reduces damage by 25% when attacker has WEAK', () => {
    const weak = makeStatuses([{ kind: 'weak', stacks: 1 }]);
    expect(calculateDamage(10, weak, [])).toBe(7); // floor(10 * 0.75) = 7
  });

  it('amplifies damage by 50% when target has VULNERABLE', () => {
    const vuln = makeStatuses([{ kind: 'vulnerable', stacks: 1 }]);
    expect(calculateDamage(10, [], vuln)).toBe(15);
  });

  it('applies WEAK then VULN multiplicatively', () => {
    const weak = makeStatuses([{ kind: 'weak', stacks: 1 }]);
    const vuln = makeStatuses([{ kind: 'vulnerable', stacks: 1 }]);
    // 10 * 0.75 = 7.5, * 1.5 = 11.25, floor = 11
    expect(calculateDamage(10, weak, vuln)).toBe(11);
  });

  it('block is irrelevant to calculateDamage (handled by applyDamage)', () => {
    expect(calculateDamage(10, [], [])).toBe(10);
  });
});

describe('applyDamage', () => {
  it('subtracts from block first then HP', () => {
    const target = { hp: 50, maxHp: 50, statuses: makeStatuses([{ kind: 'block', stacks: 8 }]) };
    const result = applyDamage(target, 10);
    expect(result.hp).toBe(48);
    expect(getStatusStacks(result.statuses, 'block')).toBe(0);
  });

  it('removes block fully if damage exceeds it', () => {
    const target = { hp: 50, maxHp: 50, statuses: makeStatuses([{ kind: 'block', stacks: 3 }]) };
    const result = applyDamage(target, 10);
    expect(result.hp).toBe(43);
    expect(getStatusStacks(result.statuses, 'block')).toBe(0);
  });

  it('reduces only block if damage less than block', () => {
    const target = { hp: 50, maxHp: 50, statuses: makeStatuses([{ kind: 'block', stacks: 10 }]) };
    const result = applyDamage(target, 4);
    expect(result.hp).toBe(50);
    expect(getStatusStacks(result.statuses, 'block')).toBe(6);
  });

  it('does not drive hp below 0', () => {
    const target = { hp: 5, maxHp: 50, statuses: [] };
    const result = applyDamage(target, 999);
    expect(result.hp).toBe(0);
  });
});

describe('addStatus / getStatusStacks', () => {
  it('addStatus appends a new status', () => {
    const out = addStatus([], { kind: 'weak', stacks: 2 });
    expect(out).toEqual([{ kind: 'weak', stacks: 2 }]);
  });

  it('addStatus stacks onto existing of same kind', () => {
    const start: StatusInstance[] = [{ kind: 'weak', stacks: 2 }];
    const out = addStatus(start, { kind: 'weak', stacks: 3 });
    expect(getStatusStacks(out, 'weak')).toBe(5);
  });

  it('getStatusStacks returns 0 when status absent', () => {
    expect(getStatusStacks([], 'vulnerable')).toBe(0);
  });
});

describe('tickStatuses', () => {
  it('decrements VULNERABLE and WEAK by 1', () => {
    const start: StatusInstance[] = [
      { kind: 'vulnerable', stacks: 2 },
      { kind: 'weak', stacks: 1 },
    ];
    const out = tickStatuses(start);
    expect(getStatusStacks(out, 'vulnerable')).toBe(1);
    expect(getStatusStacks(out, 'weak')).toBe(0); // dropped
    expect(out.find(s => s.kind === 'weak')).toBeUndefined();
  });

  it('does NOT tick BLOCK (BLOCK is reset elsewhere by combat reducer)', () => {
    const start: StatusInstance[] = [{ kind: 'block', stacks: 5 }];
    const out = tickStatuses(start);
    expect(getStatusStacks(out, 'block')).toBe(5);
  });
});
