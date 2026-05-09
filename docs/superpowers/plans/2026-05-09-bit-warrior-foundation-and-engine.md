# Bit Warrior — Plan 1: Foundation + Engine + Storage

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Vite + React + TypeScript project skeleton plus a fully-tested headless combat engine that can simulate Bit Warrior battles deterministically. No UI in this plan; the engine is driven from Vitest tests.

**Architecture:** Pure functional combat reducer `(state, action) => state`. Statuses, deck zones, and enemy AI are pure modules. All randomness flows through an injected `Random` interface so tests are deterministic. Save/load is a single localStorage key with corruption recovery.

**Tech Stack:** Vite, React 18, TypeScript (strict), Vitest, Zustand (added but not used in this plan), `@chenglou/pretext` (added for later plans), `framer-motion` (added for later plans).

**Spec reference:** [docs/superpowers/specs/2026-05-09-bit-warrior-design.md](../specs/2026-05-09-bit-warrior-design.md)

---

## File structure created by this plan

```
package.json                       # deps + scripts
tsconfig.json                      # strict TypeScript
tsconfig.node.json                 # Vite's own tsconfig
vite.config.ts                     # Vite + Vitest config
index.html                         # entry HTML (placeholder)
.gitignore                         # already exists from spec commit
src/
├── main.tsx                       # React entry (placeholder, no UI yet)
├── App.tsx                        # Empty shell, "Bit Warrior — Engine Ready"
├── engine/
│   ├── types.ts                   # All shared types from spec
│   ├── random.ts                  # Seeded RNG (mulberry32)
│   ├── statuses.ts                # Damage formula, status tick
│   ├── deck.ts                    # Shuffle, draw, discard, exhaust
│   ├── combat.ts                  # Pure combat reducer
│   ├── enemyAI.ts                 # Weighted intent picker
│   └── save.ts                    # localStorage load/write/migrate
├── styles/
│   └── global.css                 # Monospace font, theme vars
tests/
└── engine/
    ├── random.test.ts
    ├── statuses.test.ts
    ├── deck.test.ts
    ├── combat.test.ts
    ├── enemyAI.test.ts
    ├── save.test.ts
    └── battle.integration.test.ts # Headless full-battle smoke test
```

**File responsibilities:**
- `engine/types.ts` — Single source of truth for shared types. No logic.
- `engine/random.ts` — `Random` interface + seeded mulberry32 implementation.
- `engine/statuses.ts` — Pure helpers: damage formula, status apply/tick.
- `engine/deck.ts` — Pure card-zone helpers (shuffle/draw/discard/exhaust).
- `engine/combat.ts` — Pure reducer + setup helpers. Imports from statuses/deck.
- `engine/enemyAI.ts` — Pure intent picker.
- `engine/save.ts` — localStorage I/O with corruption recovery.

Why this split: each file has one responsibility, holds in context easily, and is independently testable. Combat reducer composes the smaller modules.

---

## Conventions used throughout this plan

- `npm` commands assume working directory = `C:\Users\Prasun\Desktop\claudeCode`.
- Each task ends with a commit. Commit messages use conventional commits (`feat:`, `chore:`, `test:`, etc.).
- Co-author trailer on every commit: `Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>`.
- Tests are written **first**, fail with a meaningful message, then minimal code makes them pass.
- All randomness in tests uses a seeded RNG so results are reproducible.

---

## Task 1: Bootstrap Vite + React + TypeScript project

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/global.css`
- Modify: `.gitignore` (already exists; node_modules already listed)

- [ ] **Step 1: Run Vite scaffold into the existing directory**

```bash
npm create vite@latest . -- --template react-ts
```

When prompted "Current directory is not empty. Please choose how to proceed: › ❯ Ignore files and continue" — pick **Ignore files and continue**. This preserves the existing `docs/`, `.git/`, and `.gitignore`.

- [ ] **Step 2: Install dependencies**

```bash
npm install
```

Expected: completes with no errors; `node_modules/` populated; `package-lock.json` created.

- [ ] **Step 3: Verify dev server boots**

```bash
npm run dev
```

Expected: prints "Local: http://localhost:5173/". Press Ctrl+C to stop.

- [ ] **Step 4: Replace `src/App.tsx` content**

```tsx
// src/App.tsx
export default function App() {
  return (
    <div style={{ fontFamily: 'monospace', padding: '2rem' }}>
      <h1>Bit Warrior — Engine Ready</h1>
      <p>UI is in a future plan. Run <code>npm test</code> to see the engine in action.</p>
    </div>
  );
}
```

- [ ] **Step 5: Replace `src/main.tsx` content**

```tsx
// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

- [ ] **Step 6: Create `src/styles/global.css`**

```css
:root {
  --bg: #0a0a0f;
  --fg: #d4f0ff;
  --accent: #00ff88;
  font-family: 'JetBrains Mono', 'Consolas', 'Cascadia Mono', monospace;
}
* { box-sizing: border-box; }
html, body, #root { margin: 0; padding: 0; min-height: 100vh; background: var(--bg); color: var(--fg); }
```

