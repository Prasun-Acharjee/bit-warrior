import { describe, it, expect } from 'vitest';
import { initBattle, playCard, endPlayerTurn, resolveEnemyIntent, endEnemyTurn } from '../../src/engine/combat';
import { mulberry32 } from '../../src/engine/random';
import type { Card, Enemy } from '../../src/engine/types';

const cards: Record<string, Card> = {
  BIT_FLIP: { id: 'BIT_FLIP', name: 'Bit Flip', description: 'Deal 6.', cost: 1, type: 'attack', rarity: 'common', effects: [{ kind: 'damage', amount: 6, target: 'enemy' }] },
  SHIELD_WALL: { id: 'SHIELD_WALL', name: 'Shield Wall', description: 'Gain 5.', cost: 1, type: 'skill', rarity: 'common', effects: [{ kind: 'block', amount: 5 }] },
};

const dummy: Enemy = {
  id: 'DUMMY', name: 'Dummy', spriteId: 'dummy', maxHp: 12, isBoss: false,
  moves: [
    { intent: { kind: 'attack', damage: 4, label: 'Tap' }, weight: 1 },
  ],
};

describe('full battle integration', () => {
  it('simulates a battle to victory by spamming BIT_FLIP', () => {
    let state = initBattle({
      enemy: dummy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 30, maxHp: 30 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(2024),
    });

    let turnGuard = 0;
    while (state.phase !== 'won' && state.phase !== 'lost' && turnGuard < 20) {
      // Play any BIT_FLIP we can afford
      while (state.phase === 'playerTurn') {
        const idx = state.hand.findIndex(c => c === 'BIT_FLIP');
        if (idx === -1) break;
        if (state.player.energy < 1) break;
        const after = playCard(state, idx, cards, mulberry32(turnGuard));
        if (after === state) break;
        state = after;
      }
      if (state.phase !== 'playerTurn') break; // won during a card play

      state = endPlayerTurn(state);
      state = resolveEnemyIntent(state);
      if (state.phase === 'lost') break;
      state = endEnemyTurn(state, dummy, mulberry32(turnGuard + 100));
      turnGuard++;
    }

    expect(state.phase).toBe('won');
    expect(state.enemy.hp).toBeLessThanOrEqual(0);
  });

  it('simulates a defeat when the player only blocks against a strong enemy', () => {
    const heavyHitter: Enemy = {
      id: 'HEAVY', name: 'Heavy', spriteId: 'h', maxHp: 999, isBoss: false,
      moves: [{ intent: { kind: 'attack', damage: 20, label: 'Smash' }, weight: 1 }],
    };

    let state = initBattle({
      enemy: heavyHitter,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 12, maxHp: 70 },
        deck: ['SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(99),
    });

    let turnGuard = 0;
    while (state.phase !== 'won' && state.phase !== 'lost' && turnGuard < 20) {
      while (state.phase === 'playerTurn') {
        const idx = state.hand.indexOf('SHIELD_WALL');
        if (idx === -1) break;
        if (state.player.energy < 1) break;
        state = playCard(state, idx, cards, mulberry32(turnGuard));
      }
      if (state.phase !== 'playerTurn') break;
      state = endPlayerTurn(state);
      state = resolveEnemyIntent(state);
      if (state.phase === 'lost') break;
      state = endEnemyTurn(state, heavyHitter, mulberry32(turnGuard + 100));
      turnGuard++;
    }

    expect(state.phase).toBe('lost');
    expect(state.player.hp).toBe(0);
  });
});
