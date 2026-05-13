# Better Character Animation — Design Spec

**Date:** 2026-05-09
**Status:** Draft for review
**Related:** Builds on top of shipped Plans 1–5 (engine, rendering pipeline, stores, content, audio).

## Overview

Upgrade Bit Warrior's sprite animation from "discrete frame-swaps inside a `<pre>`" to a layered system that combines sprite-level motion (Framer Motion variants for lunge / shake / breath / die) with per-character texture (CSS jitter, glitched bit-flips, status-color pulse) and canvas-particle explosions (death dissolve, attack burst). Pretext stays the cell-size source of truth; the existing `ParticlePool` handles the dynamic per-char particle work; no engine or store data changes.

## Goals

- Make sprites feel alive at rest (subtle constant motion) and dramatic during state changes (clear visual cue for attack / hurt / death).
- Per-character effects so the warrior and the bugs read as collections of bits, not static blobs.
- Reuse existing infrastructure (`coords.ts`, `ParticlePool`, fxBus) — no duplicate rendering pipelines.
- No regressions: existing PreSprite consumers (`DemoScreen`, `BattleScreen`) keep working without API changes.
- Accessible: respect `prefers-reduced-motion`.

## Non-goals (v1)

- New sprite art (still 12×8 / 16×10 grids from Plans 2 + 4).
- "Binary rain" background effect (deferred — would be a separate canvas layer).
- Mobile-friendly performance tuning (desktop-only per Plan 5 viewport gate).
- Engine or store schema changes — purely render-layer.

## Architecture summary

```
┌──────────────────────────────────────────────┐
│  PreSprite                                    │
│    motion.div wrapper (sprite-level motion)  │
│      └─ CharGrid (one <span> per cell)       │
│           └─ GlitchOverlay (RAF flips)       │
│                                               │
│  FXCanvas (existing, extended)                │
│    ParticlePool drains spriteDissolve +      │
│    spriteBurst events via new spawners        │
└──────────────────────────────────────────────┘

CellSizeProvider (new) → shared pretext-measured cellSize via React context
fxBus (extended)        → spriteDissolve + spriteBurst event types
```

Three layers compose: Framer Motion variants on the wrapper drive whole-sprite motion; CSS keyframes on each `<span>` drive idle jitter and status pulse; RAF-driven React state in `GlitchOverlay` drives the chromatic glitch flips; canvas particles handle dissolve and attack burst (so the monospace grid never has to animate cell positions).

## File structure

```
src/render/
├── PreSprite.tsx              # MODIFY — motion.div wrapper around CharGrid; extracts hooks
├── CharGrid.tsx               # NEW — renders one <span> per cell with CSS grid
├── GlitchOverlay.tsx          # NEW — RAF picks N random cells to flip 0↔1
├── CellSizeContext.tsx        # NEW — provider + useCellSize hook (shared measurement)
├── spriteMotion.ts            # NEW — buildSpriteVariants(config) → Framer Motion variants
├── spriteCells.ts             # NEW — visibleCells(sprite, state, frameIdx) → VisibleCell[]
├── effects.ts                 # MODIFY — add spawnDissolve, spawnAttackBurst
├── FXCanvas.tsx               # MODIFY — handle spriteDissolve + spriteBurst events
└── fxBus.ts                   # MODIFY — extend FXEvent union with 2 new types

src/store/
└── battleStore.ts             # MODIFY — emit spriteBurst on attacks, spriteDissolve on kills

src/content/sprites/
└── index.ts                   # NEW — SPRITES_BY_ID lookup table for FXCanvas

src/styles/
└── sprite.css                 # NEW — char-jitter, status pulse, glitch char styles

src/App.tsx                    # MODIFY — wrap in <CellSizeProvider> + <MotionConfig>
```

## Component design

### `PreSprite`

Wraps a `motion.div` (sprite-level motion) around `<CharGrid>` (per-character rendering) and conditionally renders `<GlitchOverlay>` during hurt and attack states.

