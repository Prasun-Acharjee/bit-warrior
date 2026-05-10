import { describe, it, expect } from 'vitest';
import { initBattle } from '../../src/engine/combat';
import { mulberry32 } from '../../src/engine/random';
import type { Enemy, Card } from '../../src/engine/types';

const enemy: Enemy = {
  id: 'TEST_BUG',
  name: 'Test Bug',
  spriteId: 'test_bug',
  maxHp: 30,
  moves: [
    { intent: { kind: 'attack', damage: 5, label: 'Bite' }, weight: 1 },
  ],
  isBoss: false,
};

const cards: Record<string, Card> = {
  BIT_FLIP: { id: 'BIT_FLIP', name: 'Bit Flip', description: 'Deal 6.', cost: 1, type: 'attack', rarity: 'common', effects: [{ kind: 'damage', amount: 6, target: 'enemy' }] },
  SHIELD_WALL: { id: 'SHIELD_WALL', name: 'Shield Wall', description: 'Gain 5.', cost: 1, type: 'skill', rarity: 'common', effects: [{ kind: 'block', amount: 5 }] },
};

describe('initBattle', () => {
  it('initializes a battle ready for the first player turn', () => {
    const state = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 50, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'SHIELD_WALL'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(123),
    });

    expect(state.phase).toBe('playerTurn');
    expect(state.turn).toBe(1);
    expect(state.player.hp).toBe(50);     // carried from runState
    expect(state.player.maxHp).toBe(70);
    expect(state.player.energy).toBe(3);
    expect(state.player.energyMax).toBe(3);
    expect(state.player.statuses).toEqual([]);
    expect(state.enemy.id).toBe('TEST_BUG');
    expect(state.enemy.hp).toBe(30);
    expect(state.enemy.nextIntent).not.toBeNull();
    expect(state.hand).toHaveLength(5);
    expect(state.drawPile).toHaveLength(5);  // 10 - 5 drawn
    expect(state.discardPile).toEqual([]);
    expect(state.exhaustPile).toEqual([]);
  });

  it('handles small starter deck without crashing', () => {
    const state = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(1),
    });
    expect(state.hand).toHaveLength(2);
    expect(state.drawPile).toEqual([]);
  });
});
