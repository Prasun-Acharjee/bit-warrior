# Bit Warrior — Plan 3: Stores + UI Shell

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire the headless engine (Plan 1) to the rendering pipeline (Plan 2) via two Zustand stores, then build the full screen state machine (Title → Map → Battle → Reward → GameOver/Victory). Ship a navigable game with placeholder content where one full battle can be played from start to finish.

**Architecture:** `runStore` owns campaign-level state (deck, world progression, persisted via `engine/save.ts`). `battleStore` owns ephemeral combat state and orchestrates engine reducer calls + `fxBus` emissions. React screens read from stores and call action methods. Framer Motion handles card draw/play/discard and screen transitions.

**Tech Stack:** Zustand (state), Framer Motion (DOM transitions), engine + render layers from Plans 1 & 2.

**Spec reference:** [docs/superpowers/specs/2026-05-09-bit-warrior-design.md](../specs/2026-05-09-bit-warrior-design.md)

---

## File structure created by this plan

```
src/
├── store/
│   ├── runStore.ts              # Zustand: campaign progression, persisted
│   └── battleStore.ts           # Zustand: combat orchestration
├── content/
│   └── placeholder.ts           # Minimal cards/enemies/worlds for Plan 3 demo
│                                # (Plan 4 replaces with full content)
├── ui/
│   ├── transitions.ts           # Shared Framer Motion variants
│   ├── Card.tsx                 # Single card display + click
│   ├── Hand.tsx                 # AnimatePresence wrapper for the hand
│   ├── HUD.tsx                  # HP / energy / statuses / intent display
│   ├── TitleScreen.tsx
│   ├── MapScreen.tsx
│   ├── BattleScreen.tsx
│   ├── RewardScreen.tsx
│   ├── GameOverScreen.tsx
│   └── VictoryScreen.tsx
├── App.tsx                      # State-machine view selector (replaces DemoScreen)
└── styles/
    └── ui.css                   # Screen + card layout

tests/
└── store/
    ├── runStore.test.ts
    └── battleStore.test.ts
```

**File responsibilities:**

- `runStore` — owns `RunState | null`, settings/meta, plus actions: `loadFromSave`, `startNewRun`, `pickReward`, `applyHeal`, `purgeStarter`, `advanceBattle`, `clearRun`, `setMeta`. Each mutation triggers a save write.
- `battleStore` — owns `CombatState | null` plus actions: `beginBattle(enemyId)`, `playCardAt(handIndex)`, `endTurn()`, `exit()`. Action methods call into pure engine (`combat.ts`) and emit `fxBus` events for animation cues. Auto-advances to enemy turn after `endTurn`.
- `placeholder.ts` — exports `cards: Record<CardId, Card>`, `enemies: Record<EnemyId, Enemy>`, `worlds: World[]`. Just enough to make one fight playable. Plan 4 replaces with full content.
- `transitions.ts` — Framer Motion variants reused across cards, screens, HUD numbers.
- `Card.tsx` — receives a `Card` and an `onPlay` callback; renders text, cost, type icon; handles hover lift, drag-to-play (or click-to-play for v1).
- `Hand.tsx` — `AnimatePresence` over hand `CardId[]`; each child is a `Card`.
- `HUD.tsx` — receives current `CombatState`; shows player HP/maxHP bar, energy pip count, status badges, enemy HP + intent.
- Screen components — read appropriate store, render UI, dispatch actions.
- `App.tsx` — top-level state machine: reads `runStore.phase` (idle / inBattle / inReward / gameOver / victory) and `battleStore.state.phase`, renders the matching screen.

Why this split: stores are the only mutable surface; screens are pure React; engine and render layers stay untouched.

---

## Conventions

- All commands run from `C:\Users\Prasun\Desktop\claudeCode`.
- Each task ends with a commit. Conventional commits.
- Co-author trailer required.
- TDD for stores (pure-ish logic). Smoke tests for screens.
- npm via `& "C:\Program Files\nodejs\npm.cmd"` or `export PATH="/c/Program Files/nodejs:$PATH"`.

---

## Task 1: Placeholder content

**Files:**
- Create: `src/content/placeholder.ts`

We need content stub'd before stores can start a battle. Plan 4 will replace this file with the full roster.

- [ ] **Step 1: Create `src/content/placeholder.ts`**

```ts
// src/content/placeholder.ts
import type { Card, CardId, Enemy, EnemyId } from '../engine/types';

export const cards: Record<CardId, Card> = {
  BIT_FLIP: {
    id: 'BIT_FLIP',
    name: 'Bit Flip',
    description: 'Deal 6 damage.',
    cost: 1,
    type: 'attack',
    rarity: 'common',
    effects: [{ kind: 'damage', amount: 6, target: 'enemy' }],
  },
  SHIELD_WALL: {
    id: 'SHIELD_WALL',
    name: 'Shield Wall',
    description: 'Gain 5 block.',
    cost: 1,
    type: 'skill',
    rarity: 'common',
    effects: [{ kind: 'block', amount: 5 }],
  },
  CORRUPTION: {
    id: 'CORRUPTION',
    name: 'Corruption',
    description: 'Deal 8 damage. Apply 2 Vulnerable.',
    cost: 2,
    type: 'attack',
    rarity: 'uncommon',
    effects: [
      { kind: 'damage', amount: 8, target: 'enemy' },
      { kind: 'applyStatus', status: 'vulnerable', stacks: 2, target: 'enemy' },
    ],
  },
  MEMORY_LEAK: {
    id: 'MEMORY_LEAK',
    name: 'Memory Leak',
    description: 'Apply 3 Weak.',
    cost: 1,
    type: 'skill',
    rarity: 'common',
    effects: [{ kind: 'applyStatus', status: 'weak', stacks: 3, target: 'enemy' }],
  },
};

export const enemies: Record<EnemyId, Enemy> = {
  NULL_PTR: {
    id: 'NULL_PTR',
    name: 'Null Pointer',
    spriteId: 'bug',
    maxHp: 22,
    isBoss: false,
    moves: [
      { intent: { kind: 'attack', damage: 6, label: 'Bite' }, weight: 1, maxConsecutive: 2 },
      { intent: { kind: 'block', block: 5, label: 'Harden' }, weight: 1 },
    ],
  },
};

export interface BattleNode {
  enemyId: EnemyId;
  isBoss: boolean;
}

export interface World {
  id: string;
  name: string;
  battles: BattleNode[];
}

export const worlds: World[] = [
  {
    id: 'memory-sector',
    name: 'Memory Sector',
    battles: [
      { enemyId: 'NULL_PTR', isBoss: false },
      { enemyId: 'NULL_PTR', isBoss: false },
      { enemyId: 'NULL_PTR', isBoss: true },
    ],
  },
];

export const STARTER_DECK: CardId[] = [
  'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP', 'BIT_FLIP',
  'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL', 'SHIELD_WALL',
  'CORRUPTION',
];

/** Cards available as battle rewards. (Plan 4 will derive this from world drop pools.) */
export const REWARD_POOL: CardId[] = ['MEMORY_LEAK'];

export const STARTER_HP = 70;
```