```tsx
export interface PreSpriteProps {
  sprite: Sprite;
  state: SpriteState;
  onAnimationEnd?: (state: SpriteState) => void;
  font?: string;
  attackDirection?: 'left' | 'right';   // NEW — default 'right'
  statuses?: StatusKind[];              // NEW — drives status pulse via data-status
}

export function PreSprite({ sprite, state, onAnimationEnd, font, attackDirection = 'right', statuses = [] }: PreSpriteProps) {
  const frame = useFrameLoop(sprite, state, onAnimationEnd);
  const ref = usePublishCoords(sprite, font);
  const variants = useMemo(() => buildSpriteVariants({ attackDirection }), [attackDirection]);

  return (
    <motion.div
      ref={ref}
      className="sprite-wrapper"
      data-sprite-id={sprite.id}
      data-state={state}
      data-status={statuses.map(s => s.kind).join(' ')}
      variants={variants}
      animate={state}
      initial="idle"
    >
      <CharGrid frame={frame} sprite={sprite} state={state} />
      {(state === 'hurt' || state === 'attack') && (
        <GlitchOverlay sprite={sprite} state={state} />
      )}
    </motion.div>
  );
}
```

Two new hooks extracted from the existing PreSprite body:
- `useFrameLoop(sprite, state, onAnimationEnd)` — RAF-driven frame index, behavior unchanged from Plan 2.
- `usePublishCoords(sprite, font)` — runs `measureCell` (via shared context), writes coords to `coords.ts`, behavior unchanged.

Public API change: two new optional props (`attackDirection`, `statuses`). Both default to backward-compatible values — every existing caller works without changes; the new props are opt-in.

### `CharGrid`

Replaces the existing single `<pre>` with a CSS-grid container of `<span>` children — one per cell.

```tsx
export function CharGrid({ frame, sprite, state }: CharGridProps) {
  const cellSize = useCellSize();
  return (
    <div
      className="char-grid"
      data-state={state}
      style={{
        gridTemplateColumns: `repeat(${sprite.size.cols}, ${cellSize.w}px)`,
        gridAutoRows: `${cellSize.h}px`,
      }}
    >
      {frame.flatMap((row, r) =>
        row.split('').map((ch, c) => {
          const isBit = ch === '0' || ch === '1';
          const delay = (r * 7 + c * 13) % 1000;
          return (
            <span
              key={`${r}-${c}`}
              className={isBit ? 'char char-bit' : 'char char-blank'}
              data-row={r}
              data-col={c}
              style={{ animationDelay: `${delay}ms` }}
            >
              {ch === ' ' ? ' ' : ch}
            </span>
          );
        }),
      )}
    </div>
  );
}
```

Notes:
- Pretext-measured `cellSize` from `useCellSize()` keeps the grid pixel-perfect identical to the old `<pre>`.
- Deterministic per-cell `animationDelay` (`r*7 + c*13`) so the idle jitter looks varied but stable — no re-shuffle on each render.
- Blank cells still emit `<span>` so the grid is uniform; the dissolve helper can read positions for visible cells only.
- The `<pre>` element is gone; CSS grid replaces it with no layout change.

### `GlitchOverlay`

Mounted only during `hurt` and `attack`. RAF-driven React state picks N random cells per tick to overlay with absolutely-positioned chromatic-aberration spans.

```tsx
interface Flip { row: number; col: number; ch: '0' | '1'; expiresAt: number; }

export function GlitchOverlay({ sprite, state }: { sprite: Sprite; state: SpriteState }) {
  const cell = useCellSize();
  const [flips, setFlips] = useState<Flip[]>([]);

  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      setFlips(prev => {
        const alive = prev.filter(f => f.expiresAt > now);
        const spawnCount = state === 'hurt' ? 4 : 2;
        for (let i = 0; i < spawnCount; i++) {
          alive.push({
            row: Math.floor(Math.random() * sprite.size.rows),
            col: Math.floor(Math.random() * sprite.size.cols),
            ch: Math.random() < 0.5 ? '0' : '1',
            expiresAt: now + 120 + Math.random() * 80,
          });
        }
        return alive.slice(-24);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sprite, state]);

  return (
    <div className="glitch-overlay" aria-hidden>
      {flips.map((f, i) => (
        <span
          key={i}
          className="glitch-char"
          style={{ left: `${f.col * cell.w}px`, top: `${f.row * cell.h}px`, width: cell.w, height: cell.h }}
        >
          {f.ch}
        </span>
      ))}
    </div>
  );
}
```

Caps at 24 simultaneous flips; lifetime 120–200ms each. Spawn rate: 2/tick on attack, 4/tick on hurt.

### `CellSizeContext`

Single shared cell-size measurement to avoid every sprite re-running pretext.

