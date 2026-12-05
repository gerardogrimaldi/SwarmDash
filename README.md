# SwarmDash

A small survivors-style action game for phones and the web. Touch and hold: your hero runs
toward your finger. Weapons fire by themselves. Grab gems, level up, pick new powers, and
survive 5 minutes of cute monster swarms.

Play online: https://gerardogrimaldi.com/SwarmDash/

## Run it

```bash
npm install
npm run dev      # local server
npm run build    # production build in dist/
npm run sim      # headless balance check: a bot plays 12 runs
```

## How it's built

- TypeScript + Vite, canvas 2D, no game engine.
- `src/core`: pure game rules (no DOM): monsters, weapons, gems, level-ups. Every tuning number
  lives in `src/core/defs.ts`.
- `src/render`: drawing. Monsters are drawn with canvas shapes and cached as images.
- `tools/sim.ts`: a dodging bot plays full runs to check the difficulty.

See `docs/DESIGN.md` for the rules and numbers.
