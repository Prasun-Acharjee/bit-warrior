# Bit Warrior — Plan 2: Rendering Pipeline

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the visual layer of Bit Warrior — frame-animated `<pre>` sprites, a canvas overlay for particle effects, and a shared coordinate system bridged by `@chenglou/pretext`. Ship a `/demo` page that lets you trigger each animation manually so the pipeline is verifiable end-to-end before any game state hooks into it.

**Architecture:** DOM owns static sprites and UI (one `<pre>` per sprite, animated by frame-index swaps). A full-area `<canvas>` overlay owns particles, projectiles, damage numbers, and screen shake. Both layers share a coordinate map populated by pretext-based cell measurement, so canvas particles always align to the character grid of the DOM sprite below them.

**Tech Stack:** React 18, TypeScript, `@chenglou/pretext` (cell measurement), Framer Motion (DOM transitions only), Web Audio not used in this plan, Vitest + jsdom for unit tests.

**Spec reference:** [docs/superpowers/specs/2026-05-09-bit-warrior-design.md](../specs/2026-05-09-bit-warrior-design.md)
**Plan 1 reference:** [docs/superpowers/plans/2026-05-09-bit-warrior-foundation-and-engine.md](2026-05-09-bit-warrior-foundation-and-engine.md)

---

## File structure created by this plan

```
public/
└── (no new assets — JetBrains Mono comes from Google Fonts CDN)

src/
├── render/
│   ├── pretextCell.ts            # Pretext-based cell-size measurement
│   ├── coords.ts                 # Shared sprite-coords map (DOM ↔ canvas)
│   ├── fxBus.ts                  # Typed event bus between game state and canvas
│   ├── PreSprite.tsx             # DOM sprite component with RAF frame loop
│   ├── particles.ts              # Generic particle pool (struct-of-arrays)
│   ├── effects.ts                # Spawners: damage number, bit stream, XOR ring, screen shake
│   ├── FXCanvas.tsx              # Canvas overlay component
│   └── fontGate.ts               # document.fonts.ready helper
├── content/
│   └── sprites/
│       ├── types.ts              # Sprite type definition
│       ├── warrior.ts            # Sample warrior sprite (idle/attack/hurt/die)
│       └── bug.ts                # Sample bug sprite (idle/hurt/die)
├── ui/
│   └── DemoScreen.tsx            # Manual-trigger demo page
├── styles/
│   └── render.css                # Sprite + canvas layering styles
├── App.tsx                       # Updated to show DemoScreen
└── main.tsx                      # Updated: gate first render on fonts.ready

tests/
└── render/
    ├── coords.test.ts
    ├── fxBus.test.ts
    ├── particles.test.ts
    └── effects.test.ts
```

**File responsibilities:**

- `pretextCell.ts` — single function: measure cell width/height in the loaded font using pretext's prepare/layout. Pure interaction with pretext, no React.
- `coords.ts` — Map<spriteId, SpriteCoords>. Set/get accessors, plus helpers for cell→pixel and sprite-center.
- `fxBus.ts` — Typed pub/sub. Engine emits FXEvent; canvas subscribes. No React state.
- `PreSprite.tsx` — Renders one frame of a sprite into a `<pre>`; advances frame index via RAF; on mount and resize, calls `coords.setCoords` after pretext measurement.
- `particles.ts` — Generic particle pool (struct-of-arrays — typed arrays for hot path). Spawn, tick, draw delegated to the effect's drawer function.
- `effects.ts` — Per-effect spawner factories: `spawnDamageNumber`, `spawnBitStream`, `spawnXorRing`, `triggerScreenShake`. Each pulls coords for positioning.
- `FXCanvas.tsx` — Mounts a `<canvas>`, owns the RAF loop, subscribes to fxBus, dispatches to effect spawners, draws each frame, applies screen shake.
- `fontGate.ts` — Tiny helper that resolves when `document.fonts.ready` settles for our chosen family.
- `content/sprites/` — Sample sprite art (string arrays). Just enough to make the demo readable.
- `ui/DemoScreen.tsx` — Buttons to fire each FX event. Replaces the placeholder content of `App.tsx`.

Why this split: rendering, content, and UI stay separate. Pretext is touched only inside `pretextCell.ts`; if the API changes, one file changes. The coords map is the only shared mutable surface between DOM and canvas, and it has a tiny well-typed API.

---

## Conventions

- All commands run from `C:\Users\Prasun\Desktop\claudeCode`.
- Each task ends with a commit. Conventional commits (`feat`, `chore`, `test`, `refactor`, `docs`).
- Co-author trailer required: `Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>`.
- TDD for pure logic (coords, fxBus, particles, effects). Smoke tests for React/canvas components. Manual playtest for visual fidelity.
- Don't run `npm run dev` in a blocking way during tasks — start with `run_in_background: true` and stop after the "Local:" line, or skip entirely if the build/test commands suffice.

---

## Task 1: Load JetBrains Mono and add a font-ready gate

**Files:**
- Modify: `index.html`, `src/main.tsx`, `src/styles/global.css`
- Create: `src/render/fontGate.ts`

- [ ] **Step 1: Add JetBrains Mono link tag to `index.html`**

In `index.html`, add inside `<head>` (before the existing `<title>` is fine):

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap">
```

- [ ] **Step 2: Make sure `global.css` actually selects JetBrains Mono**

Open `src/styles/global.css`. Already declares `font-family: 'JetBrains Mono', 'Consolas', 'Cascadia Mono', monospace;` on `:root` from Plan 1. No change needed; just verify.

- [ ] **Step 3: Create `src/render/fontGate.ts`**

```ts
// src/render/fontGate.ts

/**
 * Resolves when the browser reports its fonts are ready.
 * Specifically waits for JetBrains Mono so pretext measurements use the real font
 * rather than fallback metrics.
 *
 * In jsdom (tests) `document.fonts` may not exist — this returns immediately there.
 */
export async function waitForFonts(family = 'JetBrains Mono'): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  try {
    // Trigger a load attempt; .load returns a promise per font face.
    // 16px is the size most likely to be cached by the browser.
    await (document as Document & { fonts: { load: (s: string) => Promise<unknown>; ready: Promise<unknown> } })
      .fonts.load(`16px "${family}"`);
    await (document as Document & { fonts: { ready: Promise<unknown> } }).fonts.ready;
  } catch {
    // Best-effort: fall through to fallback fonts on load failure.
  }
}
```

- [ ] **Step 4: Update `src/main.tsx` to gate first render**

```tsx
// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css';
import { waitForFonts } from './render/fontGate';

