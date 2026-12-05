# SwarmDash — design notes

## Decisions (2026-12-04)
- Genre: survivors-like (auto-attack, dodge swarms, level-up choices). Our own name, characters and art.
- Controls: no buttons. Touch and hold, the hero runs toward the finger (it stays in the middle of
  the screen, so the finger's offset from the center is the direction). Keys/WASD on desktop.
- Theme: cute monsters of every kind: zombies, bats, slimes, ghosts, mummies, brutes, bosses.
- Run length: 5 minutes. Survive to win.

## Rules (src/core/game.ts)
- Monsters spawn just outside the screen and walk toward the hero; they push each other apart
  (spatial grid), ghosts float through others, bats flutter, slimes split when they die.
- Touching a monster costs health (each monster bites at most every 0.8 s).
- Dead monsters drop gems (xp). Gems fly to you inside the magnet radius. Rare hearts heal 30;
  rare magnets pull every gem on the map. Bosses drop both.
- Each level-up pauses the game and offers 3 cards: a new weapon, a weapon level, or a passive.
  Max level 5 for everything.

## Graveyard scenery (src/core/scenery.ts)
- The world is built from 360-unit chunks: fenced plots (gate at the bottom, graves, sometimes a
  mausoleum), lone mausoleums between trees, or open ground with trees, coffins and graves.
- Everything is solid at its base: the hero and walking monsters slide around trees, graves,
  coffins, fences and mausoleum fronts. Bats and ghosts fly over; the two big bosses smash through.
- Tall things fade when the hero is behind them.

## Weapons
| Weapon | What it does |
|---|---|
| Sword Slash (start) | swings where you run, then behind you a moment later; wider and harder with levels |
| Magic Bolt | glowing star shots at the closest monster; more bolts and pierce with levels |
| Orbit Blades | blades circle the hero, each monster can be cut every 0.35 s |
| Shockwave | ring around the hero that hits and pushes back |
| Chain Zap | lightning jumps between nearby monsters |
| Bomb Toss | lobs bombs at monsters on screen, area damage |

Passives: Might (+damage), Haste (fire rate), Swift Boots (speed), Magnet, Vigor (max health),
Regrowth (healing over time).

## Timeline (src/core/defs.ts → MIX, SCRIPT)
At least one boss every minute; bosses stay until you kill them, so they can stack up.
0:00 zombies + slimes · 0:30 bats · 0:50 bat circle · **1:00 Pumpkin Brute** · 1:15 ghosts ·
**2:00 Necromancer** · 2:10 mummies · **2:30 Big Slime** · 2:40 zombie circle · 2:45 brutes ·
**3:00 Werewolf** · 3:30 ghost circle · **4:00 Zombie King** · 4:30 mummy circle ·
**4:40 Banshee** · 5:00 win. Spawn rate grows from 1.6/s, monster health grows over time.

## Bosses
| Boss | Special move |
|---|---|
| Pumpkin Brute | a red lane warns, then it charges in a straight line; dizzy (stars) afterwards |
| Necromancer | keeps its distance; casts (green circle) and raises zombies from the graves near you |
| Big Slime | splits into 6 slimes |
| Werewolf (midnight fur, glowing eyes, red shorts) | crouches, a red circle marks where it lands, then pounces; a hit throws you back |
| Zombie King | same jump-and-slam idea, bigger circle, harder hit |
| Banshee | fades out, reappears next to you, a red zone warns, then a scream ring sweeps outward |

All bosses get furious below about half health (faster, attack more often).
Every boss drops a heart, a magnet and a **chest** (a free level-up). A boss health bar shows at the bottom.
Model sheet: open `/preview.html` on the dev server.

## Testing
`?give=bolt:3,zap` starts a run with those weapons (level after the colon).
`?boss=werewolf` brings that boss in at the start.

## Balance
`npm run sim`: a simple dodging bot survives about half of its runs, so a person should win
most runs after a few tries.

## Ideas for later
- Characters with different starting weapons; upgrades that last between runs.
- Weapon evolutions (two max-level items combine).
- Sound and music; more maps; daily seed.
- Capacitor build for Android / iOS.
