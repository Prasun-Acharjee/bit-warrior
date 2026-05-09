# Bit Warrior — Design Spec

**Date:** 2026-05-09
**Status:** Draft for review

## Overview

Bit Warrior is a single-player, browser-based, turn-based deckbuilding RPG. The player controls a warrior rendered as ASCII art composed of `0` and `1` characters and battles "AI bug" enemies through a linear campaign of 5 themed worlds. The visual identity is text — sprites, particles, projectiles, and UI ornaments are all `0`/`1` characters drawn in a monospace font.

Built with React 18 + TypeScript on Vite. The text layout engine is [@chenglou/pretext](https://github.com/chenglou/pretext) (fast, no-reflow text measurement). Combat is Slay-the-Spire-style: energy per turn, draw a hand of cards, play to spend energy, end turn. Three core statuses: BLOCK, VULNERABLE, WEAK.

## Goals

- A complete, shippable mini-campaign (~5 hours of play) that demonstrates pretext-driven text rendering as a game medium.
- A clean engine/UI separation that makes adding cards, enemies, and worlds a content change, not a code change.
- Smooth 60fps animation of frame-based ASCII sprites + particle effects without React reconciliation overhead.
- Persistent saves so a campaign survives page reloads.

## Non-goals (v1)

- Mobile / touch support — desktop only, min viewport 960px wide.
- Multiple character classes.
- Roguelike randomization or permadeath; this is a linear campaign.
- Card upgrade system (no rest sites in the chosen between-battle flow).
- Online features (leaderboards, multiplayer, accounts).
- Achievements beyond a `bossesDefeated` codex.

## Game design summary

### Format

Turn-based deckbuilder. Each turn the player has 3 energy and a 5-card hand drawn from a shuffled deck. Cards cost energy. Unspent energy does not carry over. End-of-turn discards remaining hand. Block resets to 0 between turns.

### Progression

Five themed worlds, played in linear order. Each world has 2 normal battles + 1 boss = 15 battles total.

| # | World | Theme |
|---|---|---|
| 1 | Memory Sector | Faded `0`s drifting across screen |
| 2 | Logic Gates | Hard-edged binary lattice |
| 3 | Cache Layer | Fast bit-streams, scrolling background |
| 4 | Stack/Heap | Towering `1`s, garbage-collection particles |
| 5 | Kernel Core | Glitch effects, red alert palette |

After each battle: pick 1 of 3 reward cards (drawn from the world's drop pool, weighted by rarity), then choose **heal 30% maxHP** or **remove a starter card** (a single copy of BIT FLIP or SHIELD WALL — CORRUPTION cannot be removed). The purge thins the deck so unlocked cards see play more often.

Player HP carries across battles. Death = run over, return to title.

### Combat mechanics

- **Energy** per turn: 3 (resets at start of player turn).
- **Hand size**: 5 cards drawn at start of each player turn. Reshuffles discard back into draw pile when empty.
- **Statuses (3 total):**
  - `BLOCK` — temp shield consumed before HP, expires at start of next turn.
  - `VULNERABLE` — incoming damage ×1.5 while stacks > 0; ticks down 1 per owner's turn end.
  - `WEAK` — outgoing damage ×0.75 while stacks > 0; ticks down 1 per owner's turn end.
- **Damage formula:** `final = base × (attackerWeak ? 0.75 : 1) × (targetVuln ? 1.5 : 1)` — applied to BLOCK first, then HP.
- **Enemy intents are telegraphed** — the player sees what the enemy will do next turn before acting.

## Architecture

### Layered design

```
React UI Layer (DOM)
  • Title, map, reward, HUD, cards, static sprites
Canvas FX Overlay
  • Particles, damage numbers, screen shake
Game State (Zustand — two stores)
  • runStore: campaign progress, deck, persisted
  • battleStore: combat state, ephemeral
Engine helpers (pure)
  • combat reducer, statuses, deck zones, save/load, enemy AI
```

The combat reducer is a pure function `(state, action) => newState`. All randomness is injected via a seeded `Random` interface so combat is deterministic and unit-testable. Stores own orchestration (calling reducer, emitting FX events, triggering animations).

### Stack

- Vite + React 18 + TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)
- Zustand for state (`runStore` campaign-level, `battleStore` combat-only)
- `@chenglou/pretext` for text layout (DOM sprites + canvas coord bridge)
- `framer-motion` for React-side animations (cards, transitions, HUD tweens, hurt flash)
- Web Audio API for generated SFX; `<audio>` element for music loop
- Vitest for engine unit tests; Playwright optional for one smoke test

### Project structure

```
bit-warrior/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── audio/
│       ├── battle-loop.ogg
│       └── boss-loop.ogg
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── store/
│   │   ├── runStore.ts
│   │   └── battleStore.ts
│   ├── engine/
│   │   ├── combat.ts
│   │   ├── statuses.ts
│   │   ├── deck.ts
│   │   ├── enemyAI.ts
│   │   ├── save.ts
│   │   ├── random.ts          # seeded RNG interface
│   │   └── types.ts
│   ├── content/
│   │   ├── cards.ts
│   │   ├── enemies.ts
│   │   ├── worlds.ts
│   │   └── sprites/
│   │       ├── warrior.ts
│   │       ├── bugs.ts
│   │       └── effects.ts
│   ├── render/
│   │   ├── PreSprite.tsx
│   │   ├── FXCanvas.tsx
│   │   ├── particles.ts
│   │   ├── coords.ts
│   │   └── fxBus.ts
│   ├── ui/
│   │   ├── TitleScreen.tsx
│   │   ├── MapScreen.tsx
│   │   ├── BattleScreen.tsx
│   │   ├── RewardScreen.tsx
│   │   ├── GameOverScreen.tsx
│   │   ├── Card.tsx
│   │   ├── Hand.tsx
│   │   ├── HUD.tsx
│   │   └── transitions.ts
│   ├── audio/
│   │   └── audio.ts
│   └── styles/
│       └── global.css
├── tests/
│   └── engine/
└── docs/superpowers/specs/
    └── 2026-05-09-bit-warrior-design.md
```

## Data model

### Cards

```ts
export type CardId = string;
export type Rarity = 'common' | 'uncommon' | 'rare';
export type CardType = 'attack' | 'skill' | 'power';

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
  cost: number | 'X';            // 'X' = spend all energy
  type: CardType;
  rarity: Rarity;
  exhaust?: boolean;
  effects: Effect[];
}
```

Effects are **declarative** — descriptions can be auto-generated, balance is JSON-y values, and unit tests don't deal with closures.

### Statuses

```ts
export type StatusKind = 'block' | 'vulnerable' | 'weak';

export interface StatusInstance {
  kind: StatusKind;
  stacks: number;                // BLOCK = shield amount; VULN/WEAK = turns remaining
}
```

### Enemies

```ts
export type EnemyId = string;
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
```

### Combat state (ephemeral)

```ts
export interface CombatState {
  turn: number;
  phase: 'playerTurn' | 'enemyTurn' | 'won' | 'lost';

  player: {
    hp: number;
    maxHp: number;
    energy: number;
    energyMax: number;           // 3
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

  log: CombatLogEntry[];
}

export interface CombatLogEntry {
  turn: number;
  actor: 'player' | 'enemy';
  text: string;
}
```

### Run state (persisted)

```ts
export interface RunState {
  schemaVersion: 1;
  worldIndex: number;
  battleIndex: number;
  player: { hp: number; maxHp: number };
  deck: CardId[];
  unlockedCards: CardId[];
}
```

### Save data (localStorage key `bit-warrior:save`)

```ts
export interface SaveData {
  schemaVersion: 1;
  run: RunState | null;
  meta: {
    bossesDefeated: EnemyId[];
    audioEnabled: boolean;
    musicVolume: number;          // 0..1
    sfxVolume: number;
    tutorialSeen: boolean;
  };
}
```

## Combat loop

### Battle setup

`battleStore.startBattle(enemyId, runState)`:
1. Copy player HP/maxHP from run state.
2. Shuffle `runState.deck` into `drawPile`.
3. Initialize energy = 3, empty hand/discard/exhaust.
4. Roll enemy's first intent (weighted, respecting `maxConsecutive`).
5. Set `phase = 'playerTurn'`.
6. Draw opening 5-card hand (animated).

### Player turn

1. Player clicks a card in hand.
2. `canPlayCard(card, state)` — checks energy and any preconditions.
3. `playCard(card)`:
   - Spend energy.
   - Move card to discard pile (or exhaust if `exhaust: true`).
   - For each effect: apply via reducer, emit FX event, append log entry.
   - Check `enemy.hp ≤ 0` → `phase = 'won'`.
4. Repeat until energy = 0, no playable cards, or player ends turn.
5. `endPlayerTurn()`:
   - Tick VULN/WEAK on player.
   - Discard remaining hand.
   - `phase = 'enemyTurn'`.

### Enemy turn

1. `resolveEnemyIntent(state.enemy.nextIntent)`:
   - `attack`: damage = base × WEAK × VULN; consume player BLOCK first; trigger hurt-flash + screen shake FX.
   - `block`: add to enemy BLOCK stacks.
   - `buff` / `debuff`: apply status accordingly.
   - Append log entry.
2. Check `player.hp ≤ 0` → `phase = 'lost'`.
3. `endEnemyTurn()`:
   - Tick VULN/WEAK on enemy.
   - Reset player BLOCK to 0 (Spire convention).
   - Reset player energy to energyMax.
   - Pick next intent.
   - Draw new 5-card hand (reshuffle if needed).
   - `turn += 1`, `phase = 'playerTurn'`.

### Damage resolution order

```
finalDamage = baseDamage
  × (attacker.weak > 0 ? 0.75 : 1)
  × (target.vulnerable > 0 ? 1.5 : 1)
toHp = max(0, finalDamage - target.block)
target.block = max(0, target.block - finalDamage)
target.hp -= toHp
```

Self-damage (cards with `target: 'self'`) bypasses WEAK and VULNERABLE — it's flat HP loss, not an attack. Block still absorbs it (you can shield your own self-damage).

### Win / loss flow

```
'won':
  → RewardScreen (pick 1 of 3 cards + heal/purge choice)
  → runStore.applyReward + writeSave()
  → advance battleIndex (or worldIndex if boss)
  → MapScreen → next battle

'lost':
  → GameOverScreen (stats summary)
  → runStore.clearRun() + writeSave()
  → TitleScreen
```

### Screen flow

```
TitleScreen → MapScreen → BattleScreen → RewardScreen → MapScreen
                              ↓
                         GameOverScreen → TitleScreen
```

After Boss 5 cleared: VictoryScreen → TitleScreen (run cleared, codex updated).

## Rendering pipeline

### Sprite storage

Each sprite is a set of frames; each frame is `string[]` (one row per line). Only `0`, `1`, and space characters; spaces are transparent.

```ts
export const warrior = {
  id: 'warrior',
  size: { cols: 12, rows: 8 },
  frames: {
    idle:   [ /* ~4 frames */ ],
    attack: [ /* ~3 frames */ ],
    hurt:   [ /* ~2 frames */ ],
    die:    [ /* ~4 frames */ ],
  },
  fps: { idle: 2, attack: 12, hurt: 8, die: 6 },
};
```

### `PreSprite` component

```tsx
<pre ref={ref} className="sprite" data-sprite-id={id} data-state={state}>
  {sprite.frames[state][frameIndex].join('\n')}
</pre>
```

- One `<pre>` per sprite (not per character) — minimal DOM, fast React.
- `useFrameLoop` advances frame index via `requestAnimationFrame` honoring per-state `fps`.
- `useMeasureWithPretext` runs `prepare()` once on mount and on resize, then `layout()` to compute pixel positions, writing them to a shared coords map.

### Shared coordinate system (`coords.ts`)

The canvas overlay needs character-grid pixel positions to spawn particles correctly. Pretext's `layout()` returns line widths/heights using the actual rendered font, giving us a stable `cellSize` for our monospace grid.

```ts
export interface SpriteCoords {
  origin: { x: number; y: number };
  cellSize: { w: number; h: number };
  cols: number;
  rows: number;
}
const map = new Map<string, SpriteCoords>();
export function setCoords(id: string, c: SpriteCoords): void;
export function getCellPx(id: string, col: number, row: number): { x: number; y: number };
export function getCenterPx(id: string): { x: number; y: number };
```

### Canvas FX overlay (`FXCanvas`)

A full-battle-area `<canvas>` positioned `absolute` with `pointer-events: none`. Owns:
- Particle system (struct-of-arrays pool, no per-particle allocation in hot loop).
- Damage numbers, bit-stream projectiles, XOR rings.
- Screen-shake CSS transform (driven from canvas as single source of truth).

All particles are rendered as `0`/`1` characters via `ctx.fillText()` for visual coherence.

### FX bus contract

```ts
export type FXEvent =
  | { type: 'damage'; spriteId: string; amount: number; isCrit?: boolean }
  | { type: 'bitStream'; from: string; to: string; chars: '0' | '1' | 'mixed' }
  | { type: 'xorBlast'; spriteId: string }
  | { type: 'screenShake'; intensity: number; durationMs: number }
  | { type: 'spriteState'; spriteId: string; state: 'idle' | 'attack' | 'hurt' | 'die' };
```

The pure combat reducer does **not** import the FX bus. The store calls both the reducer and `fxBus.emit(...)` after card resolution. Engine stays deterministic; orchestration owns side effects.

### Frame timing

| Animation | Driver |
|---|---|
| Sprite idle bob | `PreSprite` RAF loop |
| Attack/hurt/die frame swap | `spriteState` event from store; auto-returns to idle |
| Card hover/draw/play/discard | Framer Motion |
| HP/energy number tweens | Framer Motion `animate` |
| Screen shake | CSS transform triggered by canvas |
| Particles, damage numbers | `FXCanvas` RAF loop |

React reconciliation runs only on game events. The canvas absorbs all per-frame work.

## Content

### Starting deck (10 cards)

| Count | Card | Cost | Effect |
|---|---|---|---|
| 5× | BIT FLIP | 1 | Deal 6 damage |
| 4× | SHIELD WALL | 1 | Gain 5 block |
| 1× | CORRUPTION | 2 | Deal 8 damage, apply 2 VULNERABLE |

### Unlockable cards (10 — 2 per world)

| World | Card | Cost | Effect | Rarity |
|---|---|---|---|---|
| 1 | MEMORY LEAK | 1 | Apply 3 WEAK to enemy | common |
| 1 | CACHE HIT | 0 | Draw 2 cards. Exhaust. | uncommon |
| 2 | XOR BLAST | 2 | Deal 4 damage to enemy + 2 to self | common |
| 2 | AND GATE | 1 | If you have block, deal 4 damage. Gain 4 block. | uncommon |
| 3 | OVERCLOCK | 0 | Gain 2 energy. Exhaust. | rare |
| 3 | PARITY CHECK | 1 | Gain 3 block. Draw 1. | common |
| 4 | RECURSIVE CALL | 2 | Deal 3 damage 3 times | uncommon |
| 4 | BUFFER | 1 | Gain 8 block. Apply 1 WEAK. | uncommon |
| 5 | KERNEL PANIC | X | Deal (X × 5) damage to all. Exhaust. | rare |
| 5 | STACK OVERFLOW | 3 | Deal damage = discard pile size × 2. Exhaust. | rare |

All cards expressible with the existing `Effect[]` types — no special-case code.

### Reward pools

After each battle, 3 cards offered, weighted by rarity:
- Normal battle: 60% common, 30% uncommon, 10% rare.
- Boss battle: 30% common, 50% uncommon, 20% rare.
- Pool for world N = unlockable cards from worlds 1..N.

### Enemy roster

#### Normal bugs (5 archetypes)

| Bug | HP | Move pattern |
|---|---|---|
| NULL_PTR | 18–22 | Alternates: attack 6 / block 5 |
| OFF_BY_ONE | 16–20 | 70% attack 4, 30% apply 1 VULN |
| RACE_COND | 22–26 | Two attacks per turn (3 dmg each) |
| CACHE_MISS | 14–18 | High variance: 50% attack 8, 50% attack 2 |
| DANGLING_REF | 24–28 | Attack 5; every 3rd turn applies WEAK 2 |

#### Bosses (5)

| Boss | HP | Signature mechanic |
|---|---|---|
| SEGFAULT (W1) | 70 | Telegraphed big hits (12 dmg every other turn), heavy-block windows between |
| DEADLOCK (W2) | 95 | Splits BLOCK and ATTACK turns; pacing puzzle |
| HEAP_CORRUPT (W3) | 110 | Applies VULN frequently; favors BLOCK-heavy play |
| STACK_SMASH (W4) | 140 | Hidden strength counter: attacks grow +2/turn — DPS race |
| KERNEL_OOPS (W5) | 200 | Multi-phase: at 50% HP changes intent set, gains "panic" mode |

STRENGTH-style scaling (STACK_SMASH) is implemented as a per-enemy hidden counter, not a new status type.

### Tutorial

First fight (NULL_PTR in W1) shows scripted hint overlays:
1. "Click a card to play it. Cost shown in top-left."
2. "End your turn when you can't (or won't) play more."
3. "Watch the enemy's intent — that's what they'll do next turn."

`meta.tutorialSeen` persists across runs.

## Audio

### SFX (Web Audio, no asset files)

```ts
class AudioManager {
  private ctx: AudioContext | null = null;  // lazy-init on first user gesture
  private musicEl: HTMLAudioElement | null = null;
  playSfx(kind: SfxKind): void;             // OscillatorNode → GainNode → destination
  playMusic(track: 'battle' | 'boss'): void; // crossfade via GainNode
}
export const audio = new AudioManager();
```

10 SFX presets (frequency, oscillator type, envelope, duration). ~100 lines total. Mute & volume persist in `meta`. Lazy init because browsers block `AudioContext` until first user gesture.

| Event | Sound |
|---|---|
| Card hover | soft tick |
| Card play | per-type bleep (attack / skill / power) |
| Damage to player | low thud |
| Damage to enemy | high blip |
| Block gained | metallic ping |
| Status applied | descending arpeggio |
| Battle won | rising chord |
| Battle lost | descending tone |

### Music

Two looping `.ogg` files in `public/audio/` — `battle-loop.ogg`, `boss-loop.ogg`. Sourced from CC0 sites (freesound.org / opengameart.org) at content-finalization time.

## Persistence

**Storage:** single localStorage key `bit-warrior:save`.

**Save triggers:**
- After each battle resolves (post-reward).
- After settings change.
- On `beforeunload` (final flush).

**Throttling:** writes go through `requestIdleCallback`, max 1/sec.

**Load on App mount:**
- Read key → parse → if `schemaVersion` matches, hydrate stores.
- On parse failure or version mismatch: archive bad save under `bit-warrior:save:corrupt:<timestamp>` and start fresh. Don't crash.

**Reset run:** clear `run` only, preserve `meta` (bossesDefeated, settings).

```ts
export function loadSave(): SaveData | null;
export function writeSave(data: SaveData): void;
export function migrateSave(raw: unknown): SaveData;  // empty for v1
```

## Testing strategy

### Unit-tested with Vitest (engine — 80% of testable surface)

| Module | What we verify |
|---|---|
| `engine/combat.ts` | Damage formula honors WEAK × VULN × BLOCK order; AoE; status interactions |
| `engine/statuses.ts` | Tick-down timing; BLOCK reset between turns |
| `engine/deck.ts` | Seeded shuffle determinism; reshuffle on empty draw; exhaust separation |
| `engine/enemyAI.ts` | Weighted picks respect `maxConsecutive`; deterministic with seeded RNG |
| `engine/save.ts` | Round-trip; bad JSON archived; version mismatch handled |

### Lightly tested (smoke only)
- `battleStore` orchestration: card play → reducer → fxBus emits.
- `runStore` reward application.

### Not unit-tested
- React components, Framer Motion animations, canvas particles, audio. Manual playtest is the right tool.

### Optional Playwright smoke test
Boots app, starts run, plays through tutorial battle, asserts win screen. Catches catastrophic regressions.

### Determinism
All randomness uses a `Random` interface. Production: `Math.random`. Tests: seeded mulberry32 PRNG.

## Build & dev

```jsonc
// package.json scripts
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "typecheck": "tsc -b --noEmit"
  }
}
```

### Vite config

- `base: './'` — runs as static site anywhere.
- `optimizeDeps.include: ['@chenglou/pretext']` — pre-bundle pretext for fast HMR.
- Font: **JetBrains Mono** (Google Fonts CDN). Gate first render on `document.fonts.ready` so initial pretext measurements don't snap to fallback metrics.

### TypeScript

Strict mode, plus:
- `noUncheckedIndexedAccess: true` — catches the deck-slot bugs the game is *about*.
- `exactOptionalPropertyTypes: true`.

### Performance budget

- Battle scene targets steady 60fps with ≤200 active particles.
- React re-renders only on game events.
- Bundle: <250KB gzipped.

## Risks

1. **Pretext font measurement timing.** Rendering before the font loads gives wrong `cellSize`; canvas particles land in the wrong place.
   *Mitigation:* gate first render on `document.fonts.ready`; re-measure on resize.

2. **Browser audio policy.** `AudioContext` won't play before a user gesture.
   *Mitigation:* `audio.start()` on title-screen click.

3. **localStorage quota.** Theoretical given save sizes, but `writeSave` should `try/catch` quota errors gracefully.

4. **ASCII legibility at small viewports.** Below 960px width the UI compresses unusably.
   *Mitigation:* show a "desktop only" notice below the threshold.

## Open implementation choices (deferred to writing-plans)

- Exact monospace font fallback chain.
- Number of frames per sprite state (≥2 per state minimum).
- Specific SFX preset values (tuned in implementation).
- Sourced `.ogg` music tracks (CC0 selection).
- ASCII art content for warrior/bug sprites — drawn during implementation.