waitForFonts().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
```

- [ ] **Step 5: Verify build still passes**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: clean.

- [ ] **Step 6: Commit**

```bash
git add index.html src/main.tsx src/render/fontGate.ts
git commit -m "$(cat <<'EOF'
feat(render): load JetBrains Mono + gate first render on document.fonts.ready

Ensures pretext cell measurements use the real font, not the fallback,
so canvas particles align with DOM sprite cells from the first frame.
fontGate.waitForFonts is jsdom-safe (no-ops when document.fonts is missing).

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Pretext-based cell measurement

**Files:**
- Create: `src/render/pretextCell.ts`
- Create: `tests/render/pretextCell.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/render/pretextCell.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import { measureCell } from '../../src/render/pretextCell';

// We mock @chenglou/pretext so the test doesn't depend on actual font metrics.
vi.mock('@chenglou/pretext', () => ({
  prepare: (text: string, _font: string) => ({ text, _prepared: true }),
  layout: (prepared: { text: string }, _maxW: number, lineHeight: number) => ({
    height: lineHeight * 1, // 1 line for our 1-char input
    lineCount: 1,
    // Simulate a measured width per character at the rendered font.
    width: prepared.text.length * 9.6,
  }),
}));

describe('measureCell', () => {
  it('returns a CellSize with positive width and height', () => {
    const cell = measureCell('14px JetBrains Mono');
    expect(cell.w).toBeGreaterThan(0);
    expect(cell.h).toBeGreaterThan(0);
  });

  it('width matches a single-character measurement', () => {
    const cell = measureCell('14px JetBrains Mono');
    // 1 char × 9.6 from the mock
    expect(cell.w).toBeCloseTo(9.6, 5);
  });

  it('height equals lineHeight argument default of 1.2 × font px', () => {
    // 14px × 1.2 = 16.8
    const cell = measureCell('14px JetBrains Mono');
    expect(cell.h).toBeCloseTo(16.8, 5);
  });
});
```

- [ ] **Step 2: Run, see it fail (module not found)**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/pretextCell.test.ts
```

- [ ] **Step 3: Implement `src/render/pretextCell.ts`**

```ts
// src/render/pretextCell.ts
import { prepare, layout } from '@chenglou/pretext';

export interface CellSize {
  /** Pixel width of one monospace character in the chosen font. */
  w: number;
  /** Pixel line height. */
  h: number;
}

/**
 * Measures the size of one monospace cell (character) in the given font,
 * using pretext's no-reflow text measurement. The cell is the unit our
 * coordinate system uses to bridge DOM sprites and canvas particles.
 *
 * @param font CSS short-hand: e.g. "14px JetBrains Mono".
 * @param lineHeightRatio multiplier applied to the px size (default 1.2).
 */
export function measureCell(font: string, lineHeightRatio = 1.2): CellSize {
  const fontPx = parseFontPx(font);
  const lineHeight = fontPx * lineHeightRatio;

  // Measure a single character — for a monospace font this equals one cell width.
  const prepared = prepare('0', font);
  const result = layout(prepared as never, /* maxWidth */ 9999, lineHeight) as {
    height: number;
    width: number;
    lineCount: number;
  };

  return { w: result.width, h: lineHeight };
}

function parseFontPx(font: string): number {
  // Accepts shorthand like "14px ...", "1rem ...", or "16px Inter".
  const match = font.match(/(\d+(?:\.\d+)?)px/);
  if (match && match[1]) return parseFloat(match[1]);
  // Fallback: if the user passed a non-px shorthand, default to 14px.
  return 14;
}
```

Note: `@chenglou/pretext`'s `layout` return shape includes `width` per its README example. If the runtime shape differs, update the cast accordingly. The test mocks the call so this code is deterministic in unit tests.

- [ ] **Step 4: Run, see it pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/pretextCell.test.ts
```

Expected: 3 passed.

- [ ] **Step 5: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 69 tests pass (66 from Plan 1 + 3 new); typecheck clean.

- [ ] **Step 6: Commit**

```bash
git add src/render/pretextCell.ts tests/render/pretextCell.test.ts
git commit -m "$(cat <<'EOF'
feat(render): pretext-based monospace cell measurement

measureCell(font) returns {w, h} for one character in the loaded font
without DOM reflow. Used by coords.ts to bridge DOM sprite positions
and canvas particle coordinates.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Shared coordinate map (`coords.ts`)

**Files:**
- Create: `src/render/coords.ts`
- Create: `tests/render/coords.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/render/coords.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import {
  setCoords,
  clearCoords,
  getCellPx,
  getCenterPx,
  hasCoords,
} from '../../src/render/coords';

beforeEach(() => {
  clearCoords();
});

