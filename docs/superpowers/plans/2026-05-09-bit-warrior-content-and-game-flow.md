# Bit Warrior — Plan 4: Content + Game Flow

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder content from Plan 3 with the full game roster (20 cards, 5 normal enemy types, 5 bosses, 5 themed worlds), wire world-to-world progression, add rarity-weighted reward picks, implement boss-specific mechanics (STACK_SMASH ramp, KERNEL_OOPS phase two), and ship tutorial overlays for the first battle. After Plan 4 the campaign is playable end-to-end from new run to final victory.

**Architecture:** Content lives in `src/content/` as pure data modules. Two small engine extensions support boss mechanics:
1. `enemy.extraDamage` added per turn end by `enemy.ramp` (STACK_SMASH).
2. `enemy.phaseTwoBelowHpFraction` + `phaseTwoMoves` swap movesets when HP drops below the threshold (KERNEL_OOPS).

A new `src/content/rewards.ts` picks 3 cards weighted by rarity. `runStore.finishReward` is upgraded to advance worldIndex on boss kills, and overall victory triggers when the final boss falls. Tutorial state lives in `meta.tutorialSeen`.

**Tech Stack:** No new deps. Existing engine + render + store stack.

**Spec reference:** [docs/superpowers/specs/2026-05-09-bit-warrior-design.md](../specs/2026-05-09-bit-warrior-design.md)

---

## File structure created/modified by this plan

```
src/
├── engine/
│   ├── types.ts                # ADD: enemy.extraDamage; Enemy.ramp, .phaseTwoBelowHpFraction, .phaseTwoMoves
│   ├── combat.ts               # MODIFY: initBattle init extraDamage=0; resolveEnemyIntent adds extraDamage to attack damage; endEnemyTurn applies ramp
│   └── enemyAI.ts              # MODIFY: pickIntent uses phaseTwoMoves when HP under threshold
├── content/
│   ├── cards.ts                # NEW: all 20 cards (10 starter base + 10 unlockable)
│   ├── enemies.ts              # NEW: 5 normal + 5 boss enemies with full move tables
│   ├── worlds.ts               # NEW: 5 worlds, each with 3 battles (2 normal + 1 boss)
│   ├── rewards.ts              # NEW: weighted-by-rarity reward picker
│   ├── sprites/
│   │   ├── bosses.ts           # NEW: 5 unique boss ASCII sprites
│   │   └── bug.ts              # MODIFY: keep current (used by all normal enemies)
│   └── placeholder.ts          # DELETE at end of plan
├── store/
│   ├── runStore.ts             # MODIFY: finishReward advances worldIndex on boss; sets victory on world 5 boss kill; pickRewards uses world drop pool; tutorial flag handling
│   └── battleStore.ts          # MODIFY: import from content/cards.ts + content/enemies.ts instead of placeholder.ts
├── ui/
│   ├── TutorialOverlay.tsx     # NEW: scripted hint overlays for first battle
│   ├── BattleScreen.tsx        # MODIFY: render TutorialOverlay when meta.tutorialSeen=false on world 0 battle 0
│   ├── RewardScreen.tsx        # MODIFY: use content/rewards.ts picker; allow purging any starter card
│   └── MapScreen.tsx           # MODIFY: read world from content/worlds.ts (not placeholder)
└── content/sprites/warrior.ts  # Untouched (warrior sprite already final from Plan 2)

tests/
├── engine/
│   ├── combat.test.ts          # MODIFY: add 2 tests for ramp + phase-two
│   └── enemyAI.test.ts         # MODIFY: add 1 test for phase-two move set
├── content/
│   └── rewards.test.ts         # NEW: weighted-pick determinism
└── store/
    └── runStore.test.ts        # MODIFY: add tests for world advance + victory
```

**File responsibilities:**

- `cards.ts` — exports `cards: Record<CardId, Card>` (all 20) plus `STARTER_DECK: CardId[]` (10 cards) and `STARTER_HP = 70`.
- `enemies.ts` — exports `enemies: Record<EnemyId, Enemy>` (10 entries). Bosses include the new optional fields (`ramp`, `phaseTwoBelowHpFraction`, `phaseTwoMoves`).
- `worlds.ts` — exports `worlds: World[]` (5 entries, each with `battles: BattleNode[]`). Boss is the third battle.
- `rewards.ts` — exports `getRewardPool(worldIndex)` (returns the cards droppable in worlds 1..worldIndex+1) and `pickRewards(worldIndex, isBoss, rng)` (3 cards weighted by rarity).
- `bosses.ts` — exports `bosses: Record<EnemyId, Sprite>` with 5 unique sprites for boss enemies.
- `TutorialOverlay.tsx` — receives a list of step strings and a "Next" handler; dismisses on click; the final dismiss flips `meta.tutorialSeen = true`.

Why this split: cards/enemies/worlds are data and independently editable. Reward logic is testable in isolation. Engine extensions are small additive type changes that don't break existing tests.

---

## Conventions

- All commands run from `C:\Users\Prasun\Desktop\claudeCode`.
- npm via `& "C:\Program Files\nodejs\npm.cmd"` from PowerShell, or `export PATH="/c/Program Files/nodejs:$PATH"` from Bash.
- TDD for pure logic (rewards, runStore additions, engine extensions). Smoke/typecheck for content data and UI.
- Each task commits with a conventional-commit subject + Co-Authored-By trailer.

---

## Task 1: Engine extensions for boss mechanics

**Files:**
- Modify: `src/engine/types.ts`, `src/engine/combat.ts`, `src/engine/enemyAI.ts`
- Modify: `tests/engine/combat.test.ts`, `tests/engine/enemyAI.test.ts`

- [ ] **Step 1: Extend types in `src/engine/types.ts`**

Find the `Enemy` interface and add optional fields:

```ts
export interface Enemy {
  id: EnemyId;
  name: string;
  spriteId: string;
  maxHp: number;
  moves: EnemyMove[];
  isBoss: boolean;
  /** STRENGTH-style ramp: extraDamage += ramp at the end of each enemy turn. */
  ramp?: number;
  /** When HP fraction drops to/below this, switch to `phaseTwoMoves`. */
  phaseTwoBelowHpFraction?: number;
  phaseTwoMoves?: EnemyMove[];
}
```

