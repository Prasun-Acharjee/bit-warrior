import { describe, it, expect } from 'vitest';
import type { Card, Effect, StatusKind, Enemy, CombatState, RunState, SaveData } from '../../src/engine/types';

describe('engine types', () => {
  it('a Card with damage effect is well-formed', () => {
    const card: Card = {
      id: 'BIT_FLIP',
      name: 'Bit Flip',
      description: 'Deal 6 damage.',
      cost: 1,
      type: 'attack',
      rarity: 'common',
      effects: [{ kind: 'damage', amount: 6, target: 'enemy' }],
    };
    expect(card.effects[0]?.kind).toBe('damage');
  });

  it('a conditional effect can wrap other effects', () => {
    const e: Effect = {
      kind: 'conditional',
      condition: { kind: 'hasBlock' },
      then: [{ kind: 'damage', amount: 4, target: 'enemy' }],
    };
    expect(e.kind).toBe('conditional');
  });

  it('StatusKind union has the three required statuses', () => {
    const all: StatusKind[] = ['block', 'vulnerable', 'weak'];
    expect(all).toHaveLength(3);
  });

  it('an Enemy with one move is well-formed', () => {
    const e: Enemy = {
      id: 'NULL_PTR',
      name: 'Null Pointer',
      spriteId: 'null_ptr',
      maxHp: 20,
      moves: [{ intent: { kind: 'attack', damage: 6, label: 'Bite' }, weight: 1 }],
      isBoss: false,
    };
    expect(e.moves[0]?.intent.kind).toBe('attack');
  });

  it('CombatState, RunState, SaveData shapes exist', () => {
    const cs: CombatState = {
      turn: 1,
      phase: 'playerTurn',
      player: { hp: 70, maxHp: 70, energy: 3, energyMax: 3, statuses: [] },
      enemy: { id: 'NULL_PTR', hp: 20, maxHp: 20, statuses: [], nextIntent: null, extraDamage: 0 },
      drawPile: [], hand: [], discardPile: [], exhaustPile: [],
      enemyIntentHistory: [],
      log: [],
    };
    const rs: RunState = {
      schemaVersion: 1, worldIndex: 0, battleIndex: 0,
      player: { hp: 70, maxHp: 70 },
      deck: [], unlockedCards: [],
    };
    const sd: SaveData = {
      schemaVersion: 1, run: rs,
      meta: { bossesDefeated: [], audioEnabled: true, musicVolume: 0.3, sfxVolume: 0.5, tutorialSeen: false },
    };
    expect(cs.phase).toBe('playerTurn');
    expect(rs.schemaVersion).toBe(1);
    expect(sd.run?.player.hp).toBe(70);
  });
});