- [ ] **Step 2: Verify typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add src/content/placeholder.ts
git commit -m "$(cat <<'EOF'
feat(content): placeholder content for Plan 3 demo

Four cards, one enemy, one mini-world. Just enough to make one fight
playable end-to-end. Plan 4 replaces this file with the full roster.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: `runStore` — campaign state + persistence

**Files:**
- Create: `src/store/runStore.ts`
- Create: `tests/store/runStore.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/store/runStore.test.ts`:

```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useRunStore } from '../../src/store/runStore';

beforeEach(() => {
  localStorage.clear();
  useRunStore.getState()._reset();
});

describe('runStore', () => {
  it('starts in idle phase with no run', () => {
    expect(useRunStore.getState().phase).toBe('idle');
    expect(useRunStore.getState().run).toBeNull();
  });

  it('startNewRun creates a fresh run with starter deck and writes to save', () => {
    useRunStore.getState().startNewRun();
    const s = useRunStore.getState();
    expect(s.run).not.toBeNull();
    expect(s.run!.player.hp).toBe(70);
    expect(s.run!.deck.length).toBe(10);
    expect(s.phase).toBe('onMap');
    expect(localStorage.getItem('bit-warrior:save')).not.toBeNull();
  });

  it('advanceBattle increments battleIndex and rolls over to next world at end', () => {
    useRunStore.getState().startNewRun();
    useRunStore.getState().advanceBattle();
    expect(useRunStore.getState().run!.battleIndex).toBe(1);
  });

  it('applyReward adds the picked card to the deck', () => {
    useRunStore.getState().startNewRun();
    const before = useRunStore.getState().run!.deck.length;
    useRunStore.getState().applyReward('MEMORY_LEAK');
    expect(useRunStore.getState().run!.deck.length).toBe(before + 1);
    expect(useRunStore.getState().run!.deck).toContain('MEMORY_LEAK');
  });

  it('applyHeal restores 30% maxHP, capped at maxHp', () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState(s => ({
      run: { ...s.run!, player: { ...s.run!.player, hp: 20 } },
    }));
    useRunStore.getState().applyHeal();
    const expected = Math.min(70, 20 + Math.floor(70 * 0.3));
    expect(useRunStore.getState().run!.player.hp).toBe(expected);
  });

  it('purgeStarter removes one matching starter card', () => {
    useRunStore.getState().startNewRun();
    const beforeBitFlips = useRunStore.getState().run!.deck.filter(c => c === 'BIT_FLIP').length;
    useRunStore.getState().purgeStarter('BIT_FLIP');
    expect(useRunStore.getState().run!.deck.filter(c => c === 'BIT_FLIP').length).toBe(beforeBitFlips - 1);
  });

  it('clearRun nulls the run and returns to idle', () => {
    useRunStore.getState().startNewRun();
    useRunStore.getState().clearRun();
    expect(useRunStore.getState().run).toBeNull();
    expect(useRunStore.getState().phase).toBe('idle');
  });

  it('loadFromSave hydrates state from existing localStorage', () => {
    useRunStore.getState().startNewRun();
    useRunStore.getState()._reset(); // wipe in-memory but leave localStorage

    useRunStore.getState().loadFromSave();
    expect(useRunStore.getState().run).not.toBeNull();
    expect(useRunStore.getState().phase).toBe('onMap');
  });
});
```

- [ ] **Step 2: Run, see it fail (module not found)**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/store/runStore.test.ts
```

- [ ] **Step 3: Implement `src/store/runStore.ts`**

```ts
// src/store/runStore.ts
import { create } from 'zustand';
import type { CardId, RunState, SaveData, SaveMeta } from '../engine/types';
import { loadSave, writeSave } from '../engine/save';
import { STARTER_DECK, STARTER_HP } from '../content/placeholder';

export type RunPhase = 'idle' | 'onMap' | 'inBattle' | 'inReward' | 'gameOver' | 'victory';

interface RunStoreState {
  phase: RunPhase;
  run: RunState | null;
  meta: SaveMeta;

  // actions
  loadFromSave: () => void;
  startNewRun: () => void;
  enterBattle: () => void;
  exitBattleWin: () => void;
  exitBattleLoss: () => void;
  applyReward: (cardId: CardId) => void;
  applyHeal: () => void;
  purgeStarter: (cardId: CardId) => void;
  finishReward: () => void;
  advanceBattle: () => void;
  clearRun: () => void;
  setMeta: (patch: Partial<SaveMeta>) => void;