```tsx
const CellSizeContext = createContext<CellSize | null>(null);

export function CellSizeProvider({ children }: { children: ReactNode }) {
  const [cell, setCell] = useState<CellSize>(() => measureCell('14px JetBrains Mono'));
  useEffect(() => {
    const recalc = () => setCell(measureCell('14px JetBrains Mono'));
    window.addEventListener('resize', recalc);
    return () => window.removeEventListener('resize', recalc);
  }, []);
  return <CellSizeContext.Provider value={cell}>{children}</CellSizeContext.Provider>;
}

export function useCellSize(): CellSize {
  const cell = useContext(CellSizeContext);
  if (!cell) throw new Error('useCellSize must be inside <CellSizeProvider>');
  return cell;
}
```

Mounted once at App root (inside `ViewportGate`, outside `AnimatePresence`).

## Sprite-level motion (`spriteMotion.ts`)

Variants parameterized by attack direction so warrior and bugs can lunge opposite ways.

```ts
export interface SpriteMotionConfig {
  attackDirection: 'left' | 'right';
}

export function buildSpriteVariants(cfg: SpriteMotionConfig): Variants {
  const lungeX = cfg.attackDirection === 'right' ? 30 : -30;
  return {
    idle: {
      x: 0,
      y: [0, -3, 0, -1, 0],
      rotate: 0,
      opacity: 1,
      scale: 1,
      transition: { y: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' } },
    },
    attack: {
      x: [0, lungeX, 0],
      y: 0, rotate: 0, opacity: 1, scale: 1,
      transition: { duration: 0.35, ease: 'easeOut' },
    },
    hurt: {
      x: [0, -6, 6, -4, 4, 0],
      y: 0,
      rotate: [0, -3, 3, -2, 2, 0],
      opacity: 1, scale: 1,
      transition: { duration: 0.4 },
    },
    die: {
      x: 0,
      y: [0, 12],
      rotate: [0, 8],
      opacity: [1, 0],
      scale: [1, 0.95],
      transition: { duration: 1.0, ease: 'easeIn' },
    },
  };
}
```

Only GPU-compositable properties (`x`, `y`, `rotate`, `opacity`, `scale`) — no layout thrash even when two sprites animate simultaneously.

## Per-character effects

### a) Idle jitter (`sprite.css`)

```css
@keyframes char-jitter {
  0%, 100% { transform: translate(0, 0); }
  25%      { transform: translate(0.5px, -0.5px); }
  50%      { transform: translate(-0.5px, 0.5px); }
  75%      { transform: translate(0.5px, 0.5px); }
}
.char-bit {
  animation: char-jitter 2.4s ease-in-out infinite;
  display: inline-block;
  will-change: transform;
}
.char-blank { display: inline-block; }
```

Zero JS. Every cell starts at a different phase (via inline `animationDelay`), so the sprite always has subtle motion.

### b) Glitch flip

Implemented in `GlitchOverlay` (above). CSS styling:

```css
.glitch-overlay { position: absolute; inset: 0; pointer-events: none; }
.glitch-char {
  position: absolute;
  color: #ff5555;
  text-shadow: 1px 0 #00ff88, -1px 0 #5555ff;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.2;
  text-align: center;
}
```

### c) Status pulse

CSS class added via `data-status` attribute selector. Stacks with idle jitter via the comma in the `animation` shorthand.

```css
@keyframes status-pulse-vuln {
  0%, 100% { color: var(--accent); }
  50%      { color: #ff66aa; }
}
@keyframes status-pulse-weak {
  0%, 100% { color: var(--accent); }
  50%      { color: #888; }
}
.sprite-wrapper[data-status~="vulnerable"] .char-bit {
  animation: char-jitter 2.4s ease-in-out infinite, status-pulse-vuln 1.6s ease-in-out infinite;
}
.sprite-wrapper[data-status~="weak"] .char-bit {
  animation: char-jitter 2.4s ease-in-out infinite, status-pulse-weak 1.6s ease-in-out infinite;
}
```

## Canvas integration (dissolve + burst)

### New FX events

```ts
// fxBus.ts — extend FXEvent
| { type: 'spriteDissolve'; spriteId: string }
| { type: 'spriteBurst'; fromId: string; toId: string };
```

### `visibleCells` helper

