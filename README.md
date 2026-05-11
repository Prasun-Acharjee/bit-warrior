# Bit Warrior

A turn-based deckbuilder where the player is a warrior made of `0` and `1` bits, fighting AI bug enemies through a campaign of 5 themed worlds. Built with React + TypeScript on Vite, with [@chenglou/pretext](https://github.com/chenglou/pretext) for fast no-reflow text layout.

**Status:** Feature-complete: foundation + engine + rendering + stores + UI + content + audio + polish.

## Development

```bash
npm install
npm run dev          # Vite dev server (no UI yet)
npm run test         # Vitest watch mode
npm run test:run     # Vitest CI mode
npm run typecheck    # tsc --noEmit
npm run build        # Production bundle
```

## Play

`npm run dev` then open http://localhost:5173. Start a new run, fight through five themed worlds — Memory Sector → Logic Gates → Cache Layer → Stack/Heap → Kernel Core — and defeat the final boss to win. Run state persists in localStorage; refreshing the page mid-run resumes from the map. The first battle includes a brief tutorial that you can dismiss; the meta flag persists so you only see it once.

## Audio

SFX and music are generated procedurally with the Web Audio API — no asset files. The first click on the title screen unlocks the audio context (browser autoplay policy); use the "Settings" button on the title screen to toggle audio or adjust SFX / music volume. Settings persist in localStorage alongside the run.

## Layout

- `src/engine/` — pure combat engine (no React, no DOM)
- `src/store/` — Zustand stores (`runStore` for campaign state + persistence, `battleStore` for combat orchestration)
- `src/ui/` — React UI (Title / Map / Battle / Reward / GameOver / Victory screens, Card / Hand / HUD components)
- `src/render/` — sprite + canvas rendering (PreSprite, FXCanvas, particle pool, fxBus, coords)
- `src/audio/` — AudioManager, SFX presets, music drones (Web Audio API, no asset files)
- `src/content/` — (cards, enemies, worlds, rewards, sprites)
- `tests/engine/` — Vitest unit tests
- `docs/superpowers/specs/` — design specs
- `docs/superpowers/plans/` — implementation plans

See [docs/superpowers/specs/2026-05-09-bit-warrior-design.md](docs/superpowers/specs/2026-05-09-bit-warrior-design.md) for the full design.

## Roadmap / future work

Items deferred from earlier plans, in priority order:

- Playwright smoke test for end-to-end campaign progression
- Asset-file music tracks (CC0 sources from freesound.org / opengameart.org) replacing the generated drones
- Multi-action enemy intents (so RACE_COND can deliver two hits per turn as originally specced)
- Per-world themed bug sprites (Memory Sector "faded `0`s", Logic Gates "hard-edged lattice", etc.)
- Card upgrade system (rest sites or treasure rewards)
- Card-draw / discard animations using Framer Motion `layout` more aggressively
