// src/engine/combat.ts
import type { CombatState, Enemy, RunState, Card, CardId, Intent } from './types';
import type { Random } from './random';
import { drawCards } from './deck';

export interface InitBattleArgs {
  enemy: Enemy;
  runState: RunState;
  cards: Record<CardId, Card>;
  rng: Random;
}

export function rollIntent(enemy: Enemy, rng: Random, recent: Intent[] = []): Intent {
  // Filter out moves that have hit maxConsecutive at the tail of `recent`
  const isAtCap = (moveIdx: number): boolean => {
    const move = enemy.moves[moveIdx];
    if (!move?.maxConsecutive) return false;
    const tail = recent.slice(-move.maxConsecutive);
    return tail.length === move.maxConsecutive
      && tail.every(t => t.label === move.intent.label);
  };

  const eligible = enemy.moves
    .map((_, i) => i)
    .filter(i => !isAtCap(i));

  const pool = eligible.length > 0 ? eligible : enemy.moves.map((_, i) => i);
  const weights = pool.map(i => enemy.moves[i]!.weight);
  const pickedIdx = pool[rng.pickWeighted(weights)]!;
  return enemy.moves[pickedIdx]!.intent;
}

export function initBattle(args: InitBattleArgs): CombatState {
  const { enemy, runState, rng } = args;

  const shuffledDeck = rng.shuffle(runState.deck);
  const piles = drawCards(
    { drawPile: shuffledDeck, hand: [], discardPile: [], exhaustPile: [] },
    5,
    rng,
  );

  return {
    turn: 1,
    phase: 'playerTurn',
    player: {
      hp: runState.player.hp,
      maxHp: runState.player.maxHp,
      energy: 3,
      energyMax: 3,
      statuses: [],
    },
    enemy: {
      id: enemy.id,
      hp: enemy.maxHp,
      maxHp: enemy.maxHp,
      statuses: [],
      nextIntent: rollIntent(enemy, rng),
    },
    drawPile: piles.drawPile,
    hand: piles.hand,
    discardPile: piles.discardPile,
    exhaustPile: piles.exhaustPile,
    enemyIntentHistory: [],
    log: [],
  };
}
