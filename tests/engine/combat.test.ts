import { describe, it, expect } from 'vitest';
import { initBattle, playCard, endPlayerTurn, resolveEnemyIntent, endEnemyTurn } from '../../src/engine/combat';
import { mulberry32 } from '../../src/engine/random';
import type { Enemy, Card, CombatState } from '../../src/engine/types';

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

describe('playCard - basic effects', () => {
  function setup(handCard: string) {
    return initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: [handCard, 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
  }

  it('damage effect reduces enemy HP', () => {
    const start = setup('BIT_FLIP');
    const handIdx = start.hand.indexOf('BIT_FLIP');
    expect(handIdx).toBeGreaterThanOrEqual(0);
    const after = playCard(start, handIdx, cards, mulberry32(0));
    expect(after.enemy.hp).toBe(30 - 6);
    expect(after.player.energy).toBe(2);
  });

  it('block effect adds BLOCK status to player', () => {
    const start = setup('SHIELD_WALL');
    const handIdx = start.hand.indexOf('SHIELD_WALL');
    expect(handIdx).toBeGreaterThanOrEqual(0);
    const after = playCard(start, handIdx, cards, mulberry32(0));
    const block = after.player.statuses.find(s => s.kind === 'block');
    expect(block?.stacks).toBe(5);
    expect(after.player.energy).toBe(2);
  });

  it('refuses to play when not enough energy', () => {
    const start = setup('BIT_FLIP');
    const noEnergy = { ...start, player: { ...start.player, energy: 0 } };
    const handIdx = noEnergy.hand.indexOf('BIT_FLIP');
    const after = playCard(noEnergy, handIdx, cards, mulberry32(0));
    // unchanged
    expect(after).toBe(noEnergy);
  });

  it('applyStatus effect (CORRUPTION applies VULNERABLE 2)', () => {
    const corruption = {
      id: 'CORRUPTION', name: 'Corruption', description: '', cost: 2,
      type: 'attack' as const, rarity: 'uncommon' as const,
      effects: [
        { kind: 'damage' as const, amount: 8, target: 'enemy' as const },
        { kind: 'applyStatus' as const, status: 'vulnerable' as const, stacks: 2, target: 'enemy' as const },
      ],
    };
    const cardsWithCorr = { ...cards, CORRUPTION: corruption };
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['CORRUPTION', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards: cardsWithCorr,
      rng: mulberry32(0),
    });
    const idx = start.hand.indexOf('CORRUPTION');
    const after = playCard(start, idx, cardsWithCorr, mulberry32(0));
    expect(after.enemy.hp).toBe(30 - 8);
    expect(after.enemy.statuses.find(s => s.kind === 'vulnerable')?.stacks).toBe(2);
  });

  it('moves played card to discardPile', () => {
    const start = setup('BIT_FLIP');
    const idx = start.hand.indexOf('BIT_FLIP');
    const after = playCard(start, idx, cards, mulberry32(0));
    expect(after.discardPile).toContain('BIT_FLIP');
    expect(after.hand).toHaveLength(4);
  });
});

describe('playCard - target:all degenerates to target:enemy in 1v1', () => {
  it('damage with target:all hits the enemy in single-enemy battles', () => {
    const aoeCard: Card = {
      id: 'AOE_TEST', name: 'AoE Test', description: '', cost: 1,
      type: 'attack', rarity: 'common',
      effects: [{ kind: 'damage', amount: 5, target: 'all' }],
    };
    const allCards = { ...cards, AOE_TEST: aoeCard };
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['AOE_TEST', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards: allCards,
      rng: mulberry32(0),
    });
    const idx = start.hand.indexOf('AOE_TEST');
    expect(idx).toBeGreaterThanOrEqual(0);
    const after = playCard(start, idx, allCards, mulberry32(0));
    expect(after.enemy.hp).toBe(30 - 5);
    expect(after.player.hp).toBe(70); // player NOT damaged in 1v1 (only single enemy hit)
  });
});