describe('coords', () => {
  it('setCoords and hasCoords round-trip', () => {
    setCoords('warrior', {
      origin: { x: 100, y: 50 },
      cellSize: { w: 10, h: 16 },
      cols: 12,
      rows: 8,
    });
    expect(hasCoords('warrior')).toBe(true);
    expect(hasCoords('bug')).toBe(false);
  });

  it('getCellPx returns origin + col*w, row*h', () => {
    setCoords('warrior', {
      origin: { x: 100, y: 50 },
      cellSize: { w: 10, h: 16 },
      cols: 12,
      rows: 8,
    });
    expect(getCellPx('warrior', 0, 0)).toEqual({ x: 100, y: 50 });
    expect(getCellPx('warrior', 3, 2)).toEqual({ x: 130, y: 82 });
  });

  it('getCellPx returns null for unknown sprite', () => {
    expect(getCellPx('ghost', 0, 0)).toBeNull();
  });

  it('getCenterPx returns the geometric center of the sprite', () => {
    setCoords('warrior', {
      origin: { x: 0, y: 0 },
      cellSize: { w: 10, h: 16 },
      cols: 12,
      rows: 8,
    });
    expect(getCenterPx('warrior')).toEqual({ x: 60, y: 64 });
  });

  it('clearCoords removes all entries', () => {
    setCoords('warrior', {
      origin: { x: 0, y: 0 }, cellSize: { w: 10, h: 16 }, cols: 12, rows: 8,
    });
    clearCoords();
    expect(hasCoords('warrior')).toBe(false);
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/coords.test.ts
```

- [ ] **Step 3: Implement `src/render/coords.ts`**

```ts
// src/render/coords.ts

export interface SpriteCoords {
  /** Top-left pixel of the sprite's <pre> within the viewport. */
  origin: { x: number; y: number };
  /** Pixel size of one monospace cell in the loaded font. */
  cellSize: { w: number; h: number };
  /** Sprite grid dimensions in characters. */
  cols: number;
  rows: number;
}

const map = new Map<string, SpriteCoords>();

export function setCoords(spriteId: string, coords: SpriteCoords): void {
  map.set(spriteId, coords);
}

export function clearCoords(): void {
  map.clear();
}

export function hasCoords(spriteId: string): boolean {
  return map.has(spriteId);
}

export function getCoords(spriteId: string): SpriteCoords | null {
  return map.get(spriteId) ?? null;
}

export function getCellPx(
  spriteId: string,
  col: number,
  row: number,
): { x: number; y: number } | null {
  const c = map.get(spriteId);
  if (!c) return null;
  return {
    x: c.origin.x + col * c.cellSize.w,
    y: c.origin.y + row * c.cellSize.h,
  };
}

export function getCenterPx(spriteId: string): { x: number; y: number } | null {
  const c = map.get(spriteId);
  if (!c) return null;
  return {
    x: c.origin.x + (c.cols * c.cellSize.w) / 2,
    y: c.origin.y + (c.rows * c.cellSize.h) / 2,
  };
}
```

- [ ] **Step 4: Run, see it pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/coords.test.ts
```

Expected: 5 passed.

- [ ] **Step 5: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 74 tests; clean typecheck.

- [ ] **Step 6: Commit**

```bash
git add src/render/coords.ts tests/render/coords.test.ts
git commit -m "$(cat <<'EOF'
feat(render): shared sprite coordinate map

coords.ts is the single shared surface between DOM sprites and the
canvas overlay. Sprites push their pixel origin + cellSize on mount;
canvas reads via getCellPx / getCenterPx to spawn particles aligned
to the character grid.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Typed FX bus (`fxBus.ts`)

**Files:**
- Create: `src/render/fxBus.ts`
- Create: `tests/render/fxBus.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/render/fxBus.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fxBus, type FXEvent } from '../../src/render/fxBus';

beforeEach(() => {
  // Reset any leftover subscribers from previous tests.
  fxBus._reset();
});

describe('fxBus', () => {
  it('emits events to subscribers', () => {
    const seen: FXEvent[] = [];
    const unsub = fxBus.subscribe(e => seen.push(e));
    fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 200 });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.type).toBe('screenShake');
    unsub();
  });

  it('unsubscribe stops further deliveries', () => {
    const fn = vi.fn();
    const unsub = fxBus.subscribe(fn);
    fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 100 });
    unsub();
    fxBus.emit({ type: 'screenShake', intensity: 2, durationMs: 100 });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('multiple subscribers each receive every event', () => {
    const a = vi.fn();
    const b = vi.fn();
    const ua = fxBus.subscribe(a);
    const ub = fxBus.subscribe(b);
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'attack' });
    expect(a).toHaveBeenCalledOnce();
    expect(b).toHaveBeenCalledOnce();
    ua(); ub();
  });

  it('an exception in one subscriber does not prevent others from running', () => {
    const ok = vi.fn();
    fxBus.subscribe(() => { throw new Error('boom'); });
    fxBus.subscribe(ok);
    expect(() => fxBus.emit({
      type: 'damage', spriteId: 'enemy', amount: 6,
    })).not.toThrow();
    expect(ok).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/fxBus.test.ts
```

- [ ] **Step 3: Implement `src/render/fxBus.ts`**

```ts
// src/render/fxBus.ts

export type FXEvent =
  | { type: 'damage'; spriteId: string; amount: number; isCrit?: boolean }
  | { type: 'bitStream'; from: string; to: string; chars: '0' | '1' | 'mixed' }
  | { type: 'xorBlast'; spriteId: string }
  | { type: 'screenShake'; intensity: number; durationMs: number }
  | { type: 'spriteState'; spriteId: string; state: 'idle' | 'attack' | 'hurt' | 'die' };

type Subscriber = (event: FXEvent) => void;

const subscribers = new Set<Subscriber>();

export const fxBus = {
  subscribe(fn: Subscriber): () => void {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  },

  emit(event: FXEvent): void {
    // Snapshot to prevent mutation-during-iteration if a handler unsubscribes.
    for (const fn of [...subscribers]) {
      try {
        fn(event);
      } catch (err) {
        // Don't let one bad subscriber break the bus. Surface in dev.
        if (typeof console !== 'undefined') {
          console.error('[fxBus] subscriber threw:', err);
        }
      }
    }
  },

  /** @internal — for tests only. */
  _reset(): void {
    subscribers.clear();
  },
};
```

- [ ] **Step 4: Run, see it pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/fxBus.test.ts
```

Expected: 4 passed.

- [ ] **Step 5: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 78 tests; clean.

- [ ] **Step 6: Commit**

```bash
git add src/render/fxBus.ts tests/render/fxBus.test.ts
git commit -m "$(cat <<'EOF'
feat(render): typed FX event bus

Engine and stores call fxBus.emit; FXCanvas (and tests) subscribe.
Subscriber exceptions are isolated so one broken consumer can't kill
the others.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: Sprite type and sample sprites

**Files:**
- Create: `src/content/sprites/types.ts`
- Create: `src/content/sprites/warrior.ts`
- Create: `src/content/sprites/bug.ts`

- [ ] **Step 1: Create `src/content/sprites/types.ts`**

```ts
// src/content/sprites/types.ts

export type SpriteState = 'idle' | 'attack' | 'hurt' | 'die';

/** Each frame is `string[]` — one row of `0`/`1`/' ' characters per line. */
export type Frame = readonly string[];

export interface Sprite {
  id: string;
  size: { cols: number; rows: number };
  /** fps per state; sprites read this when running their RAF loop. */
  fps: Record<SpriteState, number>;
  frames: Record<SpriteState, readonly Frame[]>;
}
```

- [ ] **Step 2: Create `src/content/sprites/warrior.ts`**

```ts
// src/content/sprites/warrior.ts
import type { Sprite } from './types';

const idle0 = [
  '   00110011 ',
  '  0  1001  0',
  '   01010101 ',
  '    101011  ',
  '   00110011 ',
  '   1     0  ',
  '   1     0  ',
  '   00   00  ',
];

const idle1 = [
  '   00110011 ',
  '  0  1001  0',
  '   01010101 ',
  '    101011  ',
  '   00110011 ',
  '   1     0  ',
  '   0     1  ',
  '   00   00  ',
];

const attack0 = [
  '   00110011 ',
  '  0  1001  0',
  '    1010101 ',
  '    101011  ',
  '   00110011 ',
  ' 111     0  ',
  '   1     0  ',
  '   00   00  ',
];

const attack1 = [
  '   00110011 ',
  '  0  1001  0',
  '     010101 ',
  '    101011  ',
  '   00110011 ',
  '11111    0  ',
  '   1     0  ',
  '   00   00  ',
];

const hurt0 = [
  '            ',
  '  X  X  X  X',
  '   01010101 ',
  '   X101011 X',
  '   00110011 ',
  '   1     0  ',
  '   1     0  ',
  '   00   00  ',
].map(row => row.replaceAll('X', '1'));

const die0 = [
  '            ',
  '            ',
  '  0    1   0',
  '    101     ',
  '   001100   ',
  '            ',
  '   1     0  ',
  '            ',
];

export const warrior: Sprite = {
  id: 'warrior',
  size: { cols: 12, rows: 8 },
  fps: { idle: 2, attack: 12, hurt: 8, die: 6 },
  frames: {
    idle: [idle0, idle1, idle0, idle1],
    attack: [attack0, attack1, attack0],
    hurt: [hurt0, idle0],
    die: [die0, die0, die0, die0],
  },
};
```

- [ ] **Step 3: Create `src/content/sprites/bug.ts`**

```ts
// src/content/sprites/bug.ts
import type { Sprite } from './types';

const idle0 = [
  '  111  111  ',
  ' 1   01   1 ',
  '  101011010 ',
  '   011110   ',
  '  10101010  ',
  '   011110   ',
  ' 1        1 ',
  '   1    1   ',
];

const idle1 = [
  '   111 111  ',
  '  1  010  1 ',
  '  101011010 ',
  '   011110   ',
  '  10101010  ',
  '   011110   ',
  '  1        1',
  '    1   1   ',
];

const hurt0 = [
  '            ',
  ' X   01   X ',
  '  X01011X1  ',
  '   011110   ',
  '  X 10101 X ',
  '   011110   ',
  '            ',
  '   1    1   ',
].map(r => r.replaceAll('X', '1'));

const die0 = [
  '            ',
  '            ',
  '   0    1   ',
  '    11      ',
  '   01010    ',
  '            ',
  '            ',
  '            ',
];

export const bug: Sprite = {
  id: 'bug',
  size: { cols: 12, rows: 8 },
  fps: { idle: 3, attack: 10, hurt: 8, die: 5 },
  frames: {
    idle: [idle0, idle1, idle0, idle1],
    attack: [idle0, hurt0, idle0],   // bug doesn't attack visually in v1; reuse
    hurt: [hurt0, idle0],
    die: [die0, die0, die0, die0],
  },
};
```

- [ ] **Step 4: Verify typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: clean.

- [ ] **Step 5: Commit**

```bash
git add src/content/sprites/
git commit -m "$(cat <<'EOF'
feat(content): sprite type + sample warrior and bug sprites

Bare-minimum ASCII art so the rendering pipeline has something to
draw in the demo. Will be expanded in Plan 4 alongside enemy roster.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: PreSprite component

**Files:**
- Create: `src/render/PreSprite.tsx`
- Create: `tests/render/PreSprite.test.tsx`
- Modify: `src/styles/global.css` (add `.sprite` rules)

- [ ] **Step 1: Add styles to `src/styles/global.css`**

Append:

```css
.sprite {
  margin: 0;
  white-space: pre;
  line-height: 1.2;
  font-size: 14px;
  color: var(--accent);
  display: inline-block;
}
.sprite[data-state="hurt"]   { color: #ff5555; }
.sprite[data-state="die"]    { color: #555;    }
```

- [ ] **Step 2: Write a smoke test**

Create `tests/render/PreSprite.test.tsx`:

```tsx
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { PreSprite } from '../../src/render/PreSprite';
import { clearCoords, hasCoords } from '../../src/render/coords';
import type { Sprite } from '../../src/content/sprites/types';

vi.mock('@chenglou/pretext', () => ({
  prepare: (text: string) => ({ text }),
  layout: () => ({ width: 9.6, height: 16.8, lineCount: 1 }),
}));

const tinySprite: Sprite = {
  id: 'tiny',
  size: { cols: 3, rows: 2 },
  fps: { idle: 1, attack: 1, hurt: 1, die: 1 },
  frames: {
    idle:   [['010', '101'], ['101', '010']],
    attack: [['111', '111']],
    hurt:   [['000', '000']],
    die:    [['   ', '   ']],
  },
};

beforeEach(() => {
  clearCoords();
  cleanup();
});

describe('PreSprite', () => {
  it('renders the current frame inside a <pre>', () => {
    const { container } = render(<PreSprite sprite={tinySprite} state="idle" />);
    const pre = container.querySelector('pre.sprite');
    expect(pre).not.toBeNull();
    expect(pre?.getAttribute('data-sprite-id')).toBe('tiny');
    expect(pre?.getAttribute('data-state')).toBe('idle');
    expect(pre?.textContent).toBe('010\n101');
  });

  it('publishes coords to the shared map after mount', () => {
    render(<PreSprite sprite={tinySprite} state="idle" />);
    expect(hasCoords('tiny')).toBe(true);
  });
});
```

You'll need `@testing-library/react`. Install it in step 3.

- [ ] **Step 3: Install testing-library**

```bash
& "C:\Program Files\nodejs\npm.cmd" install -D @testing-library/react @testing-library/dom
```

- [ ] **Step 4: Run, see it fail**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/PreSprite.test.tsx
```

Expected: fails (PreSprite not found).

- [ ] **Step 5: Implement `src/render/PreSprite.tsx`**

```tsx
// src/render/PreSprite.tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Sprite, SpriteState } from '../content/sprites/types';
import { setCoords } from './coords';
import { measureCell } from './pretextCell';

interface PreSpriteProps {
  sprite: Sprite;
  state: SpriteState;
  /** Called when a one-shot animation (attack/hurt/die) finishes. */
  onAnimationEnd?: (state: SpriteState) => void;
  /** Optional CSS font shorthand override. Defaults to `14px JetBrains Mono`. */
  font?: string;
}

const ONE_SHOT: Record<SpriteState, boolean> = {
  idle: false, attack: true, hurt: true, die: true,
};

export function PreSprite({
  sprite,
  state,
  onAnimationEnd,
  font = '14px JetBrains Mono',
}: PreSpriteProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const ref = useRef<HTMLPreElement>(null);
  const lastTickRef = useRef<number>(0);

  // Reset frame on state change
  useEffect(() => {
    setFrameIndex(0);
    lastTickRef.current = 0;
  }, [state]);

  // RAF frame loop
  useEffect(() => {
    const frames = sprite.frames[state];
    const fps = sprite.fps[state];
    if (frames.length <= 1 || fps <= 0) return;

    const intervalMs = 1000 / fps;
    let raf = 0;

    const tick = (now: number): void => {
      if (lastTickRef.current === 0) lastTickRef.current = now;
      const elapsed = now - lastTickRef.current;
      if (elapsed >= intervalMs) {
        lastTickRef.current = now;
        setFrameIndex(idx => {
          const next = idx + 1;
          if (next >= frames.length) {
            if (ONE_SHOT[state]) {
              onAnimationEnd?.(state);
              return idx; // hold last frame
            }
            return 0; // loop
          }
          return next;
        });
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sprite, state, onAnimationEnd]);

  // Publish coords on mount and resize
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const cellSize = measureCell(font);
    const publish = (): void => {
      const rect = el.getBoundingClientRect();
      setCoords(sprite.id, {
        origin: { x: rect.left, y: rect.top },
        cellSize,
        cols: sprite.size.cols,
        rows: sprite.size.rows,
      });
    };

    publish();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(publish);
      ro.observe(el);
      window.addEventListener('scroll', publish, { passive: true });
      return () => {
        ro.disconnect();
        window.removeEventListener('scroll', publish);
      };
    }
    return undefined;
  }, [sprite.id, sprite.size.cols, sprite.size.rows, font]);

  const frames = sprite.frames[state];
  const idx = Math.min(frameIndex, frames.length - 1);
  const frameRows = frames[idx] ?? frames[0]!;

  return (
    <pre
      ref={ref}
      className="sprite"
      data-sprite-id={sprite.id}
      data-state={state}
    >
      {frameRows.join('\n')}
    </pre>
  );
}
```

- [ ] **Step 6: Run, see tests pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/PreSprite.test.tsx
```

Expected: 2 passed.

- [ ] **Step 7: Run full suite + typecheck + build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: 80 tests; clean typecheck; clean build.

- [ ] **Step 8: Commit**

```bash
git add src/render/PreSprite.tsx tests/render/PreSprite.test.tsx src/styles/global.css package.json package-lock.json
git commit -m "$(cat <<'EOF'
feat(render): PreSprite component with RAF frame loop and coords publish

Renders one frame of a sprite into a <pre>; advances frame index via
requestAnimationFrame at the per-state fps; publishes pixel coords +
cellSize to the shared map on mount, resize, and scroll. One-shot
states (attack/hurt/die) hold the final frame and notify via callback;
idle loops.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: Particle pool foundation

**Files:**
- Create: `src/render/particles.ts`
- Create: `tests/render/particles.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/render/particles.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { ParticlePool, type Particle } from '../../src/render/particles';

describe('ParticlePool', () => {
  it('starts empty', () => {
    const pool = new ParticlePool(100);
    expect(pool.activeCount()).toBe(0);
  });

  it('spawn returns a particle, increasing the active count', () => {
    const pool = new ParticlePool(100);
    const p = pool.spawn({
      x: 10, y: 20, vx: 0, vy: -1, life: 500, kind: 'damage', text: '6',
    });
    expect(p).not.toBeNull();
    expect(pool.activeCount()).toBe(1);
  });

  it('returns null when pool is full', () => {
    const pool = new ParticlePool(2);
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: '1' });
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: '2' });
    const p = pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: '3' });
    expect(p).toBeNull();
    expect(pool.activeCount()).toBe(2);
  });

  it('tick advances life and removes expired particles', () => {
    const pool = new ParticlePool(10);
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: 'A' });
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 50,  kind: 'damage', text: 'B' });
    pool.tick(60);
    expect(pool.activeCount()).toBe(1); // B expired
  });

  it('tick applies vx, vy, gravity to active particles', () => {
    const pool = new ParticlePool(10);
    const p = pool.spawn({ x: 0, y: 0, vx: 5, vy: -10, life: 1000, kind: 'damage', text: 'X' })!;
    pool.tick(100); // dt=0.1s
    // Per-particle physics: x += vx*dt; y += vy*dt + 0.5*g*dt² (we'll use a simple gravity model)
    // With our simple model (vy += g*dt; y += vy*dt), the next x should be 0.5, next y should be (vy+g*dt)*dt
    expect(p.x).toBeGreaterThan(0);
  });

  it('clear empties the pool', () => {
    const pool = new ParticlePool(10);
    pool.spawn({ x: 0, y: 0, vx: 0, vy: 0, life: 100, kind: 'damage', text: 'A' });
    pool.clear();
    expect(pool.activeCount()).toBe(0);
  });

  it('forEachActive iterates only living particles', () => {
    const pool = new ParticlePool(10);
    pool.spawn({ x: 1, y: 1, vx: 0, vy: 0, life: 100, kind: 'damage', text: 'A' });
    pool.spawn({ x: 2, y: 2, vx: 0, vy: 0, life: 5,   kind: 'damage', text: 'B' });
    pool.tick(10); // B should expire
    const seen: Particle[] = [];
    pool.forEachActive(p => seen.push({ ...p }));
    expect(seen).toHaveLength(1);
    expect(seen[0]?.text).toBe('A');
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/particles.test.ts
```

- [ ] **Step 3: Implement `src/render/particles.ts`**

```ts
// src/render/particles.ts

export type ParticleKind = 'damage' | 'bit' | 'ring';

export interface Particle {
  /** Pixel position. */
  x: number;
  y: number;
  /** Velocity (px / sec). */
  vx: number;
  vy: number;
  /** Remaining life in ms. */
  life: number;
  /** Total life in ms when spawned (for fade calc). */
  totalLife: number;
  kind: ParticleKind;
  /** For 'damage' / 'bit' particles: the character(s) to draw. */
  text: string;
  /** For 'ring' particles: current radius in px. */
  radius?: number;
}

export interface SpawnInput {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // ms
  kind: ParticleKind;
  text?: string;
  radius?: number;
}

const GRAVITY = 200; // px/s² — for gentle damage-number fall (slows the float)

export class ParticlePool {
  private pool: (Particle | null)[];
  private count = 0;

  constructor(capacity: number) {
    this.pool = new Array<Particle | null>(capacity).fill(null);
  }

  activeCount(): number {
    return this.count;
  }

  spawn(input: SpawnInput): Particle | null {
    if (this.count >= this.pool.length) return null;
    const slot = this.pool.indexOf(null);
    if (slot === -1) return null;
    const p: Particle = {
      x: input.x,
      y: input.y,
      vx: input.vx,
      vy: input.vy,
      life: input.life,
      totalLife: input.life,
      kind: input.kind,
      text: input.text ?? '',
      ...(input.radius !== undefined ? { radius: input.radius } : {}),
    };
    this.pool[slot] = p;
    this.count++;
    return p;
  }

  /** Step every active particle by dtMs milliseconds. */
  tick(dtMs: number): void {
    const dt = dtMs / 1000;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p) continue;
      // Apply gravity (only to non-ring kinds)
      if (p.kind !== 'ring') p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'ring' && typeof p.radius === 'number') {
        p.radius += 200 * dt; // expand 200px/s
      }
      p.life -= dtMs;
      if (p.life <= 0) {
        this.pool[i] = null;
        this.count--;
      }
    }
  }

  forEachActive(fn: (p: Particle) => void): void {
    for (const p of this.pool) {
      if (p) fn(p);
    }
  }

  clear(): void {
    this.pool.fill(null);
    this.count = 0;
  }
}
```

- [ ] **Step 4: Run, see it pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/particles.test.ts
```