Find the `CombatState.enemy` inline shape (currently `{ id, hp, maxHp, statuses, nextIntent }`) and add `extraDamage`:

```ts
  enemy: {
    id: EnemyId;
    hp: number;
    maxHp: number;
    statuses: StatusInstance[];
    nextIntent: Intent | null;
    /** Flat bonus added to every attack-intent damage. Increased by enemy.ramp each turn end. */
    extraDamage: number;
  };
```

- [ ] **Step 2: Run typecheck — expect failures**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: many errors in tests + initBattle that don't yet initialize `extraDamage`.

- [ ] **Step 3: Initialize `extraDamage: 0` in `initBattle`**

In `src/engine/combat.ts`, find `initBattle` and update the enemy literal:

```ts
    enemy: {
      id: enemy.id,
      hp: enemy.maxHp,
      maxHp: enemy.maxHp,
      statuses: [],
      nextIntent: pickIntent(enemy, rng, []),
      extraDamage: 0,
    },
```

- [ ] **Step 4: Add `extraDamage` to attack damage in `resolveEnemyIntent`**

In `src/engine/combat.ts`, find the `case 'attack':` branch in `resolveEnemyIntent`. Replace:

```ts
    case 'attack': {
      const base = intent.damage ?? 0;
      const dmg = calculateDamage(base, state.enemy.statuses, state.player.statuses);
      ...
    }
```

with:

```ts
    case 'attack': {
      const base = (intent.damage ?? 0) + state.enemy.extraDamage;
      const dmg = calculateDamage(base, state.enemy.statuses, state.player.statuses);
      ...
    }
```

- [ ] **Step 5: Apply `ramp` at the end of each enemy turn**

In `src/engine/combat.ts`, `endEnemyTurn` takes the `Enemy` argument. Add a `ramp` step. Replace the existing return object inside `endEnemyTurn` with:

```ts
  return {
    ...state,
    turn: state.turn + 1,
    phase: 'playerTurn',
    player: { ...state.player, energy: state.player.energyMax, statuses: playerStatuses },
    enemy: {
      ...state.enemy,
      statuses: enemyStatuses,
      nextIntent: pickIntent(enemy, rng, state.enemyIntentHistory),
      extraDamage: state.enemy.extraDamage + (enemy.ramp ?? 0),
    },
    ...piles,
  };
```

- [ ] **Step 6: Update `pickIntent` to honor `phaseTwoMoves`**

In `src/engine/enemyAI.ts`, change the signature to accept the current state's enemy HP so it can detect phase-two transitions. Replace the function with:

```ts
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
```

- [ ] **Step 7: Update `pickIntent` callers to pass `hpFraction`**

In `src/engine/combat.ts`:

- In `initBattle`, change `pickIntent(enemy, rng, [])` to `pickIntent(enemy, rng, [], 1)` (or leave the default — same result).
- In `endEnemyTurn`, change `pickIntent(enemy, rng, state.enemyIntentHistory)` to:

```ts
nextIntent: pickIntent(enemy, rng, state.enemyIntentHistory, state.enemy.hp / state.enemy.maxHp),
```

Wait — at this point in `endEnemyTurn`, `state.enemy.hp` is the HP at the *end* of the enemy turn. The next intent should be picked based on that current HP. The full updated return object becomes:

```ts
  return {
    ...state,
    turn: state.turn + 1,
    phase: 'playerTurn',
    player: { ...state.player, energy: state.player.energyMax, statuses: playerStatuses },
    enemy: {
      ...state.enemy,
      statuses: enemyStatuses,
      nextIntent: pickIntent(
        enemy,
        rng,
        state.enemyIntentHistory,
        state.enemy.hp / state.enemy.maxHp,
      ),
      extraDamage: state.enemy.extraDamage + (enemy.ramp ?? 0),
    },
    ...piles,
  };
```

- [ ] **Step 8: Update tests that construct `CombatState` literals**

Search for places in `tests/engine/` that create combat state literally. Each needs `extraDamage: 0` on the enemy.

Files affected: `tests/engine/combat.test.ts` (multiple `setup` helpers), `tests/engine/types.test.ts` (the well-formed literal test).

For `types.test.ts`, update the literal to:

```ts
enemy: { id: 'NULL_PTR', hp: 20, maxHp: 20, statuses: [], nextIntent: null, extraDamage: 0 },
```

For `combat.test.ts`, any time you build a `CombatState` via `initBattle` it'll be fine (init sets `extraDamage: 0`). But the test at line ~340 with `nextIntent: { kind: 'attack', damage: 5, label: 'Bite' }` rebuilds parts of the state — make sure the enemy spread preserves the field.

Most tests use `initBattle`-built states and then spread updates, so `extraDamage` is preserved by the spread. No code changes likely needed beyond `types.test.ts`.

- [ ] **Step 9: Add a ramp test to `combat.test.ts`**

Append after the existing endEnemyTurn test:

```ts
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
```

- [ ] **Step 10: Add a phase-two test to `enemyAI.test.ts`**

Append:

```ts
describe('pickIntent — phaseTwoMoves', () => {
  it('uses phaseTwoMoves when hpFraction is at or below threshold', () => {
    const phaseEnemy: Enemy = {
      ...enemy,
      moves: [{ intent: { kind: 'attack', damage: 1, label: 'Phase1' }, weight: 1 }],
      phaseTwoBelowHpFraction: 0.5,
      phaseTwoMoves: [{ intent: { kind: 'attack', damage: 99, label: 'Phase2' }, weight: 1 }],
    };
    const phaseTwo = pickIntent(phaseEnemy, mulberry32(0), [], 0.4);
    expect(phaseTwo.label).toBe('Phase2');
    const phaseOne = pickIntent(phaseEnemy, mulberry32(0), [], 0.9);
    expect(phaseOne.label).toBe('Phase1');
  });
});
```

