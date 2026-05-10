// src/engine/combat.ts
import type { CombatState, Enemy, RunState, Card, CardId, Intent, Effect, Condition, StatusInstance } from './types';
import type { Random } from './random';
import { drawCards as drawFromPiles, discardCard, moveToExhaust, discardHand } from './deck';
import { calculateDamage, applyDamage, addStatus, getStatusStacks, tickStatuses, clearBlock } from './statuses';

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
  const piles = drawFromPiles(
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

function checkCondition(state: CombatState, cond: Condition): boolean {
  switch (cond.kind) {
    case 'hasBlock':
      return getStatusStacks(state.player.statuses, 'block') > 0;
    case 'belowHpFraction':
      return state.player.hp / state.player.maxHp < cond.fraction;
    case 'enemyHasStatus':
      return getStatusStacks(state.enemy.statuses, cond.status) > 0;
  }
}

interface ApplyContext {
  energySpent: number;
  rng: Random;
}

function applyEffect(state: CombatState, effect: Effect, ctx: ApplyContext): CombatState {
  switch (effect.kind) {
    case 'damage': {
      if (effect.target === 'self') {
        // Self-damage bypasses WEAK/VULN
        const updatedPlayer = applyDamage(
          { hp: state.player.hp, maxHp: state.player.maxHp, statuses: state.player.statuses },
          effect.amount,
        );
        return { ...state, player: { ...state.player, hp: updatedPlayer.hp, statuses: updatedPlayer.statuses } };
      }
      // 'enemy' and 'all' — battles are 1v1 so 'all' currently degenerates to
      // hitting the single enemy. Multi-enemy battles would extend this branch.
      const dmg = calculateDamage(effect.amount, state.player.statuses, state.enemy.statuses);
      const updatedEnemy = applyDamage(
        { hp: state.enemy.hp, maxHp: state.enemy.maxHp, statuses: state.enemy.statuses },
        dmg,
      );
      let next: CombatState = { ...state, enemy: { ...state.enemy, hp: updatedEnemy.hp, statuses: updatedEnemy.statuses } };
      if (next.enemy.hp <= 0) next = { ...next, phase: 'won' };
      return next;
    }

    case 'block': {
      const statuses = addStatus(state.player.statuses, { kind: 'block', stacks: effect.amount });
      return { ...state, player: { ...state.player, statuses } };
    }

    case 'applyStatus': {
      const add: StatusInstance = { kind: effect.status, stacks: effect.stacks };
      if (effect.target === 'self') {
        return { ...state, player: { ...state.player, statuses: addStatus(state.player.statuses, add) } };
      }
      return { ...state, enemy: { ...state.enemy, statuses: addStatus(state.enemy.statuses, add) } };
    }

    case 'draw': {
      const piles = drawFromPiles(
        { drawPile: state.drawPile, hand: state.hand, discardPile: state.discardPile, exhaustPile: state.exhaustPile },
        effect.count,
        ctx.rng,
      );
      return { ...state, ...piles };
    }

    case 'gainEnergy': {
      return { ...state, player: { ...state.player, energy: state.player.energy + effect.amount } };
    }

    case 'exhaustHand': {
      return { ...state, hand: [], exhaustPile: [...state.exhaustPile, ...state.hand] };
    }

    case 'damageScalingWith': {
      let amount = 0;
      switch (effect.source) {
        case 'block':       amount = getStatusStacks(state.player.statuses, 'block') * effect.multiplier; break;
        case 'discardSize': amount = state.discardPile.length * effect.multiplier; break;
        case 'energySpent': amount = ctx.energySpent * effect.multiplier; break;
      }
      // 'enemy' and 'all' — battles are 1v1 so 'all' currently degenerates to
      // hitting the single enemy. Multi-enemy battles would extend this branch.
      const dmg = calculateDamage(amount, state.player.statuses, state.enemy.statuses);
      const updatedEnemy = applyDamage(
        { hp: state.enemy.hp, maxHp: state.enemy.maxHp, statuses: state.enemy.statuses },
        dmg,
      );
      let next: CombatState = { ...state, enemy: { ...state.enemy, hp: updatedEnemy.hp, statuses: updatedEnemy.statuses } };
      if (next.enemy.hp <= 0) next = { ...next, phase: 'won' };
      return next;
    }

    case 'conditional': {
      const branch = checkCondition(state, effect.condition) ? effect.then : (effect.else ?? []);
      return branch.reduce((s, e) => applyEffect(s, e, ctx), state);
    }

    default: {
      // Exhaustiveness check — TypeScript will flag this if a new Effect kind
      // is added but not handled above.
      const _exhaustive: never = effect;
      void _exhaustive;
      return state;
    }
  }
}

export function playCard(
  state: CombatState,
  handIndex: number,
  cards: Record<CardId, Card>,
  rng: Random,
): CombatState {
  if (state.phase !== 'playerTurn') return state;
  const cardId = state.hand[handIndex];
  if (cardId === undefined) return state;
  const card = cards[cardId];
  if (!card) return state;

  const energyCost = card.cost === 'X' ? state.player.energy : card.cost;
  if (state.player.energy < energyCost) return state;

  // Spend energy first
  let next: CombatState = { ...state, player: { ...state.player, energy: state.player.energy - energyCost } };

  // Move card to discard or exhaust
  const piles = card.exhaust
    ? moveToExhaust({ drawPile: next.drawPile, hand: next.hand, discardPile: next.discardPile, exhaustPile: next.exhaustPile }, handIndex)
    : discardCard({ drawPile: next.drawPile, hand: next.hand, discardPile: next.discardPile, exhaustPile: next.exhaustPile }, handIndex);
  next = { ...next, ...piles };

  // Apply each effect in order; bail early if battle ends mid-card
  const ctx: ApplyContext = { energySpent: energyCost, rng };
  for (const eff of card.effects) {
    next = applyEffect(next, eff, ctx);
    if (next.phase !== 'playerTurn') break;
  }

  return next;
}

export function endPlayerTurn(state: CombatState): CombatState {
  if (state.phase !== 'playerTurn') return state;
  const piles = discardHand({
    drawPile: state.drawPile, hand: state.hand,
    discardPile: state.discardPile, exhaustPile: state.exhaustPile,
  });
  return {
    ...state,
    phase: 'enemyTurn',
    player: { ...state.player, statuses: tickStatuses(state.player.statuses) },
    ...piles,
  };
}

function recordIntent(state: CombatState, intent: Intent): CombatState {
  return { ...state, enemyIntentHistory: [...state.enemyIntentHistory, intent].slice(-8) };
}

export function resolveEnemyIntent(state: CombatState): CombatState {
  const intent = state.enemy.nextIntent;
  if (!intent) return state;

  let next: CombatState;
  switch (intent.kind) {
    case 'attack': {
      const base = intent.damage ?? 0;
      const dmg = calculateDamage(base, state.enemy.statuses, state.player.statuses);
      const updated = applyDamage(
        { hp: state.player.hp, maxHp: state.player.maxHp, statuses: state.player.statuses },
        dmg,
      );
      next = { ...state, player: { ...state.player, hp: updated.hp, statuses: updated.statuses } };
      if (next.player.hp <= 0) next = { ...next, phase: 'lost' };
      break;
    }
    case 'block': {
      const amount = intent.block ?? 0;
      next = {
        ...state,
        enemy: { ...state.enemy, statuses: addStatus(state.enemy.statuses, { kind: 'block', stacks: amount }) },
      };
      break;
    }
    case 'buff': {
      if (!intent.applyStatus) return recordIntent(state, intent);
      next = {
        ...state,
        enemy: { ...state.enemy, statuses: addStatus(state.enemy.statuses, { kind: intent.applyStatus.status, stacks: intent.applyStatus.stacks }) },
      };
      break;
    }
    case 'debuff': {
      if (!intent.applyStatus) return recordIntent(state, intent);
      next = {
        ...state,
        player: { ...state.player, statuses: addStatus(state.player.statuses, { kind: intent.applyStatus.status, stacks: intent.applyStatus.stacks }) },
      };
      break;
    }
  }
  return recordIntent(next, intent);
}

export function endEnemyTurn(state: CombatState, enemy: Enemy, rng: Random): CombatState {
  if (state.phase !== 'enemyTurn') return state;

  // Tick enemy statuses
  const enemyStatuses = tickStatuses(state.enemy.statuses);

  // Reset player block, refresh energy
  const playerStatuses = clearBlock(state.player.statuses);

  // Redraw 5 cards
  const piles = drawFromPiles(
    { drawPile: state.drawPile, hand: state.hand, discardPile: state.discardPile, exhaustPile: state.exhaustPile },
    5,
    rng,
  );

  return {
    ...state,
    turn: state.turn + 1,
    phase: 'playerTurn',
    player: { ...state.player, energy: state.player.energyMax, statuses: playerStatuses },
    enemy: { ...state.enemy, statuses: enemyStatuses, nextIntent: rollIntent(enemy, rng, state.enemyIntentHistory) },
    ...piles,
  };
}