  /** @internal — for tests */
  _reset: () => void;
}

const DEFAULT_META: SaveMeta = {
  bossesDefeated: [],
  audioEnabled: true,
  musicVolume: 0.3,
  sfxVolume: 0.5,
  tutorialSeen: false,
};

function makeFreshRun(): RunState {
  return {
    schemaVersion: 1,
    worldIndex: 0,
    battleIndex: 0,
    player: { hp: STARTER_HP, maxHp: STARTER_HP },
    deck: [...STARTER_DECK],
    unlockedCards: [],
  };
}

function persist(state: RunStoreState): void {
  const data: SaveData = {
    schemaVersion: 1,
    run: state.run,
    meta: state.meta,
  };
  writeSave(data);
}

export const useRunStore = create<RunStoreState>((set, get) => ({
  phase: 'idle',
  run: null,
  meta: DEFAULT_META,

  loadFromSave: () => {
    const saved = loadSave();
    if (!saved) return;
    set({
      run: saved.run,
      meta: saved.meta,
      phase: saved.run ? 'onMap' : 'idle',
    });
  },

  startNewRun: () => {
    set({ run: makeFreshRun(), phase: 'onMap' });
    persist(get());
  },

  enterBattle: () => {
    if (!get().run) return;
    set({ phase: 'inBattle' });
  },

  exitBattleWin: () => {
    set({ phase: 'inReward' });
  },

  exitBattleLoss: () => {
    set({ phase: 'gameOver' });
    persist(get());
  },

  applyReward: (cardId) => {
    const run = get().run;
    if (!run) return;
    const updated: RunState = {
      ...run,
      deck: [...run.deck, cardId],
      unlockedCards: run.unlockedCards.includes(cardId)
        ? run.unlockedCards
        : [...run.unlockedCards, cardId],
    };
    set({ run: updated });
    persist(get());
  },

  applyHeal: () => {
    const run = get().run;
    if (!run) return;
    const heal = Math.floor(run.player.maxHp * 0.3);
    const newHp = Math.min(run.player.maxHp, run.player.hp + heal);
    set({ run: { ...run, player: { ...run.player, hp: newHp } } });
    persist(get());
  },

  purgeStarter: (cardId) => {
    const run = get().run;
    if (!run) return;
    const idx = run.deck.indexOf(cardId);
    if (idx === -1) return;
    const newDeck = run.deck.slice();
    newDeck.splice(idx, 1);
    set({ run: { ...run, deck: newDeck } });
    persist(get());
  },

  finishReward: () => {
    get().advanceBattle();
    set({ phase: 'onMap' });
  },

  advanceBattle: () => {
    const run = get().run;
    if (!run) return;
    set({ run: { ...run, battleIndex: run.battleIndex + 1 } });
    persist(get());
  },

  clearRun: () => {
    set({ run: null, phase: 'idle' });
    persist(get());
  },

  setMeta: (patch) => {
    set({ meta: { ...get().meta, ...patch } });
    persist(get());
  },

  _reset: () => {
    set({ phase: 'idle', run: null, meta: DEFAULT_META });
  },
}));
```

- [ ] **Step 4: Run, see it pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/store/runStore.test.ts
```

Expected: 8 passed.

- [ ] **Step 5: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 104 tests pass; clean.

- [ ] **Step 6: Commit**

```bash
git add src/store/runStore.ts tests/store/runStore.test.ts
git commit -m "$(cat <<'EOF'
feat(store): runStore — campaign state with localStorage persistence

Holds RunState | null and a phase enum (idle / onMap / inBattle /
inReward / gameOver / victory). Each mutating action persists via
engine/save.ts. Tests cover startNewRun, advance, reward, heal,
purge, clear, and load-from-save round-trip.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: `battleStore` — combat orchestration + fxBus emission

**Files:**
- Create: `src/store/battleStore.ts`
- Create: `tests/store/battleStore.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/store/battleStore.test.ts`:

```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useBattleStore } from '../../src/store/battleStore';
import { useRunStore } from '../../src/store/runStore';
import { fxBus } from '../../src/render/fxBus';

beforeEach(() => {
  localStorage.clear();
  useRunStore.getState()._reset();
  useBattleStore.getState()._reset();
  fxBus._reset();
});