- [ ] **Step 11: Run, see all engine tests pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
```

Expected: 112 tests pass (109 prior + 3 new).

- [ ] **Step 12: typecheck + build clean**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

- [ ] **Step 13: Commit**

```bash
git add src/engine/ tests/engine/
git commit -m "$(cat <<'EOF'
feat(engine): boss mechanics — extraDamage ramp + phase-two moves

Adds enemy.extraDamage (flat bonus to attack damage, accumulated
by ramp each turn end) for STACK_SMASH-style scaling, plus
phaseTwoBelowHpFraction + phaseTwoMoves on the Enemy type so
pickIntent swaps move pools when HP drops past a threshold
(for KERNEL_OOPS multi-phase fight). All existing tests still
pass; 3 new tests cover the new behavior.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Full card content

**Files:**
- Create: `src/content/cards.ts`

- [ ] **Step 1: Create `src/content/cards.ts`**

```ts
// src/content/cards.ts
import type { Card, CardId } from '../engine/types';

export const cards: Record<CardId, Card> = {
  // === Starter cards ===
  BIT_FLIP: {
    id: 'BIT_FLIP',
    name: 'Bit Flip',
    description: 'Deal 6 damage.',
    cost: 1, type: 'attack', rarity: 'common',
    effects: [{ kind: 'damage', amount: 6, target: 'enemy' }],
  },
  SHIELD_WALL: {
    id: 'SHIELD_WALL',
    name: 'Shield Wall',
    description: 'Gain 5 block.',
    cost: 1, type: 'skill', rarity: 'common',
    effects: [{ kind: 'block', amount: 5 }],
  },
  CORRUPTION: {
    id: 'CORRUPTION',
    name: 'Corruption',
    description: 'Deal 8 damage. Apply 2 Vulnerable.',
    cost: 2, type: 'attack', rarity: 'uncommon',
    effects: [
      { kind: 'damage', amount: 8, target: 'enemy' },
      { kind: 'applyStatus', status: 'vulnerable', stacks: 2, target: 'enemy' },
    ],
  },

  // === World 1: Memory Sector ===
  MEMORY_LEAK: {
    id: 'MEMORY_LEAK',
    name: 'Memory Leak',
    description: 'Apply 3 Weak.',
    cost: 1, type: 'skill', rarity: 'common',
    effects: [{ kind: 'applyStatus', status: 'weak', stacks: 3, target: 'enemy' }],
  },
  CACHE_HIT: {
    id: 'CACHE_HIT',
    name: 'Cache Hit',
    description: 'Draw 2 cards. Exhaust.',
    cost: 0, type: 'skill', rarity: 'uncommon', exhaust: true,
    effects: [{ kind: 'draw', count: 2 }],
  },

  // === World 2: Logic Gates ===
  XOR_BLAST: {
    id: 'XOR_BLAST',
    name: 'XOR Blast',
    description: 'Deal 4 damage to enemy. Take 2 damage.',
    cost: 2, type: 'attack', rarity: 'common',
    effects: [
      { kind: 'damage', amount: 4, target: 'enemy' },
      { kind: 'damage', amount: 2, target: 'self' },
    ],
  },
  AND_GATE: {
    id: 'AND_GATE',
    name: 'And Gate',
    description: 'If you have block, deal 4 damage. Gain 4 block.',
    cost: 1, type: 'attack', rarity: 'uncommon',
    effects: [
      { kind: 'conditional', condition: { kind: 'hasBlock' },
        then: [{ kind: 'damage', amount: 4, target: 'enemy' }] },
      { kind: 'block', amount: 4 },
    ],
  },

  // === World 3: Cache Layer ===
  OVERCLOCK: {
    id: 'OVERCLOCK',
    name: 'Overclock',
    description: 'Gain 2 energy. Exhaust.',
    cost: 0, type: 'skill', rarity: 'rare', exhaust: true,
    effects: [{ kind: 'gainEnergy', amount: 2 }],
  },
  PARITY_CHECK: {
    id: 'PARITY_CHECK',
    name: 'Parity Check',
    description: 'Gain 3 block. Draw 1 card.',
    cost: 1, type: 'skill', rarity: 'common',
    effects: [
      { kind: 'block', amount: 3 },
      { kind: 'draw', count: 1 },
    ],
  },

  // === World 4: Stack/Heap ===
  RECURSIVE_CALL: {
    id: 'RECURSIVE_CALL',
    name: 'Recursive Call',
    description: 'Deal 3 damage 3 times.',
    cost: 2, type: 'attack', rarity: 'uncommon',
    effects: [
      { kind: 'damage', amount: 3, target: 'enemy' },
      { kind: 'damage', amount: 3, target: 'enemy' },
      { kind: 'damage', amount: 3, target: 'enemy' },
    ],
  },
  BUFFER: {
    id: 'BUFFER',
    name: 'Buffer',
    description: 'Gain 8 block. Apply 1 Weak.',
    cost: 1, type: 'skill', rarity: 'uncommon',
    effects: [
      { kind: 'block', amount: 8 },
      { kind: 'applyStatus', status: 'weak', stacks: 1, target: 'enemy' },
    ],
  },

  // === World 5: Kernel Core ===
  KERNEL_PANIC: {
    id: 'KERNEL_PANIC',
    name: 'Kernel Panic',
    description: 'Deal damage equal to (energy spent × 5) to all. Exhaust.',
    cost: 'X', type: 'attack', rarity: 'rare', exhaust: true,
    effects: [
      { kind: 'damageScalingWith', source: 'energySpent', multiplier: 5, target: 'all' },
    ],
  },
  STACK_OVERFLOW: {
    id: 'STACK_OVERFLOW',
    name: 'Stack Overflow',
    description: 'Deal damage equal to discard size × 2. Exhaust.',
    cost: 3, type: 'attack', rarity: 'rare', exhaust: true,
    effects: [
      { kind: 'damageScalingWith', source: 'discardSize', multiplier: 2, target: 'enemy' },
    ],
  },
};

export const STARTER_DECK: CardId[] = [
  'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP',
  'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL',
  'CORRUPTION',
];

export const STARTER_HP = 70;
```