```ts
// src/render/spriteCells.ts
export interface VisibleCell { row: number; col: number; ch: '0' | '1'; }

export function visibleCells(sprite: Sprite, state: SpriteState, frameIdx: number): VisibleCell[] {
  const frame = sprite.frames[state][frameIdx] ?? sprite.frames[state][0]!;
  const out: VisibleCell[] = [];
  for (let r = 0; r < frame.length; r++) {
    const row = frame[r]!;
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '0' || ch === '1') out.push({ row: r, col: c, ch });
    }
  }
  return out;
}
```

### New spawners in `effects.ts`

```ts
export function spawnDissolve(pool: ParticlePool, sprite: Sprite, state: SpriteState, frameIdx: number): void {
  for (const { row, col, ch } of visibleCells(sprite, state, frameIdx)) {
    const px = getCellPx(sprite.id, col, row);
    if (!px) continue;
    pool.spawn({
      x: px.x, y: px.y,
      vx: (Math.random() - 0.5) * 80,
      vy: -30 - Math.random() * 60,
      life: 1200 + Math.random() * 400,
      kind: 'bit',
      text: ch,
    });
  }
}

export function spawnAttackBurst(pool: ParticlePool, fromSprite: Sprite, fromState: SpriteState, fromFrameIdx: number, toSpriteId: string): void {
  const target = getCoords(toSpriteId);
  if (!target) return;
  const targetCenter = {
    x: target.origin.x + (target.cols * target.cellSize.w) / 2,
    y: target.origin.y + (target.rows * target.cellSize.h) / 2,
  };
  const threshold = Math.floor(fromSprite.size.cols * 0.7);
  for (const { row, col, ch } of visibleCells(fromSprite, fromState, fromFrameIdx)) {
    if (col < threshold) continue;
    const px = getCellPx(fromSprite.id, col, row);
    if (!px) continue;
    const dx = targetCenter.x - px.x;
    const dy = targetCenter.y - px.y;
    const dist = Math.hypot(dx, dy);
    const speed = dist / 0.45;
    pool.spawn({
      x: px.x, y: px.y,
      vx: (dx / dist) * speed + (Math.random() - 0.5) * 30,
      vy: (dy / dist) * speed + (Math.random() - 0.5) * 30,
      life: 500,
      kind: 'bit',
      text: ch,
    });
  }
}
```

70% front-edge threshold keeps the warrior mostly intact between attacks; only the rightmost cells fly toward the enemy.

### FXCanvas + sprite lookup

```ts
// src/content/sprites/index.ts
import { warrior } from './warrior';
import { bug } from './bug';
import { bosses } from './bosses';

export const SPRITES_BY_ID: Record<string, Sprite> = {
  warrior,
  bug,
  ...bosses,
};
```

`FXCanvas.tsx` `switch (e.type)` gains two cases that look up the sprite via `SPRITES_BY_ID` and call the matching spawner.

### Synchronization with the `die` animation

The Framer Motion `die` variant fades the DOM sprite over 1.0s. `spriteDissolve` is emitted at the same instant, so canvas particles spawn at the sprite's still-visible position and fall while the DOM fades. The two layers visually merge into one effect.

## Battle store wiring (`battleStore.ts`)

```ts
function emitFxAfterPlayerCard(before: CombatState, after: CombatState): void {
  if (after.enemy.hp < before.enemy.hp) {
    fxBus.emit({ type: 'damage', spriteId: enemySpriteId(before.enemy.id), amount: before.enemy.hp - after.enemy.hp });
    fxBus.emit({ type: 'spriteBurst', fromId: 'warrior', toId: enemySpriteId(before.enemy.id) });  // NEW
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'attack' });
  }
  if (after.phase === 'won') {
    fxBus.emit({ type: 'spriteState', spriteId: enemySpriteId(before.enemy.id), state: 'die' });
    fxBus.emit({ type: 'spriteDissolve', spriteId: enemySpriteId(before.enemy.id) });  // NEW
    fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 400 });
  }
}

function emitFxAfterEnemyTurn(before: CombatState, after: CombatState): void {
  // ... existing damage/hurt/shake emissions
  if (after.phase === 'lost') {
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'die' });
    fxBus.emit({ type: 'spriteDissolve', spriteId: 'warrior' });  // NEW
  }
}
```

## BattleScreen wiring

- Pass `attackDirection="right"` to the warrior `<PreSprite>`, `"left"` to the enemy.
- Pass `statuses={state.player.statuses}` to the warrior, `statuses={state.enemy.statuses}` to the enemy. Both refresh automatically when the combat state changes.