- [ ] **Step 7: Replace `vite.config.ts`**

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: {
    include: ['@chenglou/pretext'],
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
```

(The `test` block is read by Vitest. We add `vitest` in Task 2 but the config can land now.)

- [ ] **Step 8: Update `tsconfig.json` to enable strict-plus options**

Replace its contents with:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "skipLibCheck": true,
    "types": ["vitest/globals"]
  },
  "include": ["src", "tests"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 9: Verify type check passes**

```bash
npx tsc -b --noEmit
```

Expected: no errors. (If `tests/` doesn't exist yet that's fine — TS won't error on an empty include.)

- [ ] **Step 10: Verify build works**

```bash
npm run build
```

Expected: builds to `dist/`. No errors.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "$(cat <<'EOF'
chore: bootstrap Vite + React + TypeScript project

Strict TypeScript with noUncheckedIndexedAccess and
exactOptionalPropertyTypes. Vite configured with pretext in
optimizeDeps. Vitest config staged (deps installed in next task).

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Install engine dependencies and Vitest

**Files:**
- Modify: `package.json`, `package-lock.json`
- Create: `tests/.gitkeep` (placeholder so the dir exists)

- [ ] **Step 1: Install runtime deps**

```bash
npm install zustand framer-motion @chenglou/pretext
```

Expected: all three packages added. If `@chenglou/pretext` fails, run `npm install pretext` and check the actual published name on npm — the package name in spec was `@chenglou/pretext` per the README; if it differs, update imports throughout.

- [ ] **Step 2: Install dev deps**

```bash
npm install -D vitest @vitest/ui jsdom @types/node
```

- [ ] **Step 3: Add test scripts to `package.json`**

Open `package.json`. In the `"scripts"` block, add:

```json
"test": "vitest",
"test:run": "vitest run",
"test:ui": "vitest --ui",
"typecheck": "tsc -b --noEmit"
```

Keep the existing `dev`, `build`, `preview`, `lint` scripts.

- [ ] **Step 4: Create tests directory placeholder**

```bash
mkdir -p tests/engine
```

(No file content needed; the next task creates a real test file.)

- [ ] **Step 5: Verify Vitest runs (with no tests)**

```bash
npm run test:run
```

Expected: "No test files found, exiting with code 0" or similar. Exit code 0.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json
git commit -m "$(cat <<'EOF'
chore: add engine deps (zustand, framer-motion, pretext) and Vitest

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Define engine types

**Files:**
- Create: `src/engine/types.ts`
- Create: `tests/engine/types.test.ts`

- [ ] **Step 1: Write a type-shape test**

Create `tests/engine/types.test.ts`:

```ts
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
      enemy: { id: 'NULL_PTR', hp: 20, maxHp: 20, statuses: [], nextIntent: null },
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
```

- [ ] **Step 2: Run the test, see it fail**

```bash
npm run test:run -- tests/engine/types.test.ts
```

Expected: fails with module-not-found error for `../../src/engine/types`.

- [ ] **Step 3: Create `src/engine/types.ts`**

```ts
// src/engine/types.ts

export type CardId = string;
export type EnemyId = string;
export type Rarity = 'common' | 'uncommon' | 'rare';
export type CardType = 'attack' | 'skill' | 'power';
export type StatusKind = 'block' | 'vulnerable' | 'weak';

export type Condition =
  | { kind: 'hasBlock' }
  | { kind: 'belowHpFraction'; fraction: number }
  | { kind: 'enemyHasStatus'; status: StatusKind };

export type Effect =
  | { kind: 'damage'; amount: number; target: 'enemy' | 'all' | 'self' }
  | { kind: 'block'; amount: number }
  | { kind: 'applyStatus'; status: StatusKind; stacks: number; target: 'enemy' | 'self' }
  | { kind: 'draw'; count: number }
  | { kind: 'gainEnergy'; amount: number }
  | { kind: 'exhaustHand' }
  | { kind: 'damageScalingWith'; source: 'block' | 'discardSize' | 'energySpent'; multiplier: number; target: 'enemy' | 'all' }
  | { kind: 'conditional'; condition: Condition; then: Effect[]; else?: Effect[] };

export interface Card {
  id: CardId;
  name: string;
  description: string;
  cost: number | 'X';
  type: CardType;
  rarity: Rarity;
  exhaust?: boolean;
  effects: Effect[];
}

export interface StatusInstance {
  kind: StatusKind;
  stacks: number;
}

export type IntentKind = 'attack' | 'block' | 'buff' | 'debuff';

export interface Intent {
  kind: IntentKind;
  damage?: number;
  block?: number;
  applyStatus?: { status: StatusKind; stacks: number };
  label: string;
}

export interface EnemyMove {
  intent: Intent;
  weight: number;
  maxConsecutive?: number;
}

export interface Enemy {
  id: EnemyId;
  name: string;
  spriteId: string;
  maxHp: number;
  moves: EnemyMove[];
  isBoss: boolean;
}

export interface CombatLogEntry {
  turn: number;
  actor: 'player' | 'enemy';
  text: string;
}

export interface CombatState {
  turn: number;
  phase: 'playerTurn' | 'enemyTurn' | 'won' | 'lost';
  player: {
    hp: number;
    maxHp: number;
    energy: number;
    energyMax: number;
    statuses: StatusInstance[];
  };
  enemy: {
    id: EnemyId;
    hp: number;
    maxHp: number;
    statuses: StatusInstance[];
    nextIntent: Intent | null;
  };
  drawPile: CardId[];
  hand: CardId[];
  discardPile: CardId[];
  exhaustPile: CardId[];
  // Last few enemy intents (capped at 8). Used by enemyAI's maxConsecutive logic.
  enemyIntentHistory: Intent[];
  log: CombatLogEntry[];
}

export interface RunState {
  schemaVersion: 1;
  worldIndex: number;
  battleIndex: number;
  player: { hp: number; maxHp: number };
  deck: CardId[];
  unlockedCards: CardId[];
}

export interface SaveMeta {
  bossesDefeated: EnemyId[];
  audioEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  tutorialSeen: boolean;
}

export interface SaveData {
  schemaVersion: 1;
  run: RunState | null;
  meta: SaveMeta;
}
```

- [ ] **Step 4: Run the test, see it pass**

```bash
npm run test:run -- tests/engine/types.test.ts
```

Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add src/engine/types.ts tests/engine/types.test.ts
git commit -m "$(cat <<'EOF'
feat(engine): define core engine types

Card, Effect, Condition, Enemy, Intent, CombatState, RunState,
SaveData. Effects support conditional wrapping and damage scaling
sources for cards like AND GATE, KERNEL PANIC, STACK OVERFLOW.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Seeded RNG (`engine/random.ts`)

**Files:**
- Create: `src/engine/random.ts`
- Create: `tests/engine/random.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/engine/random.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { mulberry32, type Random } from '../../src/engine/random';

describe('mulberry32', () => {
  it('produces deterministic sequence for the same seed', () => {
    const a: Random = mulberry32(42);
    const b: Random = mulberry32(42);
    const seqA = Array.from({ length: 5 }, () => a.next());
    const seqB = Array.from({ length: 5 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('produces different sequences for different seeds', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect(a.next()).not.toBe(b.next());
  });

  it('next() returns values in [0, 1)', () => {
    const r = mulberry32(123);
    for (let i = 0; i < 100; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('intRange(min, max) returns integers in [min, max)', () => {
    const r = mulberry32(99);
    for (let i = 0; i < 100; i++) {
      const v = r.intRange(5, 10);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThan(10);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it('pickWeighted returns one of the indices proportional to weights', () => {
    const r = mulberry32(7);
    const counts = [0, 0, 0];
    for (let i = 0; i < 10000; i++) {
      counts[r.pickWeighted([1, 2, 7])]!++;
    }
    // weight 7 should dominate, weight 1 should be rare
    expect(counts[2]!).toBeGreaterThan(counts[1]!);
    expect(counts[1]!).toBeGreaterThan(counts[0]!);
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
npm run test:run -- tests/engine/random.test.ts
```

Expected: fails (module not found).

- [ ] **Step 3: Implement `src/engine/random.ts`**

```ts
// src/engine/random.ts

export interface Random {
  next(): number;                                  // [0, 1)
  intRange(minInclusive: number, maxExclusive: number): number;
  pickWeighted(weights: number[]): number;         // returns index
  shuffle<T>(arr: T[]): T[];                       // returns a NEW shuffled array
}

export function mulberry32(seed: number): Random {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    intRange(min, max) {
      return Math.floor(next() * (max - min)) + min;
    },
    pickWeighted(weights) {
      const total = weights.reduce((s, w) => s + w, 0);
      let r = next() * total;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i]!;
        if (r < 0) return i;
      }
      return weights.length - 1;
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return a;
    },
  };
}

export function mathRandom(): Random {
  return {
    next: () => Math.random(),
    intRange(min, max) {
      return Math.floor(Math.random() * (max - min)) + min;
    },
    pickWeighted(weights) {
      const total = weights.reduce((s, w) => s + w, 0);
      let r = Math.random() * total;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i]!;
        if (r < 0) return i;
      }
      return weights.length - 1;
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return a;
    },
  };
}
```

- [ ] **Step 4: Run, see it pass**

```bash
npm run test:run -- tests/engine/random.test.ts
```

Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add src/engine/random.ts tests/engine/random.test.ts
git commit -m "$(cat <<'EOF'
feat(engine): add seeded mulberry32 RNG with Random interface

Random has next/intRange/pickWeighted/shuffle. Production code
uses mathRandom(); tests use mulberry32(seed) for determinism.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: Status logic — damage formula

**Files:**
- Create: `src/engine/statuses.ts`
- Create: `tests/engine/statuses.test.ts`

- [ ] **Step 1: Write failing tests for damage formula**

Create `tests/engine/statuses.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { calculateDamage, applyDamage, addStatus, getStatusStacks, tickStatuses } from '../../src/engine/statuses';
import type { StatusInstance } from '../../src/engine/types';

const makeStatuses = (s: StatusInstance[] = []) => s;

describe('calculateDamage', () => {
  it('returns base damage with no statuses', () => {
    expect(calculateDamage(10, [], [])).toBe(10);
  });

  it('reduces damage by 25% when attacker has WEAK', () => {
    const weak = makeStatuses([{ kind: 'weak', stacks: 1 }]);
    expect(calculateDamage(10, weak, [])).toBe(7); // floor(10 * 0.75) = 7
  });

  it('amplifies damage by 50% when target has VULNERABLE', () => {
    const vuln = makeStatuses([{ kind: 'vulnerable', stacks: 1 }]);
    expect(calculateDamage(10, [], vuln)).toBe(15);
  });

  it('applies WEAK then VULN multiplicatively', () => {
    const weak = makeStatuses([{ kind: 'weak', stacks: 1 }]);
    const vuln = makeStatuses([{ kind: 'vulnerable', stacks: 1 }]);
    // 10 * 0.75 = 7.5, * 1.5 = 11.25, floor = 11
    expect(calculateDamage(10, weak, vuln)).toBe(11);
  });

  it('block is irrelevant to calculateDamage (handled by applyDamage)', () => {
    expect(calculateDamage(10, [], [])).toBe(10);
  });
});

describe('applyDamage', () => {
  it('subtracts from block first then HP', () => {
    const target = { hp: 50, maxHp: 50, statuses: makeStatuses([{ kind: 'block', stacks: 8 }]) };
    const result = applyDamage(target, 10);
    expect(result.hp).toBe(48);
    expect(getStatusStacks(result.statuses, 'block')).toBe(0);
  });

  it('removes block fully if damage exceeds it', () => {
    const target = { hp: 50, maxHp: 50, statuses: makeStatuses([{ kind: 'block', stacks: 3 }]) };
    const result = applyDamage(target, 10);
    expect(result.hp).toBe(43);
    expect(getStatusStacks(result.statuses, 'block')).toBe(0);
  });

  it('reduces only block if damage less than block', () => {
    const target = { hp: 50, maxHp: 50, statuses: makeStatuses([{ kind: 'block', stacks: 10 }]) };
    const result = applyDamage(target, 4);
    expect(result.hp).toBe(50);
    expect(getStatusStacks(result.statuses, 'block')).toBe(6);
  });

  it('does not drive hp below 0', () => {
    const target = { hp: 5, maxHp: 50, statuses: [] };
    const result = applyDamage(target, 999);
    expect(result.hp).toBe(0);
  });
});

describe('addStatus / getStatusStacks', () => {
  it('addStatus appends a new status', () => {
    const out = addStatus([], { kind: 'weak', stacks: 2 });
    expect(out).toEqual([{ kind: 'weak', stacks: 2 }]);
  });

  it('addStatus stacks onto existing of same kind', () => {
    const start: StatusInstance[] = [{ kind: 'weak', stacks: 2 }];
    const out = addStatus(start, { kind: 'weak', stacks: 3 });
    expect(getStatusStacks(out, 'weak')).toBe(5);
  });

  it('getStatusStacks returns 0 when status absent', () => {
    expect(getStatusStacks([], 'vulnerable')).toBe(0);
  });
});

describe('tickStatuses', () => {
  it('decrements VULNERABLE and WEAK by 1', () => {
    const start: StatusInstance[] = [
      { kind: 'vulnerable', stacks: 2 },
      { kind: 'weak', stacks: 1 },
    ];
    const out = tickStatuses(start);
    expect(getStatusStacks(out, 'vulnerable')).toBe(1);
    expect(getStatusStacks(out, 'weak')).toBe(0); // dropped
    expect(out.find(s => s.kind === 'weak')).toBeUndefined();
  });

  it('does NOT tick BLOCK (BLOCK is reset elsewhere by combat reducer)', () => {
    const start: StatusInstance[] = [{ kind: 'block', stacks: 5 }];
    const out = tickStatuses(start);
    expect(getStatusStacks(out, 'block')).toBe(5);
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
npm run test:run -- tests/engine/statuses.test.ts
```

Expected: fails (module not found).

- [ ] **Step 3: Implement `src/engine/statuses.ts`**

```ts
// src/engine/statuses.ts
import type { StatusInstance, StatusKind } from './types';

export function getStatusStacks(statuses: readonly StatusInstance[], kind: StatusKind): number {
  return statuses.find(s => s.kind === kind)?.stacks ?? 0;
}

export function addStatus(statuses: readonly StatusInstance[], add: StatusInstance): StatusInstance[] {
  const out = statuses.map(s => ({ ...s }));
  const existing = out.find(s => s.kind === add.kind);
  if (existing) {
    existing.stacks += add.stacks;
  } else {
    out.push({ ...add });
  }
  return out;
}

export function calculateDamage(
  base: number,
  attackerStatuses: readonly StatusInstance[],
  targetStatuses: readonly StatusInstance[],
): number {
  let damage = base;
  if (getStatusStacks(attackerStatuses, 'weak') > 0) damage *= 0.75;
  if (getStatusStacks(targetStatuses, 'vulnerable') > 0) damage *= 1.5;
  return Math.floor(damage);
}

export interface DamageTarget {
  hp: number;
  maxHp: number;
  statuses: StatusInstance[];
}

export function applyDamage<T extends DamageTarget>(target: T, damage: number): T {
  const block = getStatusStacks(target.statuses, 'block');
  const toBlock = Math.min(block, damage);
  const toHp = damage - toBlock;
  const newBlock = block - toBlock;

  const statuses = target.statuses
    .map(s => (s.kind === 'block' ? { ...s, stacks: newBlock } : s))
    .filter(s => !(s.kind === 'block' && s.stacks <= 0));

  return {
    ...target,
    hp: Math.max(0, target.hp - toHp),
    statuses,
  };
}

export function tickStatuses(statuses: readonly StatusInstance[]): StatusInstance[] {
  return statuses
    .map(s => (s.kind === 'block' ? { ...s } : { ...s, stacks: s.stacks - 1 }))
    .filter(s => s.stacks > 0);
}

export function clearBlock(statuses: readonly StatusInstance[]): StatusInstance[] {
  return statuses.filter(s => s.kind !== 'block');
}
```

- [ ] **Step 4: Run, see it pass**

```bash
npm run test:run -- tests/engine/statuses.test.ts
```

Expected: 12 passed.

- [ ] **Step 5: Commit**

```bash
git add src/engine/statuses.ts tests/engine/statuses.test.ts
git commit -m "$(cat <<'EOF'
feat(engine): damage formula + status helpers

calculateDamage applies WEAK (×0.75) then VULN (×1.5), floors.
applyDamage consumes block first, never drives HP below 0.
tickStatuses decrements VULN/WEAK; BLOCK is left for combat
reducer to reset between turns.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: Deck zones — shuffle/draw/discard/exhaust

**Files:**
- Create: `src/engine/deck.ts`
- Create: `tests/engine/deck.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/engine/deck.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { drawCards, discardHand, moveToExhaust } from '../../src/engine/deck';
import { mulberry32 } from '../../src/engine/random';

describe('drawCards', () => {
  it('moves N cards from drawPile to hand', () => {
    const rng = mulberry32(1);
    const out = drawCards(
      { drawPile: ['a', 'b', 'c', 'd'], hand: [], discardPile: [], exhaustPile: [] },
      2,
      rng,
    );
    expect(out.hand).toHaveLength(2);
    expect(out.drawPile).toHaveLength(2);
  });

  it('reshuffles discard into draw when drawPile is empty', () => {
    const rng = mulberry32(1);
    const out = drawCards(
      { drawPile: [], hand: [], discardPile: ['x', 'y', 'z'], exhaustPile: [] },
      2,
      rng,
    );
    expect(out.hand).toHaveLength(2);
    expect(out.drawPile).toHaveLength(1);
    expect(out.discardPile).toHaveLength(0);
  });

  it('draws what it can if total cards < requested', () => {
    const rng = mulberry32(1);
    const out = drawCards(
      { drawPile: ['a'], hand: [], discardPile: [], exhaustPile: [] },
      5,
      rng,
    );
    expect(out.hand).toHaveLength(1);
  });

  it('does not move exhausted cards back into draw on reshuffle', () => {
    const rng = mulberry32(1);
    const out = drawCards(
      { drawPile: [], hand: [], discardPile: [], exhaustPile: ['exhausted'] },
      1,
      rng,
    );
    expect(out.hand).toHaveLength(0);
    expect(out.exhaustPile).toEqual(['exhausted']);
  });

  it('is deterministic with seeded RNG', () => {
    const piles = { drawPile: ['a', 'b', 'c', 'd', 'e'], hand: [], discardPile: [], exhaustPile: [] };
    const a = drawCards(piles, 5, mulberry32(42));
    const b = drawCards(piles, 5, mulberry32(42));
    expect(a.hand).toEqual(b.hand);
  });
});

describe('discardHand', () => {
  it('moves all hand cards to discardPile and clears hand', () => {
    const out = discardHand({ drawPile: [], hand: ['a', 'b'], discardPile: ['x'], exhaustPile: [] });
    expect(out.hand).toEqual([]);
    expect(out.discardPile).toEqual(['x', 'a', 'b']);
  });
});

describe('moveToExhaust', () => {
  it('moves a single card from hand to exhaustPile', () => {
    const out = moveToExhaust(
      { drawPile: [], hand: ['a', 'b', 'c'], discardPile: [], exhaustPile: [] },
      0, // index in hand
    );
    expect(out.hand).toEqual(['b', 'c']);
    expect(out.exhaustPile).toEqual(['a']);
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
npm run test:run -- tests/engine/deck.test.ts
```

Expected: fails (module not found).

- [ ] **Step 3: Implement `src/engine/deck.ts`**

```ts
// src/engine/deck.ts
import type { CardId } from './types';
import type { Random } from './random';

export interface Piles {
  drawPile: CardId[];
  hand: CardId[];
  discardPile: CardId[];
  exhaustPile: CardId[];
}

export function drawCards(piles: Piles, count: number, rng: Random): Piles {
  let drawPile = piles.drawPile.slice();
  let discardPile = piles.discardPile.slice();
  const hand = piles.hand.slice();

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break;
      drawPile = rng.shuffle(discardPile);
      discardPile = [];
    }
    const card = drawPile.shift();
    if (card !== undefined) hand.push(card);
  }

  return { drawPile, hand, discardPile, exhaustPile: piles.exhaustPile.slice() };
}

export function discardHand(piles: Piles): Piles {
  return {
    drawPile: piles.drawPile.slice(),
    hand: [],
    discardPile: [...piles.discardPile, ...piles.hand],
    exhaustPile: piles.exhaustPile.slice(),
  };
}

export function discardCard(piles: Piles, handIndex: number): Piles {
  const card = piles.hand[handIndex];
  if (card === undefined) return piles;
  const hand = piles.hand.slice();
  hand.splice(handIndex, 1);
  return {
    drawPile: piles.drawPile.slice(),
    hand,
    discardPile: [...piles.discardPile, card],
    exhaustPile: piles.exhaustPile.slice(),
  };
}

export function moveToExhaust(piles: Piles, handIndex: number): Piles {
  const card = piles.hand[handIndex];
  if (card === undefined) return piles;
  const hand = piles.hand.slice();
  hand.splice(handIndex, 1);
  return {
    drawPile: piles.drawPile.slice(),
    hand,
    discardPile: piles.discardPile.slice(),
    exhaustPile: [...piles.exhaustPile, card],
  };
}
```

- [ ] **Step 4: Run, see it pass**

```bash
npm run test:run -- tests/engine/deck.test.ts
```

Expected: 7 passed.

- [ ] **Step 5: Commit**

```bash
git add src/engine/deck.ts tests/engine/deck.test.ts
git commit -m "$(cat <<'EOF'
feat(engine): deck zones (drawCards, discardHand, moveToExhaust)

Reshuffles discard into draw on empty; exhausted cards stay
out of rotation. All operations return new Piles (immutable).

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: Combat — initBattle

**Files:**
- Create: `src/engine/combat.ts`
- Create: `tests/engine/combat.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/engine/combat.test.ts`:

```ts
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
```

- [ ] **Step 2: Run, see it fail**

```bash
npm run test:run -- tests/engine/combat.test.ts
```

Expected: fails (module not found).

- [ ] **Step 3: Create `src/engine/combat.ts` with initBattle**

```ts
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
```

- [ ] **Step 4: Run, see it pass**

```bash
npm run test:run -- tests/engine/combat.test.ts
```

Expected: 2 passed.

- [ ] **Step 5: Commit**

```bash
git add src/engine/combat.ts tests/engine/combat.test.ts
git commit -m "$(cat <<'EOF'
feat(engine): initBattle + rollIntent

initBattle copies HP from runState, shuffles deck, draws 5,
and rolls the enemy's first intent. rollIntent respects
maxConsecutive constraints.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: Combat — playCard (damage, block, applyStatus)

**Files:**
- Modify: `src/engine/combat.ts`
- Modify: `tests/engine/combat.test.ts`

- [ ] **Step 1: Append failing tests to `tests/engine/combat.test.ts`**

```ts
import { playCard } from '../../src/engine/combat';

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
```

- [ ] **Step 2: Run, see it fail**

```bash
npm run test:run -- tests/engine/combat.test.ts
```

Expected: fails (`playCard` not exported).

- [ ] **Step 3: Add `playCard` and effect resolver to `src/engine/combat.ts`**

Add the following exports:

```ts
import type { Effect, Condition, StatusInstance } from './types';
import { calculateDamage, applyDamage, addStatus, getStatusStacks } from './statuses';
import { drawCards as drawFromPiles, discardCard, moveToExhaust } from './deck';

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
```

- [ ] **Step 4: Run, see all combat tests pass**

```bash
npm run test:run -- tests/engine/combat.test.ts
```

Expected: 7 passed (2 from initBattle + 5 from playCard).

- [ ] **Step 5: Commit**

```bash
git add src/engine/combat.ts tests/engine/combat.test.ts
git commit -m "$(cat <<'EOF'
feat(engine): playCard with damage/block/applyStatus/draw/energy effects

Effect resolver dispatches per Effect.kind. Self-damage bypasses
WEAK/VULN. Damage that drops enemy HP to 0 sets phase = 'won'
and short-circuits remaining effects.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: Combat — playCard scaling damage and conditionals

**Files:**
- Modify: `tests/engine/combat.test.ts`

- [ ] **Step 1: Append more tests covering scaling and conditional effects**

```ts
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
```

- [ ] **Step 2: Run, see them pass (logic already implemented in Task 8)**

```bash
npm run test:run -- tests/engine/combat.test.ts
```

Expected: all combat tests pass (now 11 total).

- [ ] **Step 3: Commit**

```bash
git add tests/engine/combat.test.ts
git commit -m "$(cat <<'EOF'
test(engine): cover scaling damage and conditional effects in playCard

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 10: Combat — endPlayerTurn, enemy turn, endEnemyTurn

**Files:**
- Modify: `src/engine/combat.ts`
- Modify: `tests/engine/combat.test.ts`

- [ ] **Step 1: Append failing tests**

```ts
import { endPlayerTurn, resolveEnemyIntent, endEnemyTurn } from '../../src/engine/combat';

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

describe('endEnemyTurn', () => {
  it('ticks enemy statuses, resets player block, refreshes energy, redraws, picks next intent, increments turn', () => {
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
```

- [ ] **Step 2: Run, see new tests fail (functions not yet exported)**

```bash
npm run test:run -- tests/engine/combat.test.ts
```

Expected: build error or "is not a function" failures.

- [ ] **Step 3: Append the new functions to `src/engine/combat.ts`**

```ts
import { tickStatuses, clearBlock } from './statuses';
import { discardHand } from './deck';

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
```

Note: `endEnemyTurn` needs the full `Enemy` definition (for re-rolling intent). Pass it as an argument.

- [ ] **Step 4: Run, see all combat tests pass**

```bash
npm run test:run -- tests/engine/combat.test.ts
```

Expected: 18 passed.

- [ ] **Step 5: Commit**

```bash
git add src/engine/combat.ts tests/engine/combat.test.ts
git commit -m "$(cat <<'EOF'
feat(engine): endPlayerTurn, resolveEnemyIntent, endEnemyTurn

Player turn end ticks VULN/WEAK and discards hand. Enemy intent
resolves attacks (with WEAK/VULN math), blocks, buffs, debuffs.
Enemy-turn end ticks enemy statuses, clears player block, refills
energy, redraws hand, rolls next intent, increments turn.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 11: Save/load with corruption recovery

**Files:**
- Create: `src/engine/save.ts`
- Create: `tests/engine/save.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/engine/save.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { loadSave, writeSave, SAVE_KEY } from '../../src/engine/save';
import type { SaveData } from '../../src/engine/types';

const validSave: SaveData = {
  schemaVersion: 1,
  run: {
    schemaVersion: 1, worldIndex: 0, battleIndex: 0,
    player: { hp: 70, maxHp: 70 },
    deck: ['BIT_FLIP'], unlockedCards: [],
  },
  meta: {
    bossesDefeated: [], audioEnabled: true, musicVolume: 0.3, sfxVolume: 0.5, tutorialSeen: false,
  },
};

beforeEach(() => {
  localStorage.clear();
});

describe('save', () => {
  it('writeSave then loadSave round-trips data', () => {
    writeSave(validSave);
    const loaded = loadSave();
    expect(loaded).toEqual(validSave);
  });

  it('loadSave returns null when no save exists', () => {
    expect(loadSave()).toBeNull();
  });

  it('loadSave archives malformed JSON and returns null', () => {
    localStorage.setItem(SAVE_KEY, '{not valid json');
    const loaded = loadSave();
    expect(loaded).toBeNull();
    // Archive key should exist
    const archiveKeys = Object.keys(localStorage).filter(k => k.startsWith(`${SAVE_KEY}:corrupt:`));
    expect(archiveKeys).toHaveLength(1);
  });

  it('loadSave archives wrong schemaVersion and returns null', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ schemaVersion: 999, run: null, meta: {} }));
    const loaded = loadSave();
    expect(loaded).toBeNull();
    const archiveKeys = Object.keys(localStorage).filter(k => k.startsWith(`${SAVE_KEY}:corrupt:`));
    expect(archiveKeys).toHaveLength(1);
  });

  it('writeSave does not throw on quota errors (mocked)', () => {
    const original = localStorage.setItem;
    localStorage.setItem = () => { throw new DOMException('quota'); };
    try {
      expect(() => writeSave(validSave)).not.toThrow();
    } finally {
      localStorage.setItem = original;
    }
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
npm run test:run -- tests/engine/save.test.ts
```

Expected: fails (module not found).

- [ ] **Step 3: Implement `src/engine/save.ts`**

```ts
// src/engine/save.ts
import type { SaveData } from './types';

export const SAVE_KEY = 'bit-warrior:save';
const CURRENT_SCHEMA_VERSION = 1;

function isValidSaveShape(raw: unknown): raw is SaveData {
  if (typeof raw !== 'object' || raw === null) return false;
  const r = raw as Record<string, unknown>;
  if (r.schemaVersion !== CURRENT_SCHEMA_VERSION) return false;
  if (typeof r.meta !== 'object' || r.meta === null) return false;
  return true;
}

function archive(raw: string): void {
  try {
    const key = `${SAVE_KEY}:corrupt:${Date.now()}`;
    localStorage.setItem(key, raw);
  } catch {
    // localStorage failures here aren't user-visible; swallow.
  }
}

export function loadSave(): SaveData | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    archive(raw);
    try { localStorage.removeItem(SAVE_KEY); } catch { /* swallow */ }
    return null;
  }

  if (!isValidSaveShape(parsed)) {
    archive(raw);
    try { localStorage.removeItem(SAVE_KEY); } catch { /* swallow */ }
    return null;
  }

  return parsed;
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Quota or unavailable storage — silently drop. The game keeps
    // running in-memory; the user just loses persistence this session.
  }
}
```

- [ ] **Step 4: Run, see it pass**

```bash
npm run test:run -- tests/engine/save.test.ts
```

Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add src/engine/save.ts tests/engine/save.test.ts
git commit -m "$(cat <<'EOF'
feat(engine): save/load with corruption recovery

loadSave archives bad JSON or wrong schemaVersion under
'bit-warrior:save:corrupt:<timestamp>' so the user can recover.
writeSave swallows quota errors so the game keeps running.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 12: Extract enemy AI to its own module

**Goal:** Move the existing `rollIntent` logic from `combat.ts` into a dedicated `enemyAI.ts` module under the name `pickIntent`, and write focused tests for it. Behavior is unchanged — earlier tasks already wired `enemyIntentHistory` through `CombatState`.

**Files:**
- Create: `src/engine/enemyAI.ts`
- Modify: `src/engine/combat.ts` (remove local `rollIntent`, import `pickIntent`)
- Create: `tests/engine/enemyAI.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/engine/enemyAI.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { pickIntent } from '../../src/engine/enemyAI';
import { mulberry32 } from '../../src/engine/random';
import type { Enemy, Intent } from '../../src/engine/types';

const enemy: Enemy = {
  id: 'TEST', name: 'T', spriteId: 'x', maxHp: 10, isBoss: false,
  moves: [
    { intent: { kind: 'attack', damage: 6, label: 'Bite' }, weight: 1, maxConsecutive: 2 },
    { intent: { kind: 'block', block: 5, label: 'Harden' }, weight: 1 },
  ],
};

describe('pickIntent', () => {
  it('respects maxConsecutive (cannot pick attack 3rd time)', () => {
    const recent: Intent[] = [
      { kind: 'attack', damage: 6, label: 'Bite' },
      { kind: 'attack', damage: 6, label: 'Bite' },
    ];
    for (let seed = 0; seed < 50; seed++) {
      const picked = pickIntent(enemy, mulberry32(seed), recent);
      expect(picked.label).not.toBe('Bite');
    }
  });

  it('is deterministic with seeded RNG', () => {
    const a = pickIntent(enemy, mulberry32(7), []);
    const b = pickIntent(enemy, mulberry32(7), []);
    expect(a).toEqual(b);
  });

  it('falls back to all moves if every move is at cap', () => {
    const oneMove: Enemy = {
      ...enemy,
      moves: [{ intent: { kind: 'attack', damage: 1, label: 'Only' }, weight: 1, maxConsecutive: 1 }],
    };
    const recent: Intent[] = [{ kind: 'attack', damage: 1, label: 'Only' }];
    const picked = pickIntent(oneMove, mulberry32(0), recent);
    expect(picked.label).toBe('Only');
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
npm run test:run -- tests/engine/enemyAI.test.ts
```

Expected: fails (module not found).

- [ ] **Step 3: Create `src/engine/enemyAI.ts`**

```ts
// src/engine/enemyAI.ts
import type { Enemy, Intent } from './types';
import type { Random } from './random';

export function pickIntent(enemy: Enemy, rng: Random, recent: Intent[]): Intent {
  const isAtCap = (moveIdx: number): boolean => {
    const move = enemy.moves[moveIdx];
    if (!move?.maxConsecutive) return false;
    const tail = recent.slice(-move.maxConsecutive);
    if (tail.length < move.maxConsecutive) return false;
    return tail.every(t => t.label === move.intent.label);
  };

  const eligible = enemy.moves.map((_, i) => i).filter(i => !isAtCap(i));
  const pool = eligible.length > 0 ? eligible : enemy.moves.map((_, i) => i);
  const weights = pool.map(i => enemy.moves[i]!.weight);
  const pickedIdx = pool[rng.pickWeighted(weights)]!;
  return enemy.moves[pickedIdx]!.intent;
}
```

- [ ] **Step 4: Update `src/engine/combat.ts`**

Open `src/engine/combat.ts`. Make these three edits:

a) Add the import near the top of the file (after the existing imports):

```ts
import { pickIntent } from './enemyAI';
```

b) Delete the entire local `rollIntent` function (the one introduced in Task 7 step 3).

c) Replace its two call sites:
- Inside `initBattle`, change `nextIntent: rollIntent(enemy, rng)` to `nextIntent: pickIntent(enemy, rng, [])`.
- Inside `endEnemyTurn`, change `nextIntent: rollIntent(enemy, rng, state.enemyIntentHistory)` to `nextIntent: pickIntent(enemy, rng, state.enemyIntentHistory)`.

- [ ] **Step 5: Run all engine tests**

```bash
npm run test:run
```

Expected: every test still passes (the move is a refactor — no behavior change). The new enemyAI tests pass; the combat tests are unaffected because `pickIntent` has identical semantics to the deleted `rollIntent`.

- [ ] **Step 6: Run typecheck**

```bash
npm run typecheck
```

Expected: clean.

- [ ] **Step 7: Commit**

```bash
git add src/engine/enemyAI.ts src/engine/combat.ts tests/engine/enemyAI.test.ts
git commit -m "$(cat <<'EOF'
refactor(engine): extract intent picker to enemyAI.ts

Behavior unchanged. CombatState.enemyIntentHistory was already
wired in earlier tasks; this refactor just moves the picker
function out of combat.ts so the AI module can grow independently.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 13: Headless integration test — full battle

**Files:**
- Create: `tests/engine/battle.integration.test.ts`

- [ ] **Step 1: Write the integration test**

Create `tests/engine/battle.integration.test.ts`:

```ts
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
      moves: [{ intent: { kind: 'attack', damage: 10, label: 'Smash' }, weight: 1 }],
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
```

- [ ] **Step 2: Run all tests**

```bash
npm run test:run
```

Expected: all tests pass, including the new integration tests.

- [ ] **Step 3: Run typecheck to make sure the engine compiles cleanly**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 4: Run build to ensure production bundle compiles**

```bash
npm run build
```

Expected: builds successfully.

- [ ] **Step 5: Commit**

```bash
git add tests/engine/battle.integration.test.ts
git commit -m "$(cat <<'EOF'
test(engine): headless full-battle integration tests

Two scenarios: spamming BIT_FLIP wins; spamming SHIELD_WALL
against a heavy hitter loses. Both verified deterministically
with seeded RNG.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 14: README and dev notes

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create `README.md`**

```markdown
# Bit Warrior

A turn-based deckbuilder where the player is a warrior made of `0` and `1` bits, fighting AI bug enemies through a campaign of 5 themed worlds. Built with React + TypeScript on Vite, with [@chenglou/pretext](https://github.com/chenglou/pretext) for fast no-reflow text layout.

**Status:** Foundation + engine complete. UI and content land in subsequent plans.

## Development

```bash
npm install
npm run dev          # Vite dev server (no UI yet)
npm run test         # Vitest watch mode
npm run test:run     # Vitest CI mode
npm run typecheck    # tsc --noEmit
npm run build        # Production bundle
```

## Layout

- `src/engine/` — pure combat engine (no React, no DOM)
- `src/store/` — Zustand stores (forthcoming)
- `src/ui/` — React UI (forthcoming)
- `src/render/` — sprite + canvas rendering (forthcoming)
- `tests/engine/` — Vitest unit tests
- `docs/superpowers/specs/` — design specs
- `docs/superpowers/plans/` — implementation plans

See [docs/superpowers/specs/2026-05-09-bit-warrior-design.md](docs/superpowers/specs/2026-05-09-bit-warrior-design.md) for the full design.
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "$(cat <<'EOF'
docs: add README

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Plan 1 — Done!

At this point you should have:

- ✅ Vite + React + TypeScript project that boots and builds
- ✅ Strict TS with `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`
- ✅ Vitest configured and passing
- ✅ Engine types, seeded RNG, statuses, deck zones, combat reducer, enemy AI, save/load
- ✅ Headless integration test that simulates full battles to win and loss
- ✅ Engine fully tested (~50 tests across 7 files)

Run `npm run test:run` and you should see green across the board. Run `npm run dev` and you should see the placeholder app at `http://localhost:5173`.

## What ships in subsequent plans

- **Plan 2 — Rendering pipeline**: `PreSprite` (with pretext layout), `FXCanvas` (particle system), shared coords map, fxBus, font-loading gate.
- **Plan 3 — Stores + UI shell**: Zustand `runStore` + `battleStore` wired to engine; `App`, `TitleScreen`, `MapScreen`, `BattleScreen`, `RewardScreen`, `GameOverScreen`; Card and Hand components with Framer Motion.
- **Plan 4 — Content + game flow**: all 20 cards, 10 enemy types + 5 bosses, 5 worlds, sprite art, tutorial overlays, full-campaign playtest.
- **Plan 5 — Audio + polish**: Web Audio SFX presets, music loops, settings persistence, smoke Playwright test, min-viewport gate.