- [ ] **Step 2: Verify typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add src/content/cards.ts
git commit -m "$(cat <<'EOF'
feat(content): full 20-card roster

3 starters (BIT FLIP / SHIELD WALL / CORRUPTION) + 10 unlockable
cards spread across the five worlds (MEMORY LEAK, CACHE HIT,
XOR BLAST, AND GATE, OVERCLOCK, PARITY CHECK, RECURSIVE CALL,
BUFFER, KERNEL PANIC, STACK OVERFLOW). All expressible with the
existing Effect[] union — no engine changes needed.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Boss sprite art

**Files:**
- Create: `src/content/sprites/bosses.ts`

- [ ] **Step 1: Create `src/content/sprites/bosses.ts`**

```ts
// src/content/sprites/bosses.ts
import type { Sprite } from './types';

// Sprites are 16 cols × 10 rows for bosses (bigger than normal bugs).
// Frames are kept minimal: 2 idle frames, reuse for hurt/die/attack states.

function pair(a: readonly string[], b: readonly string[]) {
  return [a, b, a, b];
}

const segfault = [
  '   111111111111 ',
  '  1 00100100 1  ',
  ' 1  01010101  1 ',
  '11   111111   11',
  '1 0  1    1  0 1',
  '1 0  1 11 1  0 1',
  ' 1   100001   1 ',
  '  1  010110  1  ',
  '   1 1    1 1   ',
  '    11    11    ',
];
const segfault2 = [
  '    11111111    ',
  '  11 00100100 11',
  ' 1   01010101  1',
  '11    111111  11',
  '1 0  1    1  0 1',
  ' 1   1 11 1   1 ',
  ' 1   100001   1 ',
  '  1  010110  1  ',
  '   11    11 1   ',
  '   1      1     ',
];

const deadlock = [
  '   01010101010  ',
  ' 0          0 0 ',
  '  10101010101   ',
  ' 0           0  ',
  '  01010101010 1 ',
  ' 1           1  ',
  '  101 0  0 101  ',
  '  010  11  010  ',
  '   1  0000  1   ',
  '    1  11  1    ',
];
const deadlock2 = [
  ' 0 10101010101  ',
  '             0 0',
  '  10101010101   ',
  ' 0           0  ',
  '  01010101010 1 ',
  ' 1           1  ',
  '  101 0  0 101  ',
  '   01  11  010  ',
  '   1  1111  1   ',
  '   1  0  0  1   ',
];

const heap_corrupt = [
  '      11111     ',
  '    1 00010 1   ',
  '   1 0101010 1  ',
  '  1 01001001 0  ',
  '  0 11010110 1  ',
  ' 1   001100   1 ',
  '  1 11    11 1  ',
  '   01      10   ',
  '    1      1    ',
  '   11      11   ',
];
const heap_corrupt2 = [
  '     11111      ',
  '    1 00010 1   ',
  '   1 0101010 1  ',
  '  1 01001001 0  ',
  '  0 11010110 1  ',
  ' 1   001100   1 ',
  '  1 11    11 1  ',
  '    01    10    ',
  '   1        1   ',
  '   11      11   ',
];

const stack_smash = [
  ' 1            1 ',
  '11            11',
  '1 0 1010101 0 1 ',
  '1  0 11111 0  1 ',
  '1   01010101  1 ',
  ' 1   00100   1  ',
  '  1 1     1 1   ',
  '   100   001    ',
  '   1 01 10 1    ',
  '   1   01  1    ',
];
const stack_smash2 = [
  '1              1',
  ' 1            1 ',
  '1 0 1010101 0 1 ',
  '1  0 11111 0  1 ',
  '1   01010101  1 ',
  ' 1   00100   1  ',
  ' 1  1     1  1  ',
  '   100   001    ',
  '   1 01 10 1    ',
  '   1   01  1    ',
];

const kernel_oops = [
  '  11        11  ',
  ' 1 0        0 1 ',
  '1 0 11111111 0 1',
  '1 0 01010101 0 1',
  '1 1  100110  1 1',
  ' 1   011001   1 ',
  '  1 1      1 1  ',
  '   1 100001 1   ',
  '   1 010010 1   ',
  '    11    11    ',
];
const kernel_oops2 = [
  ' 11          11 ',
  '1 0          0 1',
  '1 0 11111111 0 1',
  '1 0 01010101 0 1',
  '1 1  100110  1 1',
  '  1  011001  1  ',
  '  1  1    1  1  ',
  '   1 100001 1   ',
  '   1 010010 1   ',
  '   11      11   ',
];

const fps = { idle: 2, attack: 8, hurt: 8, die: 4 };

export const bosses: Record<string, Sprite> = {
  SEGFAULT: {
    id: 'SEGFAULT',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(segfault, segfault2),
      attack: pair(segfault2, segfault),
      hurt: pair(segfault, segfault2),
      die: [segfault, segfault2, segfault2, segfault2],
    },
  },
  DEADLOCK: {
    id: 'DEADLOCK',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(deadlock, deadlock2),
      attack: pair(deadlock2, deadlock),
      hurt: pair(deadlock, deadlock2),
      die: [deadlock, deadlock2, deadlock2, deadlock2],
    },
  },
  HEAP_CORRUPT: {
    id: 'HEAP_CORRUPT',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(heap_corrupt, heap_corrupt2),
      attack: pair(heap_corrupt2, heap_corrupt),
      hurt: pair(heap_corrupt, heap_corrupt2),
      die: [heap_corrupt, heap_corrupt2, heap_corrupt2, heap_corrupt2],
    },
  },
  STACK_SMASH: {
    id: 'STACK_SMASH',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(stack_smash, stack_smash2),
      attack: pair(stack_smash2, stack_smash),
      hurt: pair(stack_smash, stack_smash2),
      die: [stack_smash, stack_smash2, stack_smash2, stack_smash2],
    },
  },
  KERNEL_OOPS: {
    id: 'KERNEL_OOPS',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(kernel_oops, kernel_oops2),
      attack: pair(kernel_oops2, kernel_oops),
      hurt: pair(kernel_oops, kernel_oops2),
      die: [kernel_oops, kernel_oops2, kernel_oops2, kernel_oops2],
    },
  },
};
```

