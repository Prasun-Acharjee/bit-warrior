// src/content/cards.ts
import type { Card, CardId } from '../engine/types';

export const cards: Record<CardId, Card> = {
  // === Starter cards ===
  BIT_FLIP: {
    id: 'BIT_FLIP',
    name: 'Bit Flip',
    description: 'Deal 6 damage.',
    cost: 1, type: 'attack', rarity: 'common',
    effects: [{ kind: 'damage', amount: 6, target: 'enemy' }],
  },
  SHIELD_WALL: {
    id: 'SHIELD_WALL',
    name: 'Shield Wall',
    description: 'Gain 5 block.',
    cost: 1, type: 'skill', rarity: 'common',
    effects: [{ kind: 'block', amount: 5 }],
  },
  CORRUPTION: {
    id: 'CORRUPTION',
    name: 'Corruption',
    description: 'Deal 8 damage. Apply 2 Vulnerable.',
    cost: 2, type: 'attack', rarity: 'uncommon',
    effects: [
      { kind: 'damage', amount: 8, target: 'enemy' },
      { kind: 'applyStatus', status: 'vulnerable', stacks: 2, target: 'enemy' },
    ],
  },

  // === World 1: Memory Sector ===
  MEMORY_LEAK: {
    id: 'MEMORY_LEAK',
    name: 'Memory Leak',
    description: 'Apply 3 Weak.',
    cost: 1, type: 'skill', rarity: 'common',
    effects: [{ kind: 'applyStatus', status: 'weak', stacks: 3, target: 'enemy' }],
  },
  CACHE_HIT: {
    id: 'CACHE_HIT',
    name: 'Cache Hit',
    description: 'Draw 2 cards. Exhaust.',
    cost: 0, type: 'skill', rarity: 'uncommon', exhaust: true,
    effects: [{ kind: 'draw', count: 2 }],
  },

  // === World 2: Logic Gates ===
  XOR_BLAST: {
    id: 'XOR_BLAST',
    name: 'XOR Blast',
    description: 'Deal 4 damage to enemy. Take 2 damage.',
    cost: 2, type: 'attack', rarity: 'common',
    effects: [
      { kind: 'damage', amount: 4, target: 'enemy' },
      { kind: 'damage', amount: 2, target: 'self' },
    ],
  },
  AND_GATE: {
    id: 'AND_GATE',
    name: 'And Gate',
    description: 'If you have block, deal 4 damage. Gain 4 block.',
    cost: 1, type: 'attack', rarity: 'uncommon',
    effects: [
      { kind: 'conditional', condition: { kind: 'hasBlock' },
        then: [{ kind: 'damage', amount: 4, target: 'enemy' }] },
      { kind: 'block', amount: 4 },
    ],
  },

  // === World 3: Cache Layer ===
  OVERCLOCK: {
    id: 'OVERCLOCK',
    name: 'Overclock',
    description: 'Gain 2 energy. Exhaust.',
    cost: 0, type: 'skill', rarity: 'rare', exhaust: true,
    effects: [{ kind: 'gainEnergy', amount: 2 }],
  },
  PARITY_CHECK: {
    id: 'PARITY_CHECK',
    name: 'Parity Check',
    description: 'Gain 3 block. Draw 1 card.',
    cost: 1, type: 'skill', rarity: 'common',
    effects: [
      { kind: 'block', amount: 3 },
      { kind: 'draw', count: 1 },
    ],
  },

  // === World 4: Stack/Heap ===
  RECURSIVE_CALL: {
    id: 'RECURSIVE_CALL',
    name: 'Recursive Call',
    description: 'Deal 3 damage 3 times.',
    cost: 2, type: 'attack', rarity: 'uncommon',
    effects: [
      { kind: 'damage', amount: 3, target: 'enemy' },
      { kind: 'damage', amount: 3, target: 'enemy' },
      { kind: 'damage', amount: 3, target: 'enemy' },
    ],
  },
  BUFFER: {
    id: 'BUFFER',
    name: 'Buffer',
    description: 'Gain 8 block. Apply 1 Weak.',
    cost: 1, type: 'skill', rarity: 'uncommon',
    effects: [
      { kind: 'block', amount: 8 },
      { kind: 'applyStatus', status: 'weak', stacks: 1, target: 'enemy' },
    ],
  },

  // === World 5: Kernel Core ===
  KERNEL_PANIC: {
    id: 'KERNEL_PANIC',
    name: 'Kernel Panic',
    description: 'Deal damage equal to (energy spent × 5) to all. Exhaust.',
    cost: 'X', type: 'attack', rarity: 'rare', exhaust: true,
    effects: [
      { kind: 'damageScalingWith', source: 'energySpent', multiplier: 5, target: 'all' },
    ],
  },
  STACK_OVERFLOW: {
    id: 'STACK_OVERFLOW',
    name: 'Stack Overflow',
    description: 'Deal damage equal to discard size × 2. Exhaust.',
    cost: 3, type: 'attack', rarity: 'rare', exhaust: true,
    effects: [
      { kind: 'damageScalingWith', source: 'discardSize', multiplier: 2, target: 'enemy' },
    ],
  },
};

export const STARTER_DECK: CardId[] = [
  'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP',
  'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL',
  'CORRUPTION',
];

export const STARTER_HP = 70;
