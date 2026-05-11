// src/content/placeholder.ts
import type { Card, CardId, Enemy, EnemyId } from '../engine/types';

export const cards: Record<CardId, Card> = {
  BIT_FLIP: {
    id: 'BIT_FLIP',
    name: 'Bit Flip',
    description: 'Deal 6 damage.',
    cost: 1,
    type: 'attack',
    rarity: 'common',
    effects: [{ kind: 'damage', amount: 6, target: 'enemy' }],
  },
  SHIELD_WALL: {
    id: 'SHIELD_WALL',
    name: 'Shield Wall',
    description: 'Gain 5 block.',
    cost: 1,
    type: 'skill',
    rarity: 'common',
    effects: [{ kind: 'block', amount: 5 }],
  },
  CORRUPTION: {
    id: 'CORRUPTION',
    name: 'Corruption',
    description: 'Deal 8 damage. Apply 2 Vulnerable.',
    cost: 2,
    type: 'attack',
    rarity: 'uncommon',
    effects: [
      { kind: 'damage', amount: 8, target: 'enemy' },
      { kind: 'applyStatus', status: 'vulnerable', stacks: 2, target: 'enemy' },
    ],
  },
  MEMORY_LEAK: {
    id: 'MEMORY_LEAK',
    name: 'Memory Leak',
    description: 'Apply 3 Weak.',
    cost: 1,
    type: 'skill',
    rarity: 'common',
    effects: [{ kind: 'applyStatus', status: 'weak', stacks: 3, target: 'enemy' }],
  },
};

export const enemies: Record<EnemyId, Enemy> = {
  NULL_PTR: {
    id: 'NULL_PTR',
    name: 'Null Pointer',
    spriteId: 'bug',
    maxHp: 22,
    isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 6, label: 'Bite' }, weight: 1, maxConsecutive: 2 },
      { intent: { kind: 'block', block: 5, label: 'Harden' }, weight: 1 },
    ],
  },
};

export interface BattleNode {
  enemyId: EnemyId;
  isBoss: boolean;
}

export interface World {
  id: string;
  name: string;
  battles: BattleNode[];
}

export const worlds: World[] = [
  {
    id: 'memory-sector',
    name: 'Memory Sector',
    battles: [
      { enemyId: 'NULL_PTR', isBoss: false },
      { enemyId: 'NULL_PTR', isBoss: false },
      { enemyId: 'NULL_PTR', isBoss: true },
    ],
  },
];

export const STARTER_DECK: CardId[] = [
  'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP',
  'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL',
  'CORRUPTION',
];

/** Cards available as battle rewards. (Plan 4 will derive this from world drop pools.) */
export const REWARD_POOL: CardId[] = ['MEMORY_LEAK'];

export const STARTER_HP = 70;
