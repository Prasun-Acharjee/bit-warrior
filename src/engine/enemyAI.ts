// src/engine/enemyAI.ts
import type { Enemy, Intent } from './types';
import type { Random } from './random';

export function pickIntent(enemy: Enemy, rng: Random, recent: Intent[]): Intent {
  const isAtCap = (moveIdx: number): boolean => {
    const move = enemy.moves[moveIdx];
    if (!move?.maxConsecutive) return false;
    const tail = recent.slice(-move.maxConsecutive);
    if (tail.length < move.maxConsecutive) return false;
    return tail.every(t => t.label === move.intent.label);
  };

  const eligible = enemy.moves.map((_, i) => i).filter(i => !isAtCap(i));
  const pool = eligible.length > 0 ? eligible : enemy.moves.map((_, i) => i);
  const weights = pool.map(i => enemy.moves[i]!.weight);
  const pickedIdx = pool[rng.pickWeighted(weights)]!;
  return enemy.moves[pickedIdx]!.intent;
}