describe('playCard - scaling and conditional', () => {
  it('damageScalingWith discardSize', () => {
    const stackOverflow: Card = {
      id: 'STACK_OVERFLOW', name: 'Stack Overflow', description: '',
      cost: 3, type: 'attack', rarity: 'rare', exhaust: true,
      effects: [{ kind: 'damageScalingWith', source: 'discardSize', multiplier: 2, target: 'enemy' }],
    };
    const allCards = { ...cards, STACK_OVERFLOW: stackOverflow };
    const big: Enemy = { ...enemy, maxHp: 200 };
    let state = initBattle({
      enemy: big,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['STACK_OVERFLOW', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards: allCards,
      rng: mulberry32(0),
    });
    state = { ...state, player: { ...state.player, energy: 5 } };
    // Manually push 4 cards into discard
    state = { ...state, discardPile: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'] };
    const idx = state.hand.indexOf('STACK_OVERFLOW');
    expect(idx).toBeGreaterThanOrEqual(0);
    const after = playCard(state, idx, allCards, mulberry32(0));
    expect(after.enemy.hp).toBe(big.maxHp - 8); // 4 in discard × 2
  });

  it('damageScalingWith energySpent (X-cost cards)', () => {
    const kernelPanic: Card = {
      id: 'KERNEL_PANIC', name: 'Kernel Panic', description: '',
      cost: 'X', type: 'attack', rarity: 'rare', exhaust: true,
      effects: [{ kind: 'damageScalingWith', source: 'energySpent', multiplier: 5, target: 'all' }],
    };
    const allCards = { ...cards, KERNEL_PANIC: kernelPanic };
    let state = initBattle({
      enemy: { ...enemy, maxHp: 200 },
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['KERNEL_PANIC', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards: allCards,
      rng: mulberry32(0),
    });
    // 3 energy → 3 × 5 = 15 damage
    const idx = state.hand.indexOf('KERNEL_PANIC');
    const after = playCard(state, idx, allCards, mulberry32(0));
    expect(after.enemy.hp).toBe(200 - 15);
    expect(after.player.energy).toBe(0);
  });

  it('conditional effect with hasBlock=false skips then-branch', () => {
    const andGate: Card = {
      id: 'AND_GATE', name: 'And Gate', description: '',
      cost: 1, type: 'attack', rarity: 'uncommon',
      effects: [
        { kind: 'conditional', condition: { kind: 'hasBlock' }, then: [{ kind: 'damage', amount: 4, target: 'enemy' }] },
        { kind: 'block', amount: 4 },
      ],
    };
    const allCards = { ...cards, AND_GATE: andGate };
    const state = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['AND_GATE', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards: allCards,
      rng: mulberry32(0),
    });
    const idx = state.hand.indexOf('AND_GATE');
    const after = playCard(state, idx, allCards, mulberry32(0));
    expect(after.enemy.hp).toBe(30); // no damage (no pre-existing block)
    expect(after.player.statuses.find(s => s.kind === 'block')?.stacks).toBe(4);
  });

  it('conditional effect with hasBlock=true triggers damage', () => {
    const andGate: Card = {
      id: 'AND_GATE', name: 'And Gate', description: '',
      cost: 1, type: 'attack', rarity: 'uncommon',
      effects: [
        { kind: 'conditional', condition: { kind: 'hasBlock' }, then: [{ kind: 'damage', amount: 4, target: 'enemy' }] },
        { kind: 'block', amount: 4 },
      ],
    };
    const allCards = { ...cards, AND_GATE: andGate };
    let state = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['AND_GATE', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards: allCards,
      rng: mulberry32(0),
    });
    state = { ...state, player: { ...state.player, statuses: [{ kind: 'block', stacks: 3 }] } };
    const idx = state.hand.indexOf('AND_GATE');
    const after = playCard(state, idx, allCards, mulberry32(0));
    expect(after.enemy.hp).toBe(30 - 4);
    expect(after.player.statuses.find(s => s.kind === 'block')?.stacks).toBe(7); // 3 + 4
  });
});

describe('endPlayerTurn', () => {
  it('ticks player VULN/WEAK, discards hand, sets phase to enemyTurn', () => {
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    const withStatuses: CombatState = {
      ...start,
      player: { ...start.player, statuses: [{ kind: 'vulnerable', stacks: 2 }, { kind: 'weak', stacks: 1 }] },
    };
    const after = endPlayerTurn(withStatuses);
    expect(after.phase).toBe('enemyTurn');
    expect(after.player.statuses.find(s => s.kind === 'vulnerable')?.stacks).toBe(1);
    expect(after.player.statuses.find(s => s.kind === 'weak')).toBeUndefined();
    expect(after.hand).toEqual([]);
    expect(after.discardPile.length).toBeGreaterThanOrEqual(start.hand.length);
  });
});

describe('resolveEnemyIntent', () => {
  it('attack reduces player HP through block', () => {
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    // Force a 5-damage attack intent
    const state: CombatState = {
      ...start,
      enemy: { ...start.enemy, nextIntent: { kind: 'attack', damage: 5, label: 'Bite' } },
      player: { ...start.player, statuses: [{ kind: 'block', stacks: 3 }] },
    };
    const after = resolveEnemyIntent(state);
    // 5 dmg, block 3 absorbs 3, 2 to HP
    expect(after.player.hp).toBe(70 - 2);
    expect(after.player.statuses.find(s => s.kind === 'block')).toBeUndefined();
  });

  it('attack respects player VULNERABLE', () => {
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    const state: CombatState = {
      ...start,
      enemy: { ...start.enemy, nextIntent: { kind: 'attack', damage: 10, label: 'Slam' } },
      player: { ...start.player, statuses: [{ kind: 'vulnerable', stacks: 1 }] },
    };
    const after = resolveEnemyIntent(state);
    // 10 × 1.5 = 15 to HP
    expect(after.player.hp).toBe(70 - 15);
  });

  it('attack that drops player to 0 sets phase to lost', () => {
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 5, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    const state: CombatState = {
      ...start,
      enemy: { ...start.enemy, nextIntent: { kind: 'attack', damage: 99, label: 'Crush' } },
    };
    const after = resolveEnemyIntent(state);
    expect(after.player.hp).toBe(0);
    expect(after.phase).toBe('lost');
  });

  it('block intent gives the enemy block', () => {
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    const state: CombatState = {
      ...start,
      enemy: { ...start.enemy, nextIntent: { kind: 'block', block: 6, label: 'Harden' } },
    };
    const after = resolveEnemyIntent(state);
    expect(after.enemy.statuses.find(s => s.kind === 'block')?.stacks).toBe(6);
  });

  it('debuff intent applies status to player', () => {
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    const state: CombatState = {
      ...start,
      enemy: { ...start.enemy, nextIntent: { kind: 'debuff', applyStatus: { status: 'weak', stacks: 2 }, label: 'Hex' } },
    };
    const after = resolveEnemyIntent(state);
    expect(after.player.statuses.find(s => s.kind === 'weak')?.stacks).toBe(2);
  });
});

describe('endEnemyTurn — ramp', () => {
  it('increases enemy.extraDamage by ramp each turn end', () => {
    const ramper: Enemy = {
      ...enemy,
      ramp: 2,
    };
    const start = initBattle({
      enemy: ramper,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP','BIT_FLIP','BIT_FLIP','BIT_FLIP','BIT_FLIP','BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    expect(start.enemy.extraDamage).toBe(0);
    const afterPlayer = endPlayerTurn(start);
    // Force a no-op attack intent (5 damage) just to compute downstream
    const afterIntent = resolveEnemyIntent({
      ...afterPlayer,
      enemy: { ...afterPlayer.enemy, nextIntent: { kind: 'attack', damage: 5, label: 'Bite' } },
    });
    const afterEnemy = endEnemyTurn(afterIntent, ramper, mulberry32(0));
    expect(afterEnemy.enemy.extraDamage).toBe(2);
  });

  it('extraDamage adds to attack damage in resolveEnemyIntent', () => {
    const ramper: Enemy = { ...enemy, ramp: 0 };
    const start = initBattle({
      enemy: ramper,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP','BIT_FLIP','BIT_FLIP','BIT_FLIP','BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    const state: CombatState = {
      ...start,
      enemy: {
        ...start.enemy,
        nextIntent: { kind: 'attack', damage: 5, label: 'Bite' },
        extraDamage: 3,
      },
    };
    const after = resolveEnemyIntent(state);
    // 5 + 3 = 8 damage to player (no block, no statuses)
    expect(after.player.hp).toBe(70 - 8);
  });
});

describe('endEnemyTurn', () => {
  it('ticks enemy statuses, resets player block, refreshes energy, redraws, picks next intent, increments turn', () => {
    const start = initBattle({
      enemy,
      runState: {
        schemaVersion: 1, worldIndex: 0, battleIndex: 0,
        player: { hp: 70, maxHp: 70 },
        deck: ['BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP'],
        unlockedCards: [],
      },
      cards,
      rng: mulberry32(0),
    });
    const state: CombatState = {
      ...start,
      phase: 'enemyTurn',
      turn: 1,
      hand: [],
      player: { ...start.player, statuses: [{ kind: 'block', stacks: 3 }], energy: 0 },
      enemy: { ...start.enemy, statuses: [{ kind: 'vulnerable', stacks: 1 }] },
    };
    const after = endEnemyTurn(state, enemy, mulberry32(7));
    expect(after.player.statuses.find(s => s.kind === 'block')).toBeUndefined();
    expect(after.player.energy).toBe(3);
    expect(after.hand).toHaveLength(5);
    expect(after.enemy.statuses.find(s => s.kind === 'vulnerable')).toBeUndefined();
    expect(after.enemy.nextIntent).not.toBeNull();
    expect(after.turn).toBe(2);
    expect(after.phase).toBe('playerTurn');
  });
});