No other changes — the new wrapper, char grid, and overlays are transparent to the screen.

## App-level wiring

```tsx
// src/App.tsx
return (
  <ViewportGate>
    <MotionConfig reducedMotion="user">
      <CellSizeProvider>
        <AnimatePresence mode="wait">
          {/* existing screens */}
        </AnimatePresence>
      </CellSizeProvider>
    </MotionConfig>
  </ViewportGate>
);
```

`MotionConfig reducedMotion="user"` makes Framer Motion automatically zero out animation durations when the user has `prefers-reduced-motion: reduce`. Accessibility win for free.

## Testing strategy

### Unit-tested (Vitest)

| Module | What we verify |
|---|---|
| `spriteCells.ts` `visibleCells` | Returns only `'0'`/`'1'` cells; preserves row/col coords; deterministic |
| `spriteMotion.ts` `buildSpriteVariants` | All 4 states present; `attackDirection` flips the `lungeX` sign; pure |
| `effects.ts` `spawnDissolve` | One particle per visible cell at correct pixel coords; no-op when sprite has no coords |
| `effects.ts` `spawnAttackBurst` | Only front-edge cells (col >= 70%); aimed at target center; no-op when missing coords |

### Smoke-tested (Vitest + @testing-library/react)

| Component | What we verify |
|---|---|
| `CharGrid` | Renders `cols × rows` spans with `data-row`/`data-col`; bit cells get `char-bit`, blanks get `char-blank` |
| `GlitchOverlay` | Spawns flips during hurt/attack; cleans up RAF on unmount (no leak) |
| `CellSizeProvider` | Provides non-null cell size; `useCellSize` throws when used outside provider |
| `PreSprite` (existing) | Updated for new DOM shape: motion.div wrapper + child grid + `data-state`/`data-status` |

### Not tested

- Visual fidelity of animations themselves — manual playtest.
- Framer Motion timing (library-side concern).
- Per-cell jitter (pure CSS).

### Updated existing tests

- `tests/render/PreSprite.test.tsx` — assert new DOM shape; coords publication still tested.
- `tests/render/effects.test.ts` — add dissolve + burst tests.
- `tests/store/battleStore.test.ts` — add assertions that `spriteBurst` fires on hits and `spriteDissolve` on kills.

### Estimated test delta

+12 tests; project total ~134.

## Performance considerations

- All sprite-level animations use GPU-compositable properties (`transform`, `opacity`).
- Idle jitter is pure CSS — runs on the compositor, no React or JS involvement.
- `GlitchOverlay` re-renders once per RAF tick (~60Hz) but only during hurt/attack (rare, brief). React reconciliation of ≤24 absolutely-positioned spans is cheap.
- Status pulse stacks two CSS animations; the `nth-child` ripple from Section 4 was simplified to avoid a 100-line CSS block. Both options remain available if a future tweak needs a true wave effect.
- Dissolve and burst particles ride the existing canvas pool — no new render loop. Pool capacity 300 (from Plan 2) accommodates worst case: ~160-cell boss dissolving + ~30 cells from a burst + ~50 other particles.

## Risks & mitigations

1. **CharGrid DOM count.** A 16×10 boss = 160 spans per sprite, up to 2 sprites visible = 320 spans plus the warrior's 96 = ~416 active. CSS animations on this many elements are still cheap (verified by browser perf budget), but if a profile flags it, the fallback is a `data-jitter="off"` toggle on the wrapper that disables `animation` via CSS.
2. **Glitch overlay positioning drift.** Absolute positioning uses `cellSize × (row, col)`. If the cell size changes (font load, resize), existing flips look wrong for ~120ms until they expire. Acceptable — the user almost never resizes mid-battle.
3. **Reduced-motion bypass.** The CSS `char-jitter` animation does NOT respect `prefers-reduced-motion` automatically. Add `@media (prefers-reduced-motion: reduce) { .char-bit { animation: none; } }` to `sprite.css` to fix.
4. **CellSizeProvider missing.** Forgetting to mount the provider crashes `useCellSize`. Mitigated by the explicit error message; build will not crash but the screen will show an error boundary.

## Out of scope

- Per-world themed bug sprites (still deferred from Plan 4).
- Card-draw / discard layout animations (deferred from Plan 5).
- Binary rain background.
- Particle pool growth beyond 300 (current cap holds for the worst case above).