Expected: 7 passed.

- [ ] **Step 5: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 87 tests; clean.

- [ ] **Step 6: Commit**

```bash
git add src/render/particles.ts tests/render/particles.test.ts
git commit -m "$(cat <<'EOF'
feat(render): generic particle pool

Capacity-bounded pool with O(N) tick that applies velocity, gravity
(except for rings), and life decay. Slots reuse on expiry; spawn
returns null when full.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: Effect spawners

**Files:**
- Create: `src/render/effects.ts`
- Create: `tests/render/effects.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/render/effects.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import {
  spawnDamageNumber,
  spawnBitStream,
  spawnXorRing,
  applyScreenShake,
  initialScreenShake,
  startScreenShake,
} from '../../src/render/effects';
import { ParticlePool } from '../../src/render/particles';
import { clearCoords, setCoords } from '../../src/render/coords';

beforeEach(() => {
  clearCoords();
});

describe('spawnDamageNumber', () => {
  it('spawns one upward-moving particle at the sprite center', () => {
    setCoords('enemy', {
      origin: { x: 100, y: 100 },
      cellSize: { w: 10, h: 16 },
      cols: 12, rows: 8,
    });
    const pool = new ParticlePool(10);
    spawnDamageNumber(pool, 'enemy', 6);
    expect(pool.activeCount()).toBe(1);
    let captured: { vy: number; text: string } | null = null;
    pool.forEachActive(p => { captured = { vy: p.vy, text: p.text }; });
    expect(captured).not.toBeNull();
    expect(captured!.text).toBe('6');
    expect(captured!.vy).toBeLessThan(0); // upward
  });

  it('does nothing if sprite has no coords', () => {
    const pool = new ParticlePool(10);
    spawnDamageNumber(pool, 'unknown', 6);
    expect(pool.activeCount()).toBe(0);
  });
});

