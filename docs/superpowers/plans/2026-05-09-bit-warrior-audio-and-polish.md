# Bit Warrior — Plan 5: Audio + Polish

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship audio (SFX + ambient music) and final polish (settings UI, min-viewport gate). After Plan 5 the game is feature-complete: title → tutorial → 5-world campaign with full sprite animation, particle effects, screen shake, generated SFX, and looping music, with mute/volume controls that persist between sessions.

**Architecture:** Single `AudioManager` class owns the `AudioContext` (lazy-initialized on the first user gesture so browsers don't block it). SFX are short procedurally-generated tones (oscillator + envelope); music is a looping ambient drone built from the same primitives — no asset files needed. The manager subscribes to `fxBus` and translates events into sound. Volume + mute live in `meta` and the manager reads them on each call.

**Tech Stack:** Web Audio API (built into the browser). No new deps.

---

## File structure created/modified by this plan

```
src/
├── audio/
│   ├── AudioManager.ts          # NEW: Web Audio context + SFX + music
│   ├── sfxPresets.ts            # NEW: 10 generated SFX preset definitions
│   ├── musicLoop.ts             # NEW: ambient drone generator
│   └── audio.ts                 # NEW: singleton export + fxBus subscription
├── ui/
│   ├── SettingsPanel.tsx        # NEW: mute toggle + volume sliders
│   ├── ViewportGate.tsx         # NEW: warning below 960px width
│   ├── TitleScreen.tsx          # MODIFY: open settings, call audio.start() on first click
│   ├── BattleScreen.tsx         # MODIFY: tell audio which track to play (battle/boss)
│   └── ...
├── App.tsx                      # MODIFY: wrap in <ViewportGate>; mount audio subscription
└── styles/
    └── ui.css                   # MODIFY: settings + viewport-gate styles

tests/
└── audio/
    └── sfxPresets.test.ts       # NEW: shape/coverage test for presets
```

**File responsibilities:**

- `AudioManager.ts` — singleton class. Methods: `start()` (lazy init), `playSfx(kind)`, `playMusic(track)`, `stopMusic()`, `setMuted(boolean)`, `setSfxVolume(0..1)`, `setMusicVolume(0..1)`. Uses `OscillatorNode` + `GainNode` for SFX and a longer `OscillatorNode` loop for music.
- `sfxPresets.ts` — `Record<SfxKind, SfxPreset>` where `SfxPreset = { frequency: number; type: OscillatorType; durationMs: number; gain: number; sweep?: number }`. Pure data.
- `musicLoop.ts` — `createBattleMusic(ctx, masterGain)` and `createBossMusic(ctx, masterGain)` — each returns a `start()` and `stop()` pair. Implemented as a few detuned sine oscillators with slow LFO modulation.
- `audio.ts` — instantiates and exports the singleton; subscribes to `fxBus` to translate events into SFX kinds + music transitions; reads volume settings from `useRunStore.getState().meta` and reacts to changes via `useRunStore.subscribe`.
- `SettingsPanel.tsx` — small modal-ish panel; reads/writes `meta` via `setMeta`. Used from TitleScreen via a "Settings" button.
- `ViewportGate.tsx` — listens to `window.innerWidth`; when below 960px, replaces children with a "desktop only" message.

Why this split: the audio module is isolated; React UI never imports Web Audio. The fxBus subscription is the only bridge.

---

## Conventions

- All commands run from `C:\Users\Prasun\Desktop\claudeCode`.
- npm via `& "C:\Program Files\nodejs\npm.cmd"` or `export PATH="/c/Program Files/nodejs:$PATH"`.
- TDD where useful (SFX preset data shape, settings actions); manual playtest for audio quality.
- Each task ends with a commit.

---

## Task 1: AudioManager + SFX presets

**Files:**
- Create: `src/audio/sfxPresets.ts`
- Create: `src/audio/AudioManager.ts`
- Create: `tests/audio/sfxPresets.test.ts`

- [ ] **Step 1: Write `tests/audio/sfxPresets.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { sfxPresets, type SfxKind } from '../../src/audio/sfxPresets';

const REQUIRED: SfxKind[] = [
  'cardHover',
  'cardPlayAttack',
  'cardPlaySkill',
  'cardPlayPower',
  'enemyHit',
  'playerHit',
  'block',
  'statusApply',
  'battleWon',
  'battleLost',
];

describe('sfxPresets', () => {
  it('exports a preset for every required SfxKind', () => {
    for (const kind of REQUIRED) {
      expect(sfxPresets[kind], `missing preset: ${kind}`).toBeDefined();
    }
  });

  it('every preset has positive frequency, duration, and gain', () => {
    for (const kind of Object.keys(sfxPresets) as SfxKind[]) {
      const p = sfxPresets[kind];
      expect(p.frequency).toBeGreaterThan(0);
      expect(p.durationMs).toBeGreaterThan(0);
      expect(p.gain).toBeGreaterThan(0);
      expect(p.gain).toBeLessThanOrEqual(1);
    }
  });
});
```

- [ ] **Step 2: Run, see it fail**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/audio/sfxPresets.test.ts
```

Expected: module not found.

- [ ] **Step 3: Implement `src/audio/sfxPresets.ts`**

```ts
// src/audio/sfxPresets.ts

export type SfxKind =
  | 'cardHover'
  | 'cardPlayAttack'
  | 'cardPlaySkill'
  | 'cardPlayPower'
  | 'enemyHit'
  | 'playerHit'
  | 'block'
  | 'statusApply'
  | 'battleWon'
  | 'battleLost';

export interface SfxPreset {
  frequency: number;            // base frequency in Hz
  type: OscillatorType;         // 'sine' | 'square' | 'sawtooth' | 'triangle'
  durationMs: number;
  gain: number;                 // 0..1
  /** Optional pitch sweep: target frequency to reach by end of envelope. */
  sweep?: number;
}

export const sfxPresets: Record<SfxKind, SfxPreset> = {
  cardHover:       { frequency: 880,  type: 'sine',     durationMs: 60,  gain: 0.05 },
  cardPlayAttack:  { frequency: 220,  type: 'square',   durationMs: 120, gain: 0.18, sweep: 110 },
  cardPlaySkill:   { frequency: 440,  type: 'triangle', durationMs: 140, gain: 0.16, sweep: 660 },
  cardPlayPower:   { frequency: 330,  type: 'sawtooth', durationMs: 200, gain: 0.18, sweep: 110 },
  enemyHit:        { frequency: 660,  type: 'square',   durationMs: 90,  gain: 0.22, sweep: 440 },
  playerHit:       { frequency: 110,  type: 'sawtooth', durationMs: 180, gain: 0.30, sweep: 55  },
  block:           { frequency: 880,  type: 'triangle', durationMs: 100, gain: 0.18, sweep: 1320 },
  statusApply:     { frequency: 660,  type: 'sine',     durationMs: 220, gain: 0.15, sweep: 220 },
  battleWon:       { frequency: 523,  type: 'triangle', durationMs: 600, gain: 0.25, sweep: 1047 },
  battleLost:      { frequency: 220,  type: 'sawtooth', durationMs: 800, gain: 0.30, sweep: 55  },
};
```

- [ ] **Step 4: Run, see it pass**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run -- tests/audio/sfxPresets.test.ts
```

Expected: 2 passed.

- [ ] **Step 5: Implement `src/audio/AudioManager.ts`**

```ts
// src/audio/AudioManager.ts
import { sfxPresets, type SfxKind } from './sfxPresets';

export type MusicTrack = 'battle' | 'boss';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private currentMusicStop: (() => void) | null = null;
  private currentTrack: MusicTrack | null = null;

  private muted = false;
  private sfxVolumeMul = 0.5;
  private musicVolumeMul = 0.3;

  /** Must be called from within a user gesture (browsers block AudioContext otherwise). */
  start(): void {
    if (this.ctx) return;
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolumeMul;
      this.musicGain.gain.value = this.muted ? 0 : this.musicVolumeMul;
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
    } catch {
      // Audio unavailable — game still plays in silence.
      this.ctx = null;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.sfxGain) this.sfxGain.gain.value = muted ? 0 : this.sfxVolumeMul;
    if (this.musicGain) this.musicGain.gain.value = muted ? 0 : this.musicVolumeMul;
  }

  setSfxVolume(v: number): void {
    this.sfxVolumeMul = Math.max(0, Math.min(1, v));
    if (this.sfxGain && !this.muted) this.sfxGain.gain.value = this.sfxVolumeMul;
  }

  setMusicVolume(v: number): void {
    this.musicVolumeMul = Math.max(0, Math.min(1, v));
    if (this.musicGain && !this.muted) this.musicGain.gain.value = this.musicVolumeMul;
  }

  playSfx(kind: SfxKind): void {
    if (!this.ctx || !this.sfxGain) return;
    const preset = sfxPresets[kind];
    if (!preset) return;

    const now = this.ctx.currentTime;
    const dur = preset.durationMs / 1000;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = preset.type;
    osc.frequency.setValueAtTime(preset.frequency, now);
    if (preset.sweep !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, preset.sweep), now + dur);
    }

    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(preset.gain, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playMusic(track: MusicTrack): void {
    if (!this.ctx || !this.musicGain) return;
    if (this.currentTrack === track) return;
    this.stopMusic();

    // Simple ambient drone: a few detuned oscillators feeding into a slow LFO-modulated gain.
    const ctx = this.ctx;
    const root = track === 'battle' ? 110 : 73.42; // A2 vs D2
    const intervals = track === 'battle' ? [1, 1.5, 2.0] : [1, 1.5, 1.78, 2.5];
    const oscs: OscillatorNode[] = [];
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const mix = ctx.createGain();

    mix.gain.value = 0.25;
    mix.connect(this.musicGain);

    lfo.frequency.value = track === 'battle' ? 0.13 : 0.21;
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain).connect(mix.gain);

    for (const ratio of intervals) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = root * ratio;
      osc.connect(mix);
      osc.start();
      oscs.push(osc);
    }
    lfo.start();

    this.currentTrack = track;
    this.currentMusicStop = (): void => {
      const stopAt = ctx.currentTime + 0.2;
      mix.gain.exponentialRampToValueAtTime(0.0001, stopAt);
      for (const o of oscs) o.stop(stopAt);
      lfo.stop(stopAt);
    };
  }

  stopMusic(): void {
    if (this.currentMusicStop) {
      this.currentMusicStop();
      this.currentMusicStop = null;
      this.currentTrack = null;
    }
  }
}
```

- [ ] **Step 6: Run full suite + typecheck**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
```

Expected: 122 tests pass (120 prior + 2 new); typecheck clean.

- [ ] **Step 7: Commit**

```bash
git add src/audio/sfxPresets.ts src/audio/AudioManager.ts tests/audio/sfxPresets.test.ts
git commit -m "$(cat <<'EOF'
feat(audio): AudioManager + 10 generated SFX presets

AudioManager owns the Web Audio context (lazy-init from user gesture
to satisfy browser autoplay policy) and exposes playSfx/playMusic/
mute/volume controls. Each SFX is an oscillator + gain envelope with
optional pitch sweep; music is a slow ambient drone built from
detuned sines with an LFO. No asset files required.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Audio singleton + fxBus subscription

**Files:**
- Create: `src/audio/audio.ts`
- Modify: `src/App.tsx` (mount the audio subscription)

- [ ] **Step 1: Create `src/audio/audio.ts`**

```ts
// src/audio/audio.ts
import { AudioManager } from './AudioManager';
import { fxBus, type FXEvent } from '../render/fxBus';
import { useRunStore } from '../store/runStore';
import { cards } from '../content/cards';
import type { SfxKind } from './sfxPresets';

export const audio = new AudioManager();

let subscribed = false;
let storeUnsub: (() => void) | null = null;
let busUnsub: (() => void) | null = null;

function applyMetaToAudio(): void {
  const meta = useRunStore.getState().meta;
  audio.setMuted(!meta.audioEnabled);
  audio.setSfxVolume(meta.sfxVolume);
  audio.setMusicVolume(meta.musicVolume);
}

function eventToSfx(e: FXEvent): SfxKind | null {
  switch (e.type) {
    case 'damage':
      return e.spriteId === 'warrior' ? 'playerHit' : 'enemyHit';
    case 'bitStream':
      return null; // visual-only
    case 'xorBlast':
      return 'battleWon'; // fires when enemy dies
    case 'screenShake':
      return null; // already covered by damage events
    case 'spriteState':
      if (e.state === 'die' && e.spriteId === 'warrior') return 'battleLost';
      return null;
  }
}

export function attachAudio(): () => void {
  if (subscribed) return () => { /* noop */ };
  subscribed = true;

  applyMetaToAudio();
  storeUnsub = useRunStore.subscribe(applyMetaToAudio);

  busUnsub = fxBus.subscribe(e => {
    const kind = eventToSfx(e);
    if (kind) audio.playSfx(kind);
  });

  return () => {
    storeUnsub?.();
    busUnsub?.();
    storeUnsub = null;
    busUnsub = null;
    subscribed = false;
  };
}

/** Convenience for UI: play SFX when a card is clicked. */
export function playCardSfx(cardId: string): void {
  const c = cards[cardId];
  if (!c) return;
  switch (c.type) {
    case 'attack': audio.playSfx('cardPlayAttack'); break;
    case 'skill':  audio.playSfx('cardPlaySkill');  break;
    case 'power':  audio.playSfx('cardPlayPower');  break;
  }
}
```

- [ ] **Step 2: Mount the subscription from `src/App.tsx`**

Add `useEffect` for attaching audio after `loadFromSave`:

```tsx
// src/App.tsx
import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useRunStore } from './store/runStore';
import { attachAudio } from './audio/audio';
// existing screen imports stay

export default function App() {
  const phase = useRunStore(s => s.phase);
  const loadFromSave = useRunStore(s => s.loadFromSave);

  useEffect(() => { loadFromSave(); }, [loadFromSave]);
  useEffect(() => attachAudio(), []);

  return (
    // ... existing AnimatePresence + screens
  );
}
```

(Keep the existing AnimatePresence JSX; just add the second useEffect.)

- [ ] **Step 3: Verify build**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
& "C:\Program Files\nodejs\npm.cmd" run test:run
```

Expected: 122 tests pass; clean.

- [ ] **Step 4: Commit**

```bash
git add src/audio/audio.ts src/App.tsx
git commit -m "$(cat <<'EOF'
feat(audio): wire fxBus → SFX dispatch and meta → mixer

audio.attachAudio() subscribes to fxBus (maps damage / spriteState
events to SFX presets) and to useRunStore (keeps the manager in
sync with meta.audioEnabled / sfxVolume / musicVolume). Mounted
once from App via useEffect. playCardSfx is exported for direct
UI use (cards trigger sound on click).

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Card-click SFX + music transitions

**Files:**
- Modify: `src/ui/Card.tsx`
- Modify: `src/ui/TitleScreen.tsx` (call `audio.start()` on click)
- Modify: `src/ui/BattleScreen.tsx` (play music on mount, stop on unmount)

- [ ] **Step 1: Update `src/ui/Card.tsx`**

Add card-click SFX. Import:

```ts
import { playCardSfx } from '../audio/audio';
```

In the `onClick` handler:

```tsx
onClick={() => {
  if (!canPlay) return;
  playCardSfx(card.id);
  onClick();
}}
```

- [ ] **Step 2: Update `src/ui/TitleScreen.tsx`**

Call `audio.start()` on any button click so the AudioContext is created inside the gesture:

```tsx
import { audio } from '../audio/audio';
```

Wrap the existing button handlers:

```tsx
const handleNew = (): void => { audio.start(); startNewRun(); };
const handleResume = (): void => { audio.start(); useRunStore.setState({ phase: 'onMap' }); };
```

Update the JSX to use `onClick={handleNew}` and `onClick={handleResume}`.

- [ ] **Step 3: Update `src/ui/BattleScreen.tsx`**

Mount music on entering battle:

```tsx
import { audio } from '../audio/audio';
import { worlds } from '../content/worlds';

// inside the component, derive isBoss based on current battle:
const isBoss = (() => {
  if (!run) return false;
  const w = worlds[run.worldIndex];
  return w?.battles[run.battleIndex]?.isBoss ?? false;
})();

useEffect(() => {
  audio.playMusic(isBoss ? 'boss' : 'battle');
  return () => audio.stopMusic();
}, [isBoss]);
```

- [ ] **Step 4: Verify build + tests**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
& "C:\Program Files\nodejs\npm.cmd" run test:run
```

Expected: clean; 122 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/ui/Card.tsx src/ui/TitleScreen.tsx src/ui/BattleScreen.tsx
git commit -m "$(cat <<'EOF'
feat(audio): card-click SFX + per-battle music transitions

Card.onClick fires playCardSfx (attack / skill / power tones).
TitleScreen calls audio.start() inside the click handler so the
AudioContext is created within a user gesture (browser autoplay
policy). BattleScreen plays 'battle' or 'boss' music depending
on the current battle node and stops it on unmount.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Settings panel

**Files:**
- Create: `src/ui/SettingsPanel.tsx`
- Modify: `src/ui/TitleScreen.tsx`, `src/styles/ui.css`

- [ ] **Step 1: Create `src/ui/SettingsPanel.tsx`**

```tsx
// src/ui/SettingsPanel.tsx
import { motion } from 'framer-motion';
import { useRunStore } from '../store/runStore';
import { audio } from '../audio/audio';

interface SettingsPanelProps {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const meta = useRunStore(s => s.meta);
  const setMeta = useRunStore(s => s.setMeta);

  return (
    <motion.div
      className="settings-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <div className="settings-card" onClick={e => e.stopPropagation()}>
        <h3>Settings</h3>

        <label className="settings-row">
          <input
            type="checkbox"
            checked={meta.audioEnabled}
            onChange={e => {
              audio.start();
              setMeta({ audioEnabled: e.target.checked });
            }}
          />
          Audio enabled
        </label>

        <label className="settings-row">
          SFX volume
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={meta.sfxVolume}
            onChange={e => setMeta({ sfxVolume: parseFloat(e.target.value) })}
          />
          <span>{Math.round(meta.sfxVolume * 100)}%</span>
        </label>

        <label className="settings-row">
          Music volume
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={meta.musicVolume}
            onChange={e => setMeta({ musicVolume: parseFloat(e.target.value) })}
          />
          <span>{Math.round(meta.musicVolume * 100)}%</span>
        </label>

        <button className="btn" onClick={onClose} style={{ marginTop: '1rem' }}>
          Close
        </button>
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 2: Add styles to `src/styles/ui.css`**

Append:

```css
.settings-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 300;
}
.settings-card {
  background: var(--bg);
  border: 1px solid var(--accent);
  padding: 2rem;
  min-width: 320px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.settings-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.settings-row input[type="range"] {
  flex: 1;
}
```

- [ ] **Step 3: Add a "Settings" button to `src/ui/TitleScreen.tsx`**

```tsx
import { useState } from 'react';
import { SettingsPanel } from './SettingsPanel';
// ... existing imports

export function TitleScreen() {
  const [showSettings, setShowSettings] = useState(false);
  // ... existing selectors + handlers

  return (
    <motion.div className="screen" variants={screenVariants} initial="initial" animate="enter" exit="exit">
      <h1 style={{ fontSize: '4rem', marginBottom: '2rem' }}>BIT WARRIOR</h1>
      <p style={{ marginBottom: '3rem', opacity: 0.7 }}>
        A warrior of <code>0</code>s and <code>1</code>s versus the AI bug horde.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {run && <button className="btn" onClick={handleResume}>Resume run</button>}
        <button className="btn" onClick={handleNew}>New run</button>
        <button className="btn" onClick={() => setShowSettings(true)}>Settings</button>
      </div>
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </motion.div>
  );
}
```

- [ ] **Step 4: Verify build + tests**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
& "C:\Program Files\nodejs\npm.cmd" run test:run
```

Expected: clean; 122 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/ui/SettingsPanel.tsx src/ui/TitleScreen.tsx src/styles/ui.css
git commit -m "$(cat <<'EOF'
feat(ui): settings panel with mute + volume sliders

Mute toggle and two 0..1 sliders for SFX and music volume. Values
write to runStore.meta via setMeta, which already persists to
localStorage. The audio module subscribes to runStore and updates
its mixer gains live as values change.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: Min-viewport gate

**Files:**
- Create: `src/ui/ViewportGate.tsx`
- Modify: `src/App.tsx`, `src/styles/ui.css`

- [ ] **Step 1: Create `src/ui/ViewportGate.tsx`**

```tsx
// src/ui/ViewportGate.tsx
import { useEffect, useState, type ReactNode } from 'react';

const MIN_WIDTH = 960;

export function ViewportGate({ children }: { children: ReactNode }) {
  const [tooNarrow, setTooNarrow] = useState(
    typeof window !== 'undefined' ? window.innerWidth < MIN_WIDTH : false,
  );

  useEffect(() => {
    const onResize = (): void => setTooNarrow(window.innerWidth < MIN_WIDTH);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (tooNarrow) {
    return (
      <div className="viewport-gate">
        <h1>BIT WARRIOR</h1>
        <p>Desktop only.</p>
        <p>Please open this game on a screen at least {MIN_WIDTH}px wide.</p>
        <p style={{ opacity: 0.6, marginTop: '2rem' }}>
          Your current width: {typeof window !== 'undefined' ? window.innerWidth : '?'}px
        </p>
      </div>
    );
  }
  return <>{children}</>;
}
```

- [ ] **Step 2: Add styles to `src/styles/ui.css`**

Append:

```css
.viewport-gate {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 2rem;
  gap: 0.5rem;
}
.viewport-gate h1 {
  font-size: 2rem;
  color: var(--accent);
  margin-bottom: 1rem;
}
```

- [ ] **Step 3: Wrap App in `<ViewportGate>`**

In `src/App.tsx`, wrap the existing JSX:

```tsx
import { ViewportGate } from './ui/ViewportGate';

export default function App() {
  // ... existing hooks

  return (
    <ViewportGate>
      <AnimatePresence mode="wait">
        {/* existing phase-based screens */}
      </AnimatePresence>
    </ViewportGate>
  );
}
```

- [ ] **Step 4: Verify build + tests**

```bash
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
& "C:\Program Files\nodejs\npm.cmd" run test:run
```

Expected: clean; 122 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/ui/ViewportGate.tsx src/App.tsx src/styles/ui.css
git commit -m "$(cat <<'EOF'
feat(ui): min-viewport gate (960px) — desktop-only notice

Mobile / narrow viewports show a friendly notice instead of the
broken layout. Threshold matches the spec's stated "desktop only"
constraint for v1. Re-evaluates on window resize.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: README update + final commit

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README**

- Replace the Status line: "Feature-complete: foundation + engine + rendering + stores + UI + content + audio + polish."
- Add a short "Audio" subsection just after "Play":

```markdown
## Audio

SFX and music are generated procedurally with the Web Audio API — no asset files. The first click on the title screen unlocks the audio context (browser autoplay policy); use the "Settings" button on the title screen to toggle audio or adjust SFX / music volume. Settings persist in localStorage alongside the run.
```

- Update the layout list — add `src/audio/` (AudioManager, SFX presets, music drones).
- Optional: add a "Roadmap / future work" section listing items deferred from earlier plans (Playwright smoke test, multi-action enemy intents for RACE_COND, per-world themed bug sprites, card upgrade system).

- [ ] **Step 2: Verify everything is clean**

```bash
& "C:\Program Files\nodejs\npm.cmd" run test:run
& "C:\Program Files\nodejs\npm.cmd" run typecheck
& "C:\Program Files\nodejs\npm.cmd" run build
```

Expected: clean; 122 tests pass.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "$(cat <<'EOF'
docs: update README for Plan 5 (audio + polish)

Bit Warrior is feature-complete.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## Plan 5 — Done!

After all 6 tasks you should have:

- ✅ `AudioManager` class + 10 procedurally-generated SFX presets
- ✅ `audio` singleton subscribes to `fxBus` and mirrors `meta` to the mixer
- ✅ Card-click SFX (per-type) and per-battle music (battle vs boss)
- ✅ Settings panel (mute, SFX volume, music volume) — persists in `meta`
- ✅ Min-viewport gate (warning below 960px)
- ✅ ~122 tests across all layers, all green
- ✅ Bit Warrior is feature-complete

Run `npm run dev`, click any title screen button to unlock audio, play through the 5-world campaign with full sound and music. Mute or adjust volumes mid-run from the title screen Settings button.

## Optional future work (deferred)

- Playwright smoke test for end-to-end campaign progression
- Asset-file music tracks (CC0 sources from freesound.org / opengameart.org) replacing the generated drones
- Multi-action enemy intents (so RACE_COND can deliver two hits per turn as originally specced)
- Per-world themed bug sprites (Memory Sector "faded `0`s", Logic Gates "hard-edged lattice", etc.)
- Card upgrade system (rest sites or treasure rewards)
- Card-draw / discard animations using Framer Motion `layout` more aggressively