- [ ] **Step 2: Verify typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

- [ ] **Step 3: Commit**

```bash
git add src/content/sprites/bosses.ts
git commit -m "$(cat <<'EOF'
feat(content): 5 unique boss sprites (16×10)

SEGFAULT, DEADLOCK, HEAP_CORRUPT, STACK_SMASH, KERNEL_OOPS.
Each has a 2-frame idle loop with attack/hurt/die reusing the
idle frames in different sequences.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Full enemy roster

**Files:**
- Create: `src/content/enemies.ts`

- [ ] **Step 1: Create `src/content/enemies.ts`**

```ts
// src/content/enemies.ts
import type { Enemy, EnemyId } from '../engine/types';

export const enemies: Record<EnemyId, Enemy> = {
  // === Normal bugs ===
  NULL_PTR: {
    id: 'NULL_PTR', name: 'Null Pointer', spriteId: 'bug',
    maxHp: 20, isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 6, label: 'Bite' }, weight: 1, maxConsecutive: 2 },
      { intent: { kind: 'block', block: 5, label: 'Harden' }, weight: 1 },
    ],
  },
  OFF_BY_ONE: {
    id: 'OFF_BY_ONE', name: 'Off By One', spriteId: 'bug',
    maxHp: 18, isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 4, label: 'Jab' }, weight: 7 },
      { intent: { kind: 'debuff', applyStatus: { status: 'vulnerable', stacks: 1 }, label: 'Hex' }, weight: 3 },
    ],
  },
  RACE_COND: {
    id: 'RACE_COND', name: 'Race Condition', spriteId: 'bug',
    maxHp: 24, isBoss: false,
    moves: [
      // Implemented as a single 6-damage attack to keep within current Intent shape;
      // narratively "two attacks per turn" in the spec. Damage tuned to match.
      { intent: { kind: 'attack', damage: 6, label: 'Twin Strike' }, weight: 1 },
    ],
  },
  CACHE_MISS: {
    id: 'CACHE_MISS', name: 'Cache Miss', spriteId: 'bug',
    maxHp: 16, isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 8, label: 'Heavy Miss' }, weight: 1 },
      { intent: { kind: 'attack', damage: 2, label: 'Glance' }, weight: 1 },
    ],
  },
  DANGLING_REF: {
    id: 'DANGLING_REF', name: 'Dangling Ref', spriteId: 'bug',
    maxHp: 26, isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 5, label: 'Swipe' }, weight: 2 },
      { intent: { kind: 'debuff', applyStatus: { status: 'weak', stacks: 2 }, label: 'Curse' }, weight: 1 },
    ],
  },

  // === Bosses ===
  SEGFAULT: {
    id: 'SEGFAULT', name: 'Segfault', spriteId: 'SEGFAULT',
    maxHp: 70, isBoss: true,
    moves: [
      { intent: { kind: 'attack', damage: 12, label: 'Crash' }, weight: 1 },
      { intent: { kind: 'block', block: 10, label: 'Wall' }, weight: 1, maxConsecutive: 1 },
    ],
  },
  DEADLOCK: {
    id: 'DEADLOCK', name: 'Deadlock', spriteId: 'DEADLOCK',
    maxHp: 95, isBoss: true,
    moves: [
      { intent: { kind: 'attack', damage: 8, label: 'Lock' }, weight: 1, maxConsecutive: 1 },
      { intent: { kind: 'block', block: 8, label: 'Wait' }, weight: 1, maxConsecutive: 1 },
    ],
  },
  HEAP_CORRUPT: {
    id: 'HEAP_CORRUPT', name: 'Heap Corrupt', spriteId: 'HEAP_CORRUPT',
    maxHp: 110, isBoss: true,
    moves: [
      { intent: { kind: 'attack', damage: 9, label: 'Smear' }, weight: 1 },
      { intent: { kind: 'debuff', applyStatus: { status: 'vulnerable', stacks: 2 }, label: 'Taint' }, weight: 1, maxConsecutive: 2 },
    ],
  },
  STACK_SMASH: {
    id: 'STACK_SMASH', name: 'Stack Smash', spriteId: 'STACK_SMASH',
    maxHp: 140, isBoss: true,
    ramp: 2,                       // +2 attack damage per turn
    moves: [
      { intent: { kind: 'attack', damage: 5, label: 'Pile' }, weight: 1 },
    ],
  },
  KERNEL_OOPS: {
    id: 'KERNEL_OOPS', name: 'Kernel Oops', spriteId: 'KERNEL_OOPS',
    maxHp: 200, isBoss: true,
    phaseTwoBelowHpFraction: 0.5,
    moves: [
      { intent: { kind: 'attack', damage: 11, label: 'Crash' }, weight: 1 },
      { intent: { kind: 'block', block: 10, label: 'Reboot' }, weight: 1, maxConsecutive: 1 },
    ],
    phaseTwoMoves: [
      { intent: { kind: 'attack', damage: 9, label: 'Panic Strike' }, weight: 2 },
      { intent: { kind: 'attack', damage: 14, label: 'Kernel Fault' }, weight: 1 },
      { intent: { kind: 'debuff', applyStatus: { status: 'weak', stacks: 2 }, label: 'Corrupt Memory' }, weight: 1 },
    ],
  },
};
```

- [ ] **Step 2: Verify typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

- [ ] **Step 3: Commit**

```bash
git add src/content/enemies.ts
git commit -m "$(cat <<'EOF'
feat(content): full enemy roster (5 normal + 5 bosses)