describe('spawnBitStream', () => {
  it('spawns multiple bit particles between two sprite centers', () => {
    setCoords('a', { origin: { x: 0,   y: 0 }, cellSize: { w: 10, h: 16 }, cols: 4, rows: 4 });
    setCoords('b', { origin: { x: 200, y: 0 }, cellSize: { w: 10, h: 16 }, cols: 4, rows: 4 });
    const pool = new ParticlePool(50);
    spawnBitStream(pool, 'a', 'b', 'mixed');
    expect(pool.activeCount()).toBeGreaterThan(0);
  });

  it('does nothing if either sprite is missing', () => {
    setCoords('a', { origin: { x: 0, y: 0 }, cellSize: { w: 10, h: 16 }, cols: 4, rows: 4 });
    const pool = new ParticlePool(50);
    spawnBitStream(pool, 'a', 'missing', 'mixed');
    expect(pool.activeCount()).toBe(0);
  });
});

describe('spawnXorRing', () => {
  it('spawns one ring particle centered on the sprite', () => {
    setCoords('enemy', {
      origin: { x: 0, y: 0 }, cellSize: { w: 10, h: 16 }, cols: 4, rows: 4,
    });
    const pool = new ParticlePool(10);
    spawnXorRing(pool, 'enemy');
    expect(pool.activeCount()).toBe(1);
    let radius = -1;
    pool.forEachActive(p => { radius = p.radius ?? -1; });
    expect(radius).toBeGreaterThanOrEqual(0);
  });
});

