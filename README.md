# Bit Warrior

A turn-based deckbuilder where the player is a warrior made of `0` and `1` bits, fighting AI bug enemies through a campaign of 5 themed worlds. Built with React + TypeScript on Vite, with [@chenglou/pretext](https://github.com/chenglou/pretext) for fast no-reflow text layout.

**Status:** Foundation + engine + rendering pipeline complete. Stores, content, audio, and game flow land in subsequent plans.

## Development

```bash
npm install
npm run dev          # Vite dev server (no UI yet)
npm run test         # Vitest watch mode
npm run test:run     # Vitest CI mode
npm run typecheck    # tsc --noEmit
npm run build        # Production bundle
```

## Demo

`npm run dev` then open http://localhost:5173 to see the rendering pipeline in action: animated `0`/`1` sprites, particle effects, screen shake. The engine is not connected to the demo yet — it ships in Plan 3.

## Layout

- `src/engine/` — pure combat engine (no React, no DOM)
- `src/store/` — Zustand stores (forthcoming)
- `src/ui/` — React UI (demo screen for the rendering pipeline)
- `src/render/` — sprite + canvas rendering (PreSprite, FXCanvas, particle pool, fxBus, coords)
- `src/content/sprites/` — sample warrior + bug ASCII sprites (expanded in Plan 4)
- `tests/engine/` — Vitest unit tests
- `docs/superpowers/specs/` — design specs
- `docs/superpowers/plans/` — implementation plans

See [docs/superpowers/specs/2026-05-09-bit-warrior-design.md](docs/superpowers/specs/2026-05-09-bit-warrior-design.md) for the full design.