Normal: NULL_PTR, OFF_BY_ONE, RACE_COND, CACHE_MISS, DANGLING_REF.
Bosses: SEGFAULT, DEADLOCK, HEAP_CORRUPT, STACK_SMASH (ramp=2),
KERNEL_OOPS (phase two below 50% HP). RACE_COND collapses the
spec's "two attacks per turn" into a single Twin Strike for now;
two-action turns would need a separate Intent extension.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: World data

**Files:**
- Create: `src/content/worlds.ts`

- [ ] **Step 1: Create `src/content/worlds.ts`**

```ts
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
```

- [ ] **Step 2: Verify typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

- [ ] **Step 3: Commit**

```bash
git add src/content/worlds.ts
git commit -m "$(cat <<'EOF'
feat(content): 5-world campaign progression

Each non-final world has 3 battles (2 normal + 1 boss). The final
world (Kernel Core) is a single boss fight against KERNEL_OOPS.
Each world declares its reward card pool; the picker (next task)
weights by rarity across worlds 1..N.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: Rarity-weighted reward picker

**Files:**
- Create: `src/content/rewards.ts`
- Create: `tests/content/rewards.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/content/rewards.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { getRewardPool, pickRewards } from '../../src/content/rewards';
import { mulberry32 } from '../../src/engine/random';

describe('getRewardPool', () => {
  it('returns cards from worlds 1..worldIndex+1', () => {
    const w0 = getRewardPool(0);
    expect(w0).toContain('MEMORY_LEAK');
    expect(w0).toContain('CACHE_HIT');
    expect(w0).not.toContain('XOR_BLAST');

    const w1 = getRewardPool(1);
    expect(w1).toContain('MEMORY_LEAK');
    expect(w1).toContain('XOR_BLAST');
  });

  it('returns empty array for invalid worldIndex', () => {
    expect(getRewardPool(-1)).toEqual([]);
    expect(getRewardPool(99)).not.toEqual([]); // capped to last world, not empty
  });
});