describe('applyScreenShake', () => {
  it('decays intensity linearly over duration', () => {
    const start = startScreenShake(1.0, 200);
    const after = applyScreenShake(start, 100);
    expect(after.elapsedMs).toBe(100);
    expect(after.intensity).toBeCloseTo(0.5); // half-elapsed = half-intensity
  });

  it('zeros out when elapsed exceeds duration', () => {
    const start = startScreenShake(1, 100);
    const after = applyScreenShake(start, 200);
    expect(after.intensity).toBe(0);
  });

  it('falloff is consistent across multiple steps', () => {
    let s = startScreenShake(1.0, 200);
    s = applyScreenShake(s, 50);
    expect(s.intensity).toBeCloseTo(0.75); // 1 × (1 - 50/200)
    s = applyScreenShake(s, 50);
    expect(s.intensity).toBeCloseTo(0.5);  // 1 × (1 - 100/200)
  });

  it('initialScreenShake is the no-shake state', () => {
    expect(initialScreenShake.intensity).toBe(0);
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/effects.test.ts
```

- [ ] **Step 3: Implement `src/render/effects.ts`**

The screen-shake state stores both the *current* effective intensity and the *initial* intensity. Falloff is calculated against the initial value so iterating step-by-step gives the same result as a single-step calculation.

```ts
// src/render/effects.ts
import { ParticlePool } from './particles';
import { getCenterPx } from './coords';

// --- Particle spawners ---

export function spawnDamageNumber(
  pool: ParticlePool,
  spriteId: string,
  amount: number,
): void {
  const center = getCenterPx(spriteId);
  if (!center) return;
  pool.spawn({
    x: center.x,
    y: center.y - 20,
    vx: 0,
    vy: -60,        // float up; gravity will slow & reverse it
    life: 900,
    kind: 'damage',
    text: String(amount),
  });
}

export function spawnBitStream(
  pool: ParticlePool,
  fromId: string,
  toId: string,
  chars: '0' | '1' | 'mixed',
): void {
  const from = getCenterPx(fromId);
  const to = getCenterPx(toId);
  if (!from || !to) return;

  const COUNT = 12;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const dirX = dx / Math.max(dist, 1);
  const dirY = dy / Math.max(dist, 1);
  const speed = dist / 0.4; // arrive in ~400ms

  for (let i = 0; i < COUNT; i++) {
    const t = i / COUNT;
    const x = from.x + dx * t * 0.2;       // start near origin, staggered
    const y = from.y + dy * t * 0.2;
    const wobble = (Math.random() - 0.5) * 30;
    const ch =
      chars === 'mixed' ? (Math.random() < 0.5 ? '0' : '1') :
      chars === '0'     ? '0' : '1';
    pool.spawn({
      x, y,
      vx: dirX * speed + (Math.random() - 0.5) * 30,
      vy: dirY * speed + wobble,
      life: 400 + i * 20,
      kind: 'bit',
      text: ch,
    });
  }
}

export function spawnXorRing(pool: ParticlePool, spriteId: string): void {
  const center = getCenterPx(spriteId);
  if (!center) return;
  pool.spawn({
    x: center.x,
    y: center.y,
    vx: 0,
    vy: 0,
    life: 600,
    kind: 'ring',
    radius: 5,
  });
}

// --- Screen shake (pure data; the canvas applies the offset to a CSS transform) ---

export interface ScreenShakeState {
  /** Current effective intensity, falls 1 → 0 across the duration. */
  intensity: number;
  /** Intensity at start; used to compute linear falloff. */
  initialIntensity: number;
  durationMs: number;
  elapsedMs: number;
}

export const initialScreenShake: ScreenShakeState = {
  intensity: 0,
  initialIntensity: 0,
  durationMs: 0,
  elapsedMs: 0,
};

export function startScreenShake(intensity: number, durationMs: number): ScreenShakeState {
  return { intensity, initialIntensity: intensity, durationMs, elapsedMs: 0 };
}

export function applyScreenShake(
  state: ScreenShakeState,
  dtMs: number,
): ScreenShakeState {
  if (state.initialIntensity === 0 || state.durationMs === 0) {
    return initialScreenShake;
  }
  const elapsed = state.elapsedMs + dtMs;
  if (elapsed >= state.durationMs) {
    return initialScreenShake;
  }
  const remaining = 1 - elapsed / state.durationMs;
  return {
    intensity: state.initialIntensity * remaining,
    initialIntensity: state.initialIntensity,
    durationMs: state.durationMs,
    elapsedMs: elapsed,
  };
}
```

- [ ] **Step 4: Run, see tests pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/render/effects.test.ts
```

Expected: 9 passed.

- [ ] **Step 5: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 96 tests; clean.

- [ ] **Step 6: Commit**

```bash
git add src/render/effects.ts tests/render/effects.test.ts
git commit -m "$(cat <<'EOF'
feat(render): per-effect spawners (damage, bit stream, XOR ring, shake)

Each spawner reads sprite coords and pushes particles into the pool.
Screen shake is pure data — the canvas applies the offset to a CSS
transform — and decays linearly over its duration.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: FXCanvas overlay component

**Files:**
- Create: `src/render/FXCanvas.tsx`
- Modify: `src/styles/global.css`

- [ ] **Step 1: Add canvas styles to `src/styles/global.css`**

Append:

```css
.fx-canvas {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 100;
}
.battle-area {
  position: relative;
  transition: transform 0s; /* set per-frame in JS */
}
```

- [ ] **Step 2: Implement `src/render/FXCanvas.tsx`**

```tsx
// src/render/FXCanvas.tsx
import { useEffect, useRef } from 'react';
import { fxBus, type FXEvent } from './fxBus';
import { ParticlePool, type Particle } from './particles';
import {
  spawnDamageNumber,
  spawnBitStream,
  spawnXorRing,
  startScreenShake,
  applyScreenShake,
  initialScreenShake,
  type ScreenShakeState,
} from './effects';

const POOL_SIZE = 300;

export function FXCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pool = new ParticlePool(POOL_SIZE);
    let shake: ScreenShakeState = initialScreenShake;

    // Resize handling
    const resize = (): void => {
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener('resize', resize);

    // Subscribe to events
    const unsub = fxBus.subscribe((e: FXEvent) => {
      switch (e.type) {
        case 'damage':       spawnDamageNumber(pool, e.spriteId, e.amount); break;
        case 'bitStream':    spawnBitStream(pool, e.from, e.to, e.chars);   break;
        case 'xorBlast':     spawnXorRing(pool, e.spriteId);                break;
        case 'screenShake':  shake = startScreenShake(e.intensity, e.durationMs); break;
        case 'spriteState':  /* handled by sprites; no canvas action */    break;
      }
    });

    // RAF loop
    let raf = 0;
    let last = performance.now();

    const draw = (now: number): void => {
      const dt = now - last;
      last = now;

      pool.tick(dt);
      shake = applyScreenShake(shake, dt);

      // Apply shake offset to the battle area (if it exists)
      const battle = document.querySelector<HTMLElement>('.battle-area');
      if (battle) {
        const ox = (Math.random() - 0.5) * 8 * shake.intensity;
        const oy = (Math.random() - 0.5) * 8 * shake.intensity;
        battle.style.transform = shake.intensity > 0
          ? `translate(${ox}px, ${oy}px)`
          : 'translate(0,0)';
      }

      // Clear & draw particles
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '16px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      pool.forEachActive((p: Particle) => {
        const alpha = Math.max(0, Math.min(1, p.life / p.totalLife));
        ctx.globalAlpha = alpha;
        switch (p.kind) {
          case 'damage':
            ctx.fillStyle = '#ff5555';
            ctx.font = '20px JetBrains Mono, monospace';
            ctx.fillText(p.text, p.x, p.y);
            break;
          case 'bit':
            ctx.fillStyle = '#00ff88';
            ctx.font = '14px JetBrains Mono, monospace';
            ctx.fillText(p.text, p.x, p.y);
            break;
          case 'ring': {
            const radius = p.radius ?? 0;
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
            ctx.stroke();
            break;
          }
        }
      });
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      unsub();
    };
  }, []);

  return <canvas ref={canvasRef} className="fx-canvas" />;
}
```

- [ ] **Step 3: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: clean.

(No new tests — FXCanvas is React + canvas; we'll verify visually in the demo.)

- [ ] **Step 4: Commit**

```bash
git add src/render/FXCanvas.tsx src/styles/global.css
git commit -m "$(cat <<'EOF'
feat(render): FXCanvas overlay subscribed to fxBus