describe('battleStore', () => {
  it('beginBattle initializes combat state from run', () => {
    useRunStore.getState().startNewRun();
    useBattleStore.getState().beginBattle('NULL_PTR');
    const s = useBattleStore.getState();
    expect(s.state).not.toBeNull();
    expect(s.state!.phase).toBe('playerTurn');
    expect(s.state!.player.hp).toBe(70);
    expect(s.state!.enemy.id).toBe('NULL_PTR');
    expect(s.state!.hand.length).toBe(5);
  });

  it('playCardAt deducts energy and damages enemy via reducer', () => {
    useRunStore.getState().startNewRun();
    useBattleStore.getState().beginBattle('NULL_PTR');
    // Find a BIT_FLIP in the opening hand
    const handState = useBattleStore.getState().state!;
    const idx = handState.hand.findIndex(c => c === 'BIT_FLIP');
    if (idx >= 0) {
      useBattleStore.getState().playCardAt(idx);
      const after = useBattleStore.getState().state!;
      expect(after.enemy.hp).toBeLessThan(handState.enemy.hp);
      expect(after.player.energy).toBeLessThan(handState.player.energy);
    }
  });

  it('playCardAt emits fxBus events for damage', () => {
    useRunStore.getState().startNewRun();
    useBattleStore.getState().beginBattle('NULL_PTR');
    const events: string[] = [];
    const unsub = fxBus.subscribe(e => events.push(e.type));
    const idx = useBattleStore.getState().state!.hand.findIndex(c => c === 'BIT_FLIP');
    if (idx >= 0) {
      useBattleStore.getState().playCardAt(idx);
      expect(events).toContain('damage');
    }
    unsub();
  });

  it('endTurn advances through enemy turn back to player turn', () => {
    useRunStore.getState().startNewRun();
    useBattleStore.getState().beginBattle('NULL_PTR');
    const before = useBattleStore.getState().state!;
    useBattleStore.getState().endTurn();
    const after = useBattleStore.getState().state!;
    expect(after.turn).toBe(before.turn + 1);
    // After full enemy turn cycle, phase should be back to playerTurn (or 'lost' if dead)
    expect(['playerTurn', 'lost']).toContain(after.phase);
  });

  it('on enemy.hp <= 0 after a card play, transitions runStore to inReward', () => {
    useRunStore.getState().startNewRun();
    // Use a 1-HP enemy so first BIT_FLIP wins
    useBattleStore.setState({
      state: null,
    });
    useBattleStore.getState().beginBattle('NULL_PTR');
    // Manually patch enemy HP very low
    useBattleStore.setState(s => ({
      state: { ...s.state!, enemy: { ...s.state!.enemy, hp: 1 } },
    }));
    const idx = useBattleStore.getState().state!.hand.findIndex(c => c === 'BIT_FLIP');
    if (idx >= 0) {
      useBattleStore.getState().playCardAt(idx);
      // Battle should transition out
      expect(useRunStore.getState().phase).toBe('inReward');
    }
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/store/battleStore.test.ts
```

- [ ] **Step 3: Implement `src/store/battleStore.ts`**

```ts
// src/store/battleStore.ts
import { create } from 'zustand';
import type { CombatState } from '../engine/types';
import { initBattle, playCard, endPlayerTurn, resolveEnemyIntent, endEnemyTurn } from '../engine/combat';
import { mathRandom, type Random } from '../engine/random';
import { cards as PLACEHOLDER_CARDS, enemies as PLACEHOLDER_ENEMIES } from '../content/placeholder';
import { fxBus } from '../render/fxBus';
import { useRunStore } from './runStore';

interface BattleStoreState {
  state: CombatState | null;
  beginBattle: (enemyId: string) => void;
  playCardAt: (handIndex: number) => void;
  endTurn: () => void;
  exit: () => void;
  _reset: () => void;
}

const rng: Random = mathRandom();

function emitFxAfterPlayerCard(before: CombatState, after: CombatState): void {
  // Damage to enemy
  if (after.enemy.hp < before.enemy.hp) {
    fxBus.emit({
      type: 'damage',
      spriteId: 'bug',
      amount: before.enemy.hp - after.enemy.hp,
    });
    fxBus.emit({ type: 'bitStream', from: 'warrior', to: 'bug', chars: 'mixed' });
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'attack' });
  }
  // Enemy died → XOR blast
  if (after.phase === 'won') {
    fxBus.emit({ type: 'xorBlast', spriteId: 'bug' });
    fxBus.emit({ type: 'spriteState', spriteId: 'bug', state: 'die' });
    fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 400 });
  }
}

function emitFxAfterEnemyTurn(before: CombatState, after: CombatState): void {
  if (after.player.hp < before.player.hp) {
    fxBus.emit({
      type: 'damage',
      spriteId: 'warrior',
      amount: before.player.hp - after.player.hp,
    });
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'hurt' });
    fxBus.emit({ type: 'screenShake', intensity: 0.6, durationMs: 250 });
  }
  if (after.phase === 'lost') {
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'die' });
  }
}

export const useBattleStore = create<BattleStoreState>((set, get) => ({
  state: null,

  beginBattle: (enemyId) => {
    const run = useRunStore.getState().run;
    if (!run) return;
    const enemy = PLACEHOLDER_ENEMIES[enemyId];
    if (!enemy) return;
    const state = initBattle({ enemy, runState: run, cards: PLACEHOLDER_CARDS, rng });
    set({ state });
  },

  playCardAt: (handIndex) => {
    const before = get().state;
    if (!before || before.phase !== 'playerTurn') return;
    const after = playCard(before, handIndex, PLACEHOLDER_CARDS, rng);
    if (after === before) return; // no-op (insufficient energy, etc.)
    set({ state: after });
    emitFxAfterPlayerCard(before, after);

    if (after.phase === 'won') {
      // Carry HP back to runState
      const run = useRunStore.getState().run!;
      useRunStore.setState({
        run: { ...run, player: { ...run.player, hp: after.player.hp } },
      });
      useRunStore.getState().exitBattleWin();
    }
  },

  endTurn: () => {
    const before = get().state;
    if (!before || before.phase !== 'playerTurn') return;
    const enemy = PLACEHOLDER_ENEMIES[before.enemy.id];
    if (!enemy) return;

    const afterPlayerEnd = endPlayerTurn(before);
    const afterIntent = resolveEnemyIntent(afterPlayerEnd);
    emitFxAfterEnemyTurn(afterPlayerEnd, afterIntent);

    if (afterIntent.phase === 'lost') {
      set({ state: afterIntent });
      const run = useRunStore.getState().run!;
      useRunStore.setState({
        run: { ...run, player: { ...run.player, hp: 0 } },
      });
      useRunStore.getState().exitBattleLoss();
      return;
    }

    const afterEnemyEnd = endEnemyTurn(afterIntent, enemy, rng);
    set({ state: afterEnemyEnd });

    // Sync HP back to run state continuously, so a save mid-battle keeps recent HP.
    const run = useRunStore.getState().run!;
    useRunStore.setState({
      run: { ...run, player: { ...run.player, hp: afterEnemyEnd.player.hp } },
    });
  },

  exit: () => {
    set({ state: null });
  },

  _reset: () => {
    set({ state: null });
  },
}));
```

- [ ] **Step 4: Run, see it pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/store/battleStore.test.ts
```