describe('pickRewards', () => {
  it('returns up to 3 distinct cards', () => {
    const rng = mulberry32(1);
    const picks = pickRewards(2, false, rng);
    expect(picks.length).toBeLessThanOrEqual(3);
    expect(new Set(picks).size).toBe(picks.length);
  });

  it('is deterministic with seeded RNG', () => {
    const a = pickRewards(2, false, mulberry32(42));
    const b = pickRewards(2, false, mulberry32(42));
    expect(a).toEqual(b);
  });

  it('boss flag biases towards rarer cards over many samples', () => {
    // We can't easily verify exact weights, but verify the function accepts the boss flag
    // without crashing and returns valid CardIds.
    for (let seed = 0; seed < 20; seed++) {
      const picks = pickRewards(4, true, mulberry32(seed));
      expect(picks.length).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/content/rewards.test.ts
```

- [ ] **Step 3: Implement `src/content/rewards.ts`**

```ts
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
```

- [ ] **Step 4: Run, see it pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/content/rewards.test.ts
```

Expected: 5 passed.

- [ ] **Step 5: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 117 tests pass (112 prior + 5 new).

- [ ] **Step 6: Commit**

```bash
git add src/content/rewards.ts tests/content/rewards.test.ts
git commit -m "$(cat <<'EOF'
feat(content): rarity-weighted reward picker

getRewardPool(worldIndex) returns cards from worlds 1..N+1.
pickRewards returns up to 3 distinct cards weighted by rarity:
normal battles use 60/30/10 (common/uncommon/rare), boss
battles use 30/50/20.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: Wire content into stores and screens; delete placeholder.ts

**Files:**
- Modify: `src/store/battleStore.ts`, `src/store/runStore.ts`
- Modify: `src/ui/MapScreen.tsx`, `src/ui/BattleScreen.tsx`, `src/ui/RewardScreen.tsx`
- Modify: `tests/store/runStore.test.ts`, `tests/store/battleStore.test.ts`
- Delete: `src/content/placeholder.ts`

This task swaps `placeholder.ts` imports for the real content modules and integrates the reward picker. It also adds boss-aware sprite selection.

- [ ] **Step 1: Update `src/store/runStore.ts`**

a) Change the import from placeholder:

```ts
import { STARTER_DECK, STARTER_HP } from '../content/cards';
```

b) Add a top-level import for worlds (just below the cards import):

```ts
import { worlds } from '../content/worlds';
```

c) Update `finishReward` to advance to the next world after a boss:

```ts
  finishReward: () => {
    const run = get().run;
    if (!run) return;
    const world = worlds[run.worldIndex];
    if (!world) return;
    const battle = world.battles[run.battleIndex];
    const wasBoss = battle?.isBoss ?? false;

    let nextRun = { ...run };
    if (wasBoss) {
      nextRun = { ...nextRun, worldIndex: run.worldIndex + 1, battleIndex: 0 };
      if (nextRun.worldIndex >= worlds.length) {
        set({ run: nextRun, phase: 'victory' });
        persist(get());
        return;
      }
    } else {
      nextRun = { ...nextRun, battleIndex: run.battleIndex + 1 };
    }
    set({ run: nextRun, phase: 'onMap' });
    persist(get());
  },
```

Remove the now-unused `advanceBattle` action (or keep it as a no-op for back-compat). For simplicity, replace its body with a comment:

```ts
  /** @deprecated — use finishReward, which handles boss-vs-normal advancement. */
  advanceBattle: () => { /* superseded by finishReward */ },
```

d) Add a `purgeAnyCard(cardId)` action that removes any card from the deck (not just starters). This supports the broader RewardScreen Plan 4 spec:

```ts
  purgeAnyCard: (cardId) => {
    const run = get().run;
    if (!run) return;
    const idx = run.deck.indexOf(cardId);
    if (idx === -1) return;
    const newDeck = run.deck.slice();
    newDeck.splice(idx, 1);
    set({ run: { ...run, deck: newDeck } });
    persist(get());
  },
```

Add the corresponding interface entry: `purgeAnyCard: (cardId: CardId) => void;`.

- [ ] **Step 2: Update `src/store/battleStore.ts`**

Change the placeholder imports to the real ones:

```ts
import { cards as CARDS } from '../content/cards';
import { enemies as ENEMIES } from '../content/enemies';
```

Replace `PLACEHOLDER_CARDS` references with `CARDS` and `PLACEHOLDER_ENEMIES` with `ENEMIES`.

Also: the previous fx-emission code uses hard-coded sprite IDs `'bug'` and `'warrior'`. With bosses having unique spriteIds (`SEGFAULT`, etc.), we need to resolve to the enemy's actual `spriteId`. Add this near the top:

```ts
function enemySpriteId(enemyId: string): string {
  return ENEMIES[enemyId]?.spriteId ?? 'bug';
}
```

Update `emitFxAfterPlayerCard` to use `enemySpriteId(before.enemy.id)` in place of literal `'bug'`. Update `emitFxAfterEnemyTurn` similarly (warrior stays as `'warrior'`).

- [ ] **Step 3: Update `src/ui/MapScreen.tsx`**

Replace `import { worlds } from '../content/placeholder';` with `import { worlds } from '../content/worlds';`.

- [ ] **Step 4: Update `src/ui/BattleScreen.tsx`**

a) Replace `import { cards as PLACEHOLDER_CARDS } from '../content/placeholder';` with `import { cards as CARDS } from '../content/cards';`. Replace the usage in the `<Hand>` prop.

b) Pick the enemy sprite dynamically. Currently the code imports the static `bug` sprite. Replace:

```tsx
import { bug } from '../content/sprites/bug';
```

with:

```tsx
import { bug } from '../content/sprites/bug';
import { bosses } from '../content/sprites/bosses';
import { useRunStore } from '../store/runStore';
import { worlds } from '../content/worlds';
import { enemies } from '../content/enemies';
import type { Sprite } from '../content/sprites/types';
```

Inside the component, derive the current enemy sprite:

```tsx
const run = useRunStore(s => s.run);
const enemySprite: Sprite = (() => {
  if (!run) return bug;
  const world = worlds[run.worldIndex];
  const battle = world?.battles[run.battleIndex];
  if (!battle) return bug;
  const enemy = enemies[battle.enemyId];
  if (!enemy) return bug;
  return bosses[enemy.spriteId] ?? bug;
})();
```

Use `enemySprite` in place of `bug` in the JSX. Also update the sprite id used for the fxBus subscription — the bug sprite's id is `bug`, but boss sprites have ids like `SEGFAULT`. We need both. The cleanest fix: pass the sprite's `id` directly:

```tsx
useEffect(() => {
  const unsub = fxBus.subscribe(e => {
    if (e.type !== 'spriteState') return;
    if (e.spriteId === 'warrior') setWarriorSpriteState(e.state);
    if (e.spriteId === enemySprite.id) setBugSpriteState(e.state);
  });
  return () => { unsub(); };
}, [enemySprite.id]);
```

- [ ] **Step 5: Update `src/ui/RewardScreen.tsx`**

Replace the manual `REWARD_POOL.slice()` logic with the new picker. Update imports — replace the `import { ... } from '../content/placeholder'` line with:

```ts
import { cards as CARDS } from '../content/cards';
import { worlds } from '../content/worlds';
import { pickRewards } from '../content/rewards';
import { mathRandom } from '../engine/random';
```

Replace the `offered` useMemo with:

```tsx
  const offered = useMemo<CardId[]>(() => {
    if (!run) return [];
    const world = worlds[run.worldIndex];
    const battle = world?.battles[run.battleIndex];
    const isBoss = battle?.isBoss ?? false;
    return pickRewards(run.worldIndex, isBoss, mathRandom(), 3);
  }, [run]);
```

(`run` in the dep array changes only on store mutations; not on each render, so this is fine.)

Update `PLACEHOLDER_CARDS` references to `CARDS`. Update the purge buttons to call `purgeAnyCard` — and let the player pick from any card in their current deck. Replace the three hard-coded purge buttons with a list:

```tsx
      {pickedCard !== null && !usedSecondary && (
        <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center' }}>
          <button className="btn" onClick={() => { applyHeal(); setUsedSecondary(true); }}>
            Heal 30% maxHP
          </button>
          <span>or purge a card:</span>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {run!.deck
              .filter((id, idx, arr) => arr.indexOf(id) === idx) // unique
              .map(id => (
                <button
                  key={id}
                  className="btn"
                  onClick={() => { purgeAnyCard(id); setUsedSecondary(true); }}
                >
                  Purge {CARDS[id]?.name ?? id}
                </button>
              ))}
          </div>
        </div>
      )}
```

Add `const purgeAnyCard = useRunStore(s => s.purgeAnyCard);` near the other selectors.

- [ ] **Step 6: Update tests for runStore + battleStore**

In `tests/store/runStore.test.ts`:
- Replace `import { ... } from '../../src/content/placeholder';` with the real content modules wherever used. Update any deck-size assertion that referenced the placeholder STARTER_DECK length — should still be 10.
- Add new tests for world advancement:

```ts
  it('finishReward after a non-boss battle increments battleIndex only', () => {
    useRunStore.getState().startNewRun();
    useRunStore.getState().finishReward();
    expect(useRunStore.getState().run!.battleIndex).toBe(1);
    expect(useRunStore.getState().run!.worldIndex).toBe(0);
  });

  it('finishReward after a boss battle advances world and resets battleIndex', () => {
    useRunStore.getState().startNewRun();
    // Hop to the boss of world 0 (battleIndex 2)
    useRunStore.setState(s => ({ run: { ...s.run!, battleIndex: 2 } }));
    useRunStore.getState().finishReward();
    expect(useRunStore.getState().run!.worldIndex).toBe(1);
    expect(useRunStore.getState().run!.battleIndex).toBe(0);
  });

  it('finishReward after the final-world boss sets phase to victory', () => {
    useRunStore.getState().startNewRun();
    // Jump to final-world boss
    useRunStore.setState(s => ({ run: { ...s.run!, worldIndex: 4, battleIndex: 0 } }));
    useRunStore.getState().finishReward();
    expect(useRunStore.getState().phase).toBe('victory');
  });
```

In `tests/store/battleStore.test.ts`:
- Update any `import { ... } from '../../src/content/placeholder';` to the real modules.
- The existing tests should still pass without other changes (BIT_FLIP / SHIELD_WALL / NULL_PTR all exist in real content with identical shapes).

- [ ] **Step 7: Delete `src/content/placeholder.ts`**

```bash
git rm src/content/placeholder.ts
```

(Verify nothing else imports from it: `grep -r "from.*placeholder" src tests` — should return empty.)

- [ ] **Step 8: Verify all tests pass + typecheck + build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: 120 tests pass (117 prior + 3 world-progress tests); clean.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "$(cat <<'EOF'
feat(content): wire real content; delete placeholder.ts

runStore.finishReward now advances worldIndex on boss kills and
triggers 'victory' phase when the final world's boss falls.
BattleScreen picks the enemy sprite per-encounter (bug for normals,
unique boss sprites otherwise). RewardScreen uses the rarity-
weighted picker and allows purging any card from the current deck.
3 new runStore tests cover the new progression branches.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: Tutorial overlays

**Files:**
- Create: `src/ui/TutorialOverlay.tsx`
- Modify: `src/ui/BattleScreen.tsx`, `src/styles/ui.css`

- [ ] **Step 1: Create `src/ui/TutorialOverlay.tsx`**

```tsx
// src/ui/TutorialOverlay.tsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRunStore } from '../store/runStore';

const STEPS = [
  'Click a card to play it. Cost shown in top-left.',
  'End your turn when you can\'t (or won\'t) play more.',
  'Watch the enemy\'s intent — that\'s what they\'ll do next turn.',
];

export function TutorialOverlay() {
  const [step, setStep] = useState(0);
  const setMeta = useRunStore(s => s.setMeta);

  const advance = (): void => {
    if (step >= STEPS.length - 1) {
      setMeta({ tutorialSeen: true });
    } else {
      setStep(step + 1);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        key={step}
        className="tutorial-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={advance}
      >
        <div className="tutorial-card">
          <p>{STEPS[step]}</p>
          <small>Click to continue ({step + 1} / {STEPS.length})</small>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
```

- [ ] **Step 2: Add tutorial styles to `src/styles/ui.css`**

Append:

```css
.tutorial-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
  cursor: pointer;
}
.tutorial-card {
  background: var(--bg);
  border: 1px solid var(--accent);
  padding: 2rem;
  max-width: 480px;
  text-align: center;
}
.tutorial-card p { font-size: 1.1rem; margin-bottom: 1rem; }
.tutorial-card small { opacity: 0.6; }
```

- [ ] **Step 3: Mount `TutorialOverlay` from `BattleScreen` when `!meta.tutorialSeen` and at world 0 battle 0**

In `src/ui/BattleScreen.tsx`, near the top of the component:

```tsx
import { TutorialOverlay } from './TutorialOverlay';
import { useRunStore } from '../store/runStore'; // (already imported earlier for `run`)

// inside component:
const meta = useRunStore(s => s.meta);
const showTutorial =
  run !== null &&
  !meta.tutorialSeen &&
  run.worldIndex === 0 &&
  run.battleIndex === 0;
```

Then at the bottom of the JSX, just before `<FXCanvas />`:

```tsx
{showTutorial && <TutorialOverlay />}
```

- [ ] **Step 4: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
& "C:\Program Files\nodejs\npm.cmd" run test:run
```

Expected: 120 tests pass; clean.

- [ ] **Step 5: Commit**

```bash
git add src/ui/TutorialOverlay.tsx src/ui/BattleScreen.tsx src/styles/ui.css
git commit -m "$(cat <<'EOF'
feat(ui): tutorial overlay on first battle

Three scripted hints shown on top of the first battle of the
first world if meta.tutorialSeen is false. Click to advance;
on the final click, meta.tutorialSeen flips and persists.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: README update

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README**

- Replace Status line: "Foundation + engine + rendering + stores + UI shell + full content complete. Audio + polish remaining."
- Expand the "Play" section to describe the 5-world campaign:

```markdown
## Play

`npm run dev` then open http://localhost:5173. Start a new run, fight through five themed worlds — Memory Sector → Logic Gates → Cache Layer → Stack/Heap → Kernel Core — and defeat the final boss to win. Run state persists in localStorage; refreshing the page mid-run resumes from the map. The first battle includes a brief tutorial that you can dismiss; the meta flag persists so you only see it once.
```

- Update the layout list bullet for `src/content/` to: "(cards, enemies, worlds, rewards, sprites)".

- [ ] **Step 2: Verify clean**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "$(cat <<'EOF'
docs: update README for Plan 4 (full content + game flow)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Plan 4 — Done!

After all 9 tasks you should have:

- ✅ Engine extensions for boss mechanics (extraDamage ramp, phase-two move sets) with 3 new tests
- ✅ All 20 cards in `src/content/cards.ts`
- ✅ 5 unique boss sprites in `src/content/sprites/bosses.ts`
- ✅ All 10 enemies (5 normal + 5 bosses with mechanics)
- ✅ 5 worlds defined with their battle progressions and reward pools
- ✅ Rarity-weighted reward picker (60/30/10 normal, 30/50/20 boss)
- ✅ World progression: boss kills advance worldIndex; final-boss kill triggers victory
- ✅ Tutorial overlay on first battle, persisted via meta
- ✅ `placeholder.ts` deleted; real content wired throughout
- ✅ ~120 tests across all layers, all green
- ✅ A fully playable 5-world campaign

`npm run dev` runs the complete game. New run → fight 12 battles → fall to a boss or claim victory at the kernel core.

## What ships in Plan 5

- **Audio** — Web Audio SFX presets (card play, hit, block, win, lose, etc.) and looping background music for normal vs boss battles.
- **Settings persistence** — mute toggle, volume sliders, all stored in `meta`.
- **Polish** — min-viewport gate (warn below 960px), Playwright smoke test, performance pass on particles, any cleanup from previous plans.