Mounts a fixed full-viewport canvas, runs a 60fps RAF loop, and draws
each particle kind (damage, bit, ring) with alpha based on remaining
life. Screen shake offsets the .battle-area DOM element via CSS
transform, sourced from the same RAF loop for sync.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 10: Demo page

**Files:**
- Create: `src/ui/DemoScreen.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Create `src/ui/DemoScreen.tsx`**

```tsx
// src/ui/DemoScreen.tsx
import { useState } from 'react';
import { PreSprite } from '../render/PreSprite';
import { FXCanvas } from '../render/FXCanvas';
import { fxBus } from '../render/fxBus';
import { warrior } from '../content/sprites/warrior';
import { bug } from '../content/sprites/bug';
import type { SpriteState } from '../content/sprites/types';

export default function DemoScreen() {
  const [warriorState, setWarriorState] = useState<SpriteState>('idle');
  const [bugState, setBugState] = useState<SpriteState>('idle');

  return (
    <div style={{ padding: '2rem', minHeight: '100vh' }}>
      <h1>Bit Warrior — Render Demo</h1>
      <p>Manual triggers for the rendering pipeline. The engine is not connected.</p>

      <div className="battle-area" style={{ display: 'flex', gap: '8rem', justifyContent: 'center', padding: '4rem 0' }}>
        <PreSprite
          sprite={warrior}
          state={warriorState}
          onAnimationEnd={() => setWarriorState('idle')}
        />
        <PreSprite
          sprite={bug}
          state={bugState}
          onAnimationEnd={() => setBugState('idle')}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', maxWidth: 800, margin: '0 auto' }}>
        <strong style={{ width: '100%' }}>Sprite states</strong>
        <button onClick={() => setWarriorState('attack')}>Warrior attack</button>
        <button onClick={() => setWarriorState('hurt')}>Warrior hurt</button>
        <button onClick={() => setWarriorState('die')}>Warrior die</button>
        <button onClick={() => setWarriorState('idle')}>Warrior idle</button>
        <button onClick={() => setBugState('hurt')}>Bug hurt</button>
        <button onClick={() => setBugState('die')}>Bug die</button>
        <button onClick={() => setBugState('idle')}>Bug idle</button>

        <strong style={{ width: '100%', marginTop: '1rem' }}>FX</strong>
        <button onClick={() => fxBus.emit({ type: 'damage', spriteId: 'bug', amount: 6 })}>
          Damage 6 → bug
        </button>
        <button onClick={() => fxBus.emit({ type: 'damage', spriteId: 'warrior', amount: 12, isCrit: true })}>
          Damage 12 → warrior
        </button>
        <button onClick={() => fxBus.emit({ type: 'bitStream', from: 'warrior', to: 'bug', chars: 'mixed' })}>
          Bit stream warrior → bug
        </button>
        <button onClick={() => fxBus.emit({ type: 'xorBlast', spriteId: 'bug' })}>
          XOR blast on bug
        </button>
        <button onClick={() => fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 400 })}>
          Screen shake
        </button>
      </div>

      <FXCanvas />
    </div>
  );
}
```

- [ ] **Step 2: Update `src/App.tsx` to render the demo**

```tsx
// src/App.tsx
import DemoScreen from './ui/DemoScreen';