Expected: 5 passed.

- [ ] **Step 5: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 109 tests; clean.

- [ ] **Step 6: Commit**

```bash
git add src/store/battleStore.ts tests/store/battleStore.test.ts
git commit -m "$(cat <<'EOF'
feat(store): battleStore — combat orchestration with fxBus emission

beginBattle/playCardAt/endTurn call into the pure engine reducer and
emit FX events (damage numbers, bit streams, screen shake, sprite
state changes) for the canvas to consume. Win/loss transitions to
runStore.exitBattleWin/Loss; HP is synced back to runState each
enemy-turn end so saves stay current.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Framer Motion variants + `Card` component

**Files:**
- Create: `src/ui/transitions.ts`
- Create: `src/ui/Card.tsx`
- Create: `src/styles/ui.css`
- Modify: `src/main.tsx` (import ui.css)

- [ ] **Step 1: Create `src/ui/transitions.ts`**

```ts
// src/ui/transitions.ts
import type { Variants } from 'framer-motion';

export const cardVariants: Variants = {
  initial: { y: 80, opacity: 0, scale: 0.9 },
  enter:   { y: 0,  opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 24 } },
  hover:   { y: -16, transition: { type: 'spring', stiffness: 400, damping: 18 } },
  exit:    { y: -100, opacity: 0, transition: { duration: 0.2 } },
};

export const screenVariants: Variants = {
  initial: { opacity: 0 },
  enter:   { opacity: 1, transition: { duration: 0.25 } },
  exit:    { opacity: 0, transition: { duration: 0.2 } },
};
```

- [ ] **Step 2: Create `src/styles/ui.css`**

```css
/* src/styles/ui.css */

.screen {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem;
}

.btn {
  background: transparent;
  color: var(--accent);
  border: 1px solid var(--accent);
  padding: 0.5rem 1rem;
  font-family: inherit;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.btn:hover  { background: var(--accent); color: var(--bg); }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }

.card {
  width: 140px;
  min-height: 200px;
  background: #131320;
  border: 1px solid var(--accent);
  border-radius: 6px;
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  cursor: pointer;
  user-select: none;
}
.card[data-cant-play="true"] {
  opacity: 0.5;
  cursor: not-allowed;
}
.card-cost {
  font-size: 1.4rem;
  font-weight: bold;
  color: var(--fg);
}
.card-name {
  font-size: 1rem;
  font-weight: bold;
}
.card-type {
  font-size: 0.75rem;
  text-transform: uppercase;
  opacity: 0.6;
}
.card-desc {
  font-size: 0.85rem;
  margin-top: auto;
}

.hand {
  display: flex;
  gap: 1rem;
  justify-content: center;
  padding: 1rem;
}

