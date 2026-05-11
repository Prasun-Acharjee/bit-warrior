// src/content/enemies.ts
import type { Enemy, EnemyId } from '../engine/types';

export const enemies: Record<EnemyId, Enemy> = {
  // === Normal bugs ===
  NULL_PTR: {
    id: 'NULL_PTR', name: 'Null Pointer', spriteId: 'bug',
    maxHp: 20, isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 6, label: 'Bite' }, weight: 1, maxConsecutive: 2 },
      { intent: { kind: 'block', block: 5, label: 'Harden' }, weight: 1 },
    ],
  },
  OFF_BY_ONE: {
    id: 'OFF_BY_ONE', name: 'Off By One', spriteId: 'bug',
    maxHp: 18, isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 4, label: 'Jab' }, weight: 7 },
      { intent: { kind: 'debuff', applyStatus: { status: 'vulnerable', stacks: 1 }, label: 'Hex' }, weight: 3 },
    ],
  },
  RACE_COND: {
    id: 'RACE_COND', name: 'Race Condition', spriteId: 'bug',
    maxHp: 24, isBoss: false,
    moves: [
      // Implemented as a single 6-damage attack to keep within current Intent shape;
      // narratively "two attacks per turn" in the spec. Damage tuned to match.
      { intent: { kind: 'attack', damage: 6, label: 'Twin Strike' }, weight: 1 },
    ],
  },
  CACHE_MISS: {
    id: 'CACHE_MISS', name: 'Cache Miss', spriteId: 'bug',
    maxHp: 16, isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 8, label: 'Heavy Miss' }, weight: 1 },
      { intent: { kind: 'attack', damage: 2, label: 'Glance' }, weight: 1 },
    ],
  },
  DANGLING_REF: {
    id: 'DANGLING_REF', name: 'Dangling Ref', spriteId: 'bug',
    maxHp: 26, isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 5, label: 'Swipe' }, weight: 2 },
      { intent: { kind: 'debuff', applyStatus: { status: 'weak', stacks: 2 }, label: 'Curse' }, weight: 1 },
    ],
  },

  // === Bosses ===
  SEGFAULT: {
    id: 'SEGFAULT', name: 'Segfault', spriteId: 'SEGFAULT',
    maxHp: 70, isBoss: true,
    moves: [
      { intent: { kind: 'attack', damage: 12, label: 'Crash' }, weight: 1 },
      { intent: { kind: 'block', block: 10, label: 'Wall' }, weight: 1, maxConsecutive: 1 },
    ],
  },
  DEADLOCK: {
    id: 'DEADLOCK', name: 'Deadlock', spriteId: 'DEADLOCK',
    maxHp: 95, isBoss: true,
    moves: [
      { intent: { kind: 'attack', damage: 8, label: 'Lock' }, weight: 1, maxConsecutive: 1 },
      { intent: { kind: 'block', block: 8, label: 'Wait' }, weight: 1, maxConsecutive: 1 },
    ],
  },
  HEAP_CORRUPT: {
    id: 'HEAP_CORRUPT', name: 'Heap Corrupt', spriteId: 'HEAP_CORRUPT',
    maxHp: 110, isBoss: true,
    moves: [
      { intent: { kind: 'attack', damage: 9, label: 'Smear' }, weight: 1 },
      { intent: { kind: 'debuff', applyStatus: { status: 'vulnerable', stacks: 2 }, label: 'Taint' }, weight: 1, maxConsecutive: 2 },
    ],
  },
  STACK_SMASH: {
    id: 'STACK_SMASH', name: 'Stack Smash', spriteId: 'STACK_SMASH',
    maxHp: 140, isBoss: true,
    ramp: 2,                       // +2 attack damage per turn
    moves: [
      { intent: { kind: 'attack', damage: 5, label: 'Pile' }, weight: 1 },
    ],
  },
  KERNEL_OOPS: {
    id: 'KERNEL_OOPS', name: 'Kernel Oops', spriteId: 'KERNEL_OOPS',
    maxHp: 200, isBoss: true,
    phaseTwoBelowHpFraction: 0.5,
    moves: [
      { intent: { kind: 'attack', damage: 11, label: 'Crash' }, weight: 1 },
      { intent: { kind: 'block', block: 10, label: 'Reboot' }, weight: 1, maxConsecutive: 1 },
    ],
    phaseTwoMoves: [
      { intent: { kind: 'attack', damage: 9, label: 'Panic Strike' }, weight: 2 },
      { intent: { kind: 'attack', damage: 14, label: 'Kernel Fault' }, weight: 1 },
      { intent: { kind: 'debuff', applyStatus: { status: 'weak', stacks: 2 }, label: 'Corrupt Memory' }, weight: 1 },
    ],
  },
};