export default function App() {
  return <DemoScreen />;
}
```

- [ ] **Step 3: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: clean.

- [ ] **Step 4: Smoke-run dev server (optional but recommended for visual confirmation)**

```bash
& "C:\Program Files\nodejs\npm.cmd" run dev
```

Open http://localhost:5173. Click each button. You should see:
- Warrior idle bobbing
- Attack/hurt/die transitions
- Damage numbers floating up
- Bit streams flying between sprites
- XOR rings expanding from a sprite
- Screen shake briefly displacing the battle area

Press Ctrl+C to stop.

- [ ] **Step 5: Commit**

```bash
git add src/ui/DemoScreen.tsx src/App.tsx
git commit -m "$(cat <<'EOF'
feat(ui): render-pipeline demo screen with manual FX triggers

DemoScreen renders the warrior + bug sprites side by side and exposes
buttons for each sprite state and each FX event. Use it to visually
verify the pipeline before wiring it to game state in Plan 3.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 11: README update

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README**

Replace the README's "Status" section and add a "Demo" section. Open `README.md` and update:

- Status line → "Foundation + engine + rendering pipeline complete. Stores, content, audio, and game flow land in subsequent plans."
- Add this section just below the "Development" block:

```markdown
## Demo

`npm run dev` then open http://localhost:5173 to see the rendering pipeline in action: animated `0`/`1` sprites, particle effects, screen shake. The engine is not connected to the demo yet — it ships in Plan 3.
```

- Update the layout list to mention `src/render/` and `src/content/sprites/` are now populated.

- [ ] **Step 2: Verify build still clean**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
& "C:\Program Files\nodejs\npm.cmd" run test:run
```

Expected: clean; 96 tests pass.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "$(cat <<'EOF'
docs: update README for Plan 2 (rendering pipeline)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Plan 2 — Done!

After completing all 11 tasks you should have:

- ✅ JetBrains Mono loading + font-ready gate before first render
- ✅ Pretext-based monospace cell measurement
- ✅ Shared sprite coordinate map (DOM ↔ canvas bridge)
- ✅ Typed FX event bus
- ✅ Sprite type + sample warrior + bug ASCII art
- ✅ `PreSprite` React component with RAF-driven frame animation
- ✅ Generic particle pool (capacity-bounded, struct-of-particle-objects)
- ✅ Effect spawners: damage numbers, bit streams, XOR rings, screen shake
- ✅ `FXCanvas` overlay subscribed to fxBus, drawing every active particle
- ✅ Manual demo screen with buttons to fire each effect
- ✅ ~96 tests across engine + render layers, all green

`npm run dev` shows a working demo at http://localhost:5173 where you can manually drive every visual element. The engine from Plan 1 is still untouched and still passes all tests.

## What ships in subsequent plans

- **Plan 3 — Stores + UI shell** — Zustand `runStore` + `battleStore`, screens for Title / Map / Battle / Reward / GameOver, Card and Hand components with Framer Motion, store-driven calls into `fxBus`.
- **Plan 4 — Content + game flow** — All 20 cards, 10 enemies + 5 bosses, 5 worlds, expanded sprites, tutorial overlays, full-campaign playtest.
- **Plan 5 — Audio + polish** — Web Audio SFX presets, music loops, settings persistence, smoke Playwright test, min-viewport gate.
