// src/content/worlds.ts
import type { EnemyId, CardId } from '../engine/types';

export interface BattleNode {
  enemyId: EnemyId;
  isBoss: boolean;
}

export interface World {
  id: string;
  name: string;
  battles: BattleNode[];
  /** Cards droppable as rewards on completion of any battle in this world. */
  rewardCards: CardId[];
}

export const worlds: World[] = [
  {
    id: 'memory-sector',
    name: 'Memory Sector',
    battles: [
      { enemyId: 'NULL_PTR', isBoss: false },
      { enemyId: 'OFF_BY_ONE', isBoss: false },
      { enemyId: 'SEGFAULT', isBoss: true },
    ],
    rewardCards: ['MEMORY_LEAK', 'CACHE_HIT'],
  },
  {
    id: 'logic-gates',
    name: 'Logic Gates',
    battles: [
      { enemyId: 'RACE_COND', isBoss: false },
      { enemyId: 'OFF_BY_ONE', isBoss: false },
      { enemyId: 'DEADLOCK', isBoss: true },
    ],
    rewardCards: ['XOR_BLAST', 'AND_GATE'],
  },
  {
    id: 'cache-layer',
    name: 'Cache Layer',
    battles: [
      { enemyId: 'CACHE_MISS', isBoss: false },
      { enemyId: 'CACHE_MISS', isBoss: false },
      { enemyId: 'HEAP_CORRUPT', isBoss: true },
    ],
    rewardCards: ['OVERCLOCK', 'PARITY_CHECK'],
  },
  {
    id: 'stack-heap',
    name: 'Stack/Heap',
    battles: [
      { enemyId: 'DANGLING_REF', isBoss: false },
      { enemyId: 'DANGLING_REF', isBoss: false },
      { enemyId: 'STACK_SMASH', isBoss: true },
    ],
    rewardCards: ['RECURSIVE_CALL', 'BUFFER'],
  },
  {
    id: 'kernel-core',
    name: 'Kernel Core',
    battles: [
      { enemyId: 'KERNEL_OOPS', isBoss: true },
    ],
    rewardCards: ['KERNEL_PANIC', 'STACK_OVERFLOW'],
  },
];