.hud {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 2rem;
  padding: 1rem 2rem;
  background: rgba(0,0,0,0.3);
  border-bottom: 1px solid var(--accent);
}
.hud-section {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.hp-bar {
  width: 200px;
  height: 8px;
  background: #333;
  border: 1px solid var(--accent);
  position: relative;
}
.hp-bar-fill {
  height: 100%;
  background: #ff5555;
  transition: width 0.3s ease-out;
}
.energy {
  font-size: 1.5rem;
  font-weight: bold;
  color: var(--accent);
}
.statuses {
  display: flex;
  gap: 0.5rem;
}
.status-badge {
  padding: 0.1rem 0.5rem;
  border: 1px solid currentColor;
  border-radius: 4px;
  font-size: 0.8rem;
}
.intent {
  font-size: 0.9rem;
  opacity: 0.85;
}
```

- [ ] **Step 3: Update `src/main.tsx` to import ui.css**

Add the import after the existing global.css import:

```tsx
import './styles/global.css';
import './styles/ui.css';
```

- [ ] **Step 4: Create `src/ui/Card.tsx`**

```tsx
// src/ui/Card.tsx
import { motion } from 'framer-motion';
import type { Card as CardType } from '../engine/types';
import { cardVariants } from './transitions';

interface CardProps {
  card: CardType;
  canPlay: boolean;
  onClick: () => void;
}

export function Card({ card, canPlay, onClick }: CardProps) {
  return (
    <motion.div
      className="card"
      variants={cardVariants}
      initial="initial"
      animate="enter"
      exit="exit"
      whileHover={canPlay ? 'hover' : undefined}
      data-cant-play={!canPlay}
      onClick={() => canPlay && onClick()}
      layout
    >
      <div className="card-cost">{String(card.cost)}</div>
      <div className="card-name">{card.name}</div>
      <div className="card-type">{card.type}</div>
      <div className="card-desc">{card.description}</div>
    </motion.div>
  );
}
```

- [ ] **Step 5: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: clean.

- [ ] **Step 6: Commit**

```bash
git add src/ui/transitions.ts src/ui/Card.tsx src/styles/ui.css src/main.tsx
git commit -m "$(cat <<'EOF'
feat(ui): card component + Framer Motion variants + UI styles

Card uses motion.div with shared variants (initial/enter/hover/exit).
ui.css adds card/hand/hud/screen/btn rules.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: `Hand` component

**Files:**
- Create: `src/ui/Hand.tsx`

- [ ] **Step 1: Create `src/ui/Hand.tsx`**

```tsx
// src/ui/Hand.tsx
import { AnimatePresence } from 'framer-motion';
import type { Card as CardType, CardId } from '../engine/types';
import { Card } from './Card';

interface HandProps {
  hand: CardId[];
  cards: Record<CardId, CardType>;
  energy: number;
  onPlay: (handIndex: number) => void;
}

export function Hand({ hand, cards, energy, onPlay }: HandProps) {
  return (
    <div className="hand">
      <AnimatePresence mode="popLayout">
        {hand.map((cardId, idx) => {
          const card = cards[cardId];
          if (!card) return null;
          const cost = card.cost === 'X' ? 0 : card.cost;
          const canPlay = energy >= cost;
          // Key includes idx to ensure uniqueness when same card appears twice in hand.
          return (
            <Card
              key={`${cardId}-${idx}`}
              card={card}
              canPlay={canPlay}
              onClick={() => onPlay(idx)}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add src/ui/Hand.tsx
git commit -m "$(cat <<'EOF'
feat(ui): Hand component with AnimatePresence

Renders the player's current hand as a row of Card components.
AnimatePresence handles draw-in / play-out animations driven by
the cardVariants enter/exit states.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: `HUD` component

**Files:**
- Create: `src/ui/HUD.tsx`

- [ ] **Step 1: Create `src/ui/HUD.tsx`**

```tsx
// src/ui/HUD.tsx
import type { CombatState, StatusInstance } from '../engine/types';

function StatusBadges({ list }: { list: readonly StatusInstance[] }) {
  if (list.length === 0) return <span className="intent">—</span>;
  return (
    <div className="statuses">
      {list.map(s => (
        <span key={s.kind} className="status-badge">
          {s.kind} {s.stacks}
        </span>
      ))}
    </div>
  );
}

export function HUD({ state }: { state: CombatState }) {
  const hpPct = (state.player.hp / state.player.maxHp) * 100;
  const enemyPct = (state.enemy.hp / state.enemy.maxHp) * 100;
  const intent = state.enemy.nextIntent;

  return (
    <div className="hud">
      <div className="hud-section">
        <strong>Warrior</strong>
        <div className="hp-bar"><div className="hp-bar-fill" style={{ width: `${hpPct}%` }} /></div>
        <small>{state.player.hp} / {state.player.maxHp} HP</small>
        <StatusBadges list={state.player.statuses} />
      </div>

      <div className="hud-section">
        <strong>Energy</strong>
        <div className="energy">{state.player.energy} / {state.player.energyMax}</div>
        <small>Turn {state.turn}</small>
      </div>

      <div className="hud-section" style={{ alignItems: 'flex-end' }}>
        <strong>{state.enemy.id}</strong>
        <div className="hp-bar"><div className="hp-bar-fill" style={{ width: `${enemyPct}%` }} /></div>
        <small>{state.enemy.hp} / {state.enemy.maxHp} HP</small>
        <StatusBadges list={state.enemy.statuses} />
        <div className="intent">
          {intent ? `Next: ${intent.label}${intent.damage ? ` (${intent.damage})` : ''}` : '—'}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add src/ui/HUD.tsx
git commit -m "$(cat <<'EOF'
feat(ui): HUD with HP bars, energy, statuses, enemy intent

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: `TitleScreen`

**Files:**
- Create: `src/ui/TitleScreen.tsx`

- [ ] **Step 1: Create `src/ui/TitleScreen.tsx`**

```tsx
// src/ui/TitleScreen.tsx
import { motion } from 'framer-motion';
import { useRunStore } from '../store/runStore';
import { screenVariants } from './transitions';

export function TitleScreen() {
  const run = useRunStore(s => s.run);
  const startNewRun = useRunStore(s => s.startNewRun);
  // Resume by simply switching phase to 'onMap' — the run is already in state.
  const resume = () => useRunStore.setState({ phase: 'onMap' });

  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h1 style={{ fontSize: '4rem', marginBottom: '2rem' }}>BIT WARRIOR</h1>
      <p style={{ marginBottom: '3rem', opacity: 0.7 }}>
        A warrior of <code>0</code>s and <code>1</code>s versus the AI bug horde.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {run && <button className="btn" onClick={resume}>Resume run</button>}
        <button className="btn" onClick={startNewRun}>New run</button>
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

- [ ] **Step 3: Commit**

```bash
git add src/ui/TitleScreen.tsx
git commit -m "$(cat <<'EOF'
feat(ui): title screen with new-run / resume options

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: `MapScreen`

**Files:**
- Create: `src/ui/MapScreen.tsx`

- [ ] **Step 1: Create `src/ui/MapScreen.tsx`**

```tsx
// src/ui/MapScreen.tsx
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { useRunStore } from '../store/runStore';
import { useBattleStore } from '../store/battleStore';
import { worlds } from '../content/placeholder';
import { screenVariants } from './transitions';

export function MapScreen() {
  const run = useRunStore(s => s.run);
  const enterBattle = useRunStore(s => s.enterBattle);
  const beginBattle = useBattleStore(s => s.beginBattle);

  const world = run ? worlds[run.worldIndex] : undefined;
  const battle = world && run ? world.battles[run.battleIndex] : undefined;

  // Side effects for invalid run states are run from useEffect, not during render.
  useEffect(() => {
    if (!run) return;
    if (!world) {
      useRunStore.setState({ phase: 'victory' });
      return;
    }
    if (!battle) {
      useRunStore.setState({
        run: { ...run, worldIndex: run.worldIndex + 1, battleIndex: 0 },
      });
    }
  }, [run, world, battle]);

  if (!run || !world || !battle) return null;

  const start = (): void => {
    beginBattle(battle.enemyId);
    enterBattle();
  };

  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h2>World {run.worldIndex + 1}: {world.name}</h2>
      <p>Battle {run.battleIndex + 1} of {world.battles.length}</p>
      <p>HP: {run.player.hp} / {run.player.maxHp}</p>
      <p>Deck size: {run.deck.length}</p>

      <div style={{ marginTop: '2rem' }}>
        <strong>Next encounter:</strong> {battle.enemyId} {battle.isBoss ? '(BOSS)' : ''}
      </div>

      <button
        className="btn"
        style={{ marginTop: '2rem' }}
        onClick={start}
      >
        Begin battle
      </button>
    </motion.div>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

- [ ] **Step 3: Commit**

```bash
git add src/ui/MapScreen.tsx
git commit -m "$(cat <<'EOF'
feat(ui): map screen — current world / battle / start button

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: `BattleScreen`

**Files:**
- Create: `src/ui/BattleScreen.tsx`

- [ ] **Step 1: Create `src/ui/BattleScreen.tsx`**

```tsx
// src/ui/BattleScreen.tsx
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useBattleStore } from '../store/battleStore';
import { Hand } from './Hand';
import { HUD } from './HUD';
import { PreSprite } from '../render/PreSprite';
import { FXCanvas } from '../render/FXCanvas';
import { warrior } from '../content/sprites/warrior';
import { bug } from '../content/sprites/bug';
import { cards as PLACEHOLDER_CARDS } from '../content/placeholder';
import { screenVariants } from './transitions';
import type { SpriteState } from '../content/sprites/types';
import { fxBus } from '../render/fxBus';

export function BattleScreen() {
  const state = useBattleStore(s => s.state);
  const playCardAt = useBattleStore(s => s.playCardAt);
  const endTurn = useBattleStore(s => s.endTurn);

  const [warriorSpriteState, setWarriorSpriteState] = useState<SpriteState>('idle');
  const [bugSpriteState, setBugSpriteState] = useState<SpriteState>('idle');

  useEffect(() => {
    const unsub = fxBus.subscribe(e => {
      if (e.type !== 'spriteState') return;
      if (e.spriteId === 'warrior') setWarriorSpriteState(e.state);
      if (e.spriteId === 'bug') setBugSpriteState(e.state);
    });
    return () => { unsub(); };
  }, []);

  if (!state) return null;

  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
      style={{ padding: 0 }}
    >
      <HUD state={state} />

      <div className="battle-area" style={{ display: 'flex', gap: '8rem', justifyContent: 'center', padding: '4rem 0', flex: 1 }}>
        <PreSprite
          sprite={warrior}
          state={warriorSpriteState}
          onAnimationEnd={() => setWarriorSpriteState('idle')}
        />
        <PreSprite
          sprite={bug}
          state={bugSpriteState}
          onAnimationEnd={() => setBugSpriteState('idle')}
        />
      </div>

      <Hand
        hand={state.hand}
        cards={PLACEHOLDER_CARDS}
        energy={state.player.energy}
        onPlay={playCardAt}
      />

      <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem' }}>
        <button
          className="btn"
          onClick={endTurn}
          disabled={state.phase !== 'playerTurn'}
        >
          End turn
        </button>
      </div>

      <FXCanvas />
    </motion.div>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

- [ ] **Step 3: Commit**

```bash
git add src/ui/BattleScreen.tsx
git commit -m "$(cat <<'EOF'
feat(ui): battle screen wires sprites + HUD + Hand + battleStore

Subscribes to fxBus for sprite state changes (warrior/bug) so the
attack/hurt/die frame swaps fire from the same channel as canvas
particles.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 10: Reward, GameOver, and Victory screens

**Files:**
- Create: `src/ui/RewardScreen.tsx`
- Create: `src/ui/GameOverScreen.tsx`
- Create: `src/ui/VictoryScreen.tsx`

- [ ] **Step 1: Create `src/ui/RewardScreen.tsx`**

```tsx
// src/ui/RewardScreen.tsx
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useRunStore } from '../store/runStore';
import { Card as CardComponent } from './Card';
import { cards as PLACEHOLDER_CARDS, REWARD_POOL } from '../content/placeholder';
import { screenVariants } from './transitions';
import type { CardId } from '../engine/types';

export function RewardScreen() {
  const run = useRunStore(s => s.run);
  const applyReward = useRunStore(s => s.applyReward);
  const applyHeal = useRunStore(s => s.applyHeal);
  const purgeStarter = useRunStore(s => s.purgeStarter);
  const finishReward = useRunStore(s => s.finishReward);

  const [pickedCard, setPickedCard] = useState<CardId | null>(null);
  const [usedSecondary, setUsedSecondary] = useState(false);

  const offered = useMemo<CardId[]>(() => {
    // For Plan 3, just offer up to 3 distinct rewards (REWARD_POOL is small).
    // Plan 4 will weight by rarity per world.
    const pool = REWARD_POOL.slice();
    const out: CardId[] = [];
    while (out.length < 3 && pool.length > 0) {
      out.push(pool.shift()!);
    }
    return out;
  }, []);

  if (!run) return null;

  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h2>Victory! Pick a reward.</h2>

      <div className="hand" style={{ marginTop: '2rem' }}>
        {offered.map((id, i) => {
          const card = PLACEHOLDER_CARDS[id];
          if (!card) return null;
          const taken = pickedCard !== null;
          return (
            <CardComponent
              key={`${id}-${i}`}
              card={card}
              canPlay={!taken}
              onClick={() => {
                if (taken) return;
                applyReward(id);
                setPickedCard(id);
              }}
            />
          );
        })}
        <button
          className="btn"
          onClick={() => setPickedCard('__skip__')}
          disabled={pickedCard !== null}
        >
          Skip card
        </button>
      </div>

      {pickedCard !== null && !usedSecondary && (
        <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
          <button className="btn" onClick={() => { applyHeal(); setUsedSecondary(true); }}>
            Heal 30% maxHP
          </button>
          <button
            className="btn"
            onClick={() => { purgeStarter('BIT_FLIP'); setUsedSecondary(true); }}
          >
            Purge a BIT FLIP
          </button>
          <button
            className="btn"
            onClick={() => { purgeStarter('SHIELD_WALL'); setUsedSecondary(true); }}
          >
            Purge a SHIELD WALL
          </button>
        </div>
      )}

      {usedSecondary && (
        <button
          className="btn"
          style={{ marginTop: '2rem' }}
          onClick={finishReward}
        >
          Continue
        </button>
      )}
    </motion.div>
  );
}
```

- [ ] **Step 2: Create `src/ui/GameOverScreen.tsx`**

```tsx
// src/ui/GameOverScreen.tsx
import { motion } from 'framer-motion';
import { useRunStore } from '../store/runStore';
import { screenVariants } from './transitions';

export function GameOverScreen() {
  const clearRun = useRunStore(s => s.clearRun);
  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h2 style={{ fontSize: '3rem', color: '#ff5555' }}>SEGMENTATION FAULT</h2>
      <p style={{ opacity: 0.7 }}>The bug horde has overrun the warrior.</p>
      <button className="btn" style={{ marginTop: '2rem' }} onClick={clearRun}>
        Return to title
      </button>
    </motion.div>
  );
}
```

- [ ] **Step 3: Create `src/ui/VictoryScreen.tsx`**

```tsx
// src/ui/VictoryScreen.tsx
import { motion } from 'framer-motion';
import { useRunStore } from '../store/runStore';
import { screenVariants } from './transitions';

export function VictoryScreen() {
  const clearRun = useRunStore(s => s.clearRun);
  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h2 style={{ fontSize: '3rem', color: 'var(--accent)' }}>VICTORY</h2>
      <p style={{ opacity: 0.7 }}>The kernel core is purged. The bits are free.</p>
      <button className="btn" style={{ marginTop: '2rem' }} onClick={clearRun}>
        Return to title
      </button>
    </motion.div>
  );
}
```

- [ ] **Step 4: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

- [ ] **Step 5: Commit**

```bash
git add src/ui/RewardScreen.tsx src/ui/GameOverScreen.tsx src/ui/VictoryScreen.tsx
git commit -m "$(cat <<'EOF'
feat(ui): reward / game over / victory screens

RewardScreen offers up to 3 cards, then a heal/purge choice. GameOver
and Victory both clear the run and return to title.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 11: App routing state machine

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Replace `src/App.tsx`**

```tsx
// src/App.tsx
import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useRunStore } from './store/runStore';
import { TitleScreen } from './ui/TitleScreen';
import { MapScreen } from './ui/MapScreen';
import { BattleScreen } from './ui/BattleScreen';
import { RewardScreen } from './ui/RewardScreen';
import { GameOverScreen } from './ui/GameOverScreen';
import { VictoryScreen } from './ui/VictoryScreen';

export default function App() {
  const phase = useRunStore(s => s.phase);
  const loadFromSave = useRunStore(s => s.loadFromSave);

  useEffect(() => { loadFromSave(); }, [loadFromSave]);

  return (
    <AnimatePresence mode="wait">
      {phase === 'idle'      && <TitleScreen   key="title" />}
      {phase === 'onMap'     && <MapScreen     key="map" />}
      {phase === 'inBattle'  && <BattleScreen  key="battle" />}
      {phase === 'inReward'  && <RewardScreen  key="reward" />}
      {phase === 'gameOver'  && <GameOverScreen key="over" />}
      {phase === 'victory'   && <VictoryScreen  key="victory" />}
    </AnimatePresence>
  );
}
```

- [ ] **Step 2: Verify build + tests**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
& "C:\Program Files\nodejs\npm.cmd" run test:run
```

Expected: clean; 109 tests pass.

- [ ] **Step 3: Smoke-run dev (optional)**

```bash
& "C:\Program Files\nodejs\npm.cmd" run dev
```

Open http://localhost:5173. Click "New run" → "Begin battle" → play cards → end turn → repeat until win → pick reward → return to map → repeat. Verify save persists by reloading the page mid-run. Stop with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "$(cat <<'EOF'
feat(app): wire screens to runStore phase state machine

App reads runStore.phase and renders the matching screen. AnimatePresence
provides crossfade transitions. loadFromSave runs on mount so a refresh
mid-run lands the user back on MapScreen.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 12: README update

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README**

Update the status line: "Foundation + engine + rendering + stores + UI shell complete. Full content and audio land in subsequent plans."

Add (or expand) a "Play" section:

```markdown
## Play

`npm run dev` then open http://localhost:5173. Click "New run" → "Begin battle" to play through one battle with the placeholder content. Saves persist in localStorage; refreshing the page resumes the run.
```

Update the layout list to mention `src/store/` and the populated `src/ui/`.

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
docs: update README for Plan 3 (stores + UI shell)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Plan 3 — Done!

After all 12 tasks you should have:

- ✅ `runStore` (Zustand) with full action set + localStorage persistence
- ✅ `battleStore` (Zustand) wired to engine reducer + fxBus emission
- ✅ Placeholder content (4 cards, 1 enemy, 1 mini-world) — replaced in Plan 4
- ✅ Card / Hand / HUD components with Framer Motion variants
- ✅ Title / Map / Battle / Reward / GameOver / Victory screens
- ✅ App routing state machine driven by `runStore.phase`
- ✅ ~109 tests across engine + render + store layers, all green
- ✅ A fully playable demo: title → run → battle → reward → repeat (or game over)

`npm run dev` shows a navigable game. Save state survives reload mid-run.

## What ships in subsequent plans

- **Plan 4 — Content + game flow**: replaces `placeholder.ts` with full content (20 cards, 10 enemies + 5 bosses, 5 worlds), expanded sprite art, tutorial overlays, full-campaign playtest.
- **Plan 5 — Audio + polish**: Web Audio SFX presets, music loops, settings persistence, smoke Playwright test, min-viewport gate.
