// src/content/rewards.ts
import type { CardId, Rarity } from '../engine/types';
import type { Random } from '../engine/random';
import { worlds } from './worlds';
import { cards } from './cards';

/** All cards droppable from worlds 0..worldIndex (inclusive). */
export function getRewardPool(worldIndex: number): CardId[] {
  if (worldIndex < 0) return [];
  const idx = Math.min(worldIndex, worlds.length - 1);
  const out: CardId[] = [];
  for (let i = 0; i <= idx; i++) {
    const w = worlds[i];
    if (w) out.push(...w.rewardCards);
  }
  return out;
}

const NORMAL_WEIGHTS: Record<Rarity, number> = { common: 60, uncommon: 30, rare: 10 };
const BOSS_WEIGHTS:   Record<Rarity, number> = { common: 30, uncommon: 50, rare: 20 };

export function pickRewards(
  worldIndex: number,
  isBoss: boolean,
  rng: Random,
  count = 3,
): CardId[] {
  const pool = getRewardPool(worldIndex);
  if (pool.length === 0) return [];

  const weightsTable = isBoss ? BOSS_WEIGHTS : NORMAL_WEIGHTS;

  // Weighted, without replacement.
  const remaining = pool.slice();
  const picks: CardId[] = [];
  while (picks.length < count && remaining.length > 0) {
    const weights = remaining.map(id => {
      const card = cards[id];
      return card ? weightsTable[card.rarity] : 0;
    });
    const idx = rng.pickWeighted(weights);
    const card = remaining[idx];
    if (card) {
      picks.push(card);
      remaining.splice(idx, 1);
    }
  }
  return picks;
}
