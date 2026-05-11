// src/engine/enemyAI.ts
import type { Enemy, Intent } from './types';
import type { Random } from './random';

export function pickIntent(
  enemy: Enemy,
  rng: Random,
  recent: Intent[],
  hpFraction = 1,
): Intent {
  const usePhaseTwo =
    enemy.phaseTwoBelowHpFraction !== undefined &&
    enemy.phaseTwoMoves !== undefined &&
    hpFraction <= enemy.phaseTwoBelowHpFraction;
  const movePool = usePhaseTwo ? enemy.phaseTwoMoves! : enemy.moves;

  const isAtCap = (moveIdx: number): boolean => {
    const move = movePool[moveIdx];
    if (!move?.maxConsecutive) return false;
    const tail = recent.slice(-move.maxConsecutive);
    if (tail.length < move.maxConsecutive) return false;
    return tail.every(t => t.label === move.intent.label);
  };

  const eligible = movePool.map((_, i) => i).filter(i => !isAtCap(i));
  const pool = eligible.length > 0 ? eligible : movePool.map((_, i) => i);
  const weights = pool.map(i => movePool[i]!.weight);
  const pickedIdx = pool[rng.pickWeighted(weights)]!;
  return movePool[pickedIdx]!.intent;
}
