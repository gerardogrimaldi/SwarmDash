declare const process: { env: Record<string, string | undefined> };
// Headless balance check: a simple dodging bot plays several runs.
// Run: npm run sim
import { Game } from '../src/core/game.ts';
import { RUN_TIME } from '../src/core/defs.ts';
import { pushOut } from '../src/core/scenery.ts';

const DT = 1 / 60;
const RUNS = 12;

function steer(g: Game): [number, number] {
  const h = g.hero;
  let ax = 0;
  let ay = 0;
  for (const e of g.enemies) {
    const dx = h.x - e.x;
    const dy = h.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = 90 + e.r * 2;
    if (d > reach) continue;
    const w = (reach - d) / reach;
    ax += (dx / d) * w * w * (e.r / 10);
    ay += (dy / d) * w * w * (e.r / 10);
  }
  // boss attacks: get out of the red zone like a person would
  for (const e of g.enemies) {
    if ((e.mode === 'crouch' || e.mode === 'leap') && e.tx !== undefined) {
      const dx = h.x - e.tx;
      const dy = h.y - e.ty!;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 75) {
        ax += (dx / d) * 6;
        ay += (dy / d) * 6;
      }
    }
    if (e.mode === 'aim' && e.ang !== undefined) {
      // step sideways out of the charge lane
      const px = -Math.sin(e.ang);
      const py = Math.cos(e.ang);
      const side = (h.x - e.x) * px + (h.y - e.y) * py >= 0 ? 1 : -1;
      const along = (h.x - e.x) * Math.cos(e.ang) + (h.y - e.y) * Math.sin(e.ang);
      if (along > 0 && along < 340) {
        ax += px * side * 6;
        ay += py * side * 6;
      }
    }
    if (e.mode === 'appear' || e.mode === 'wind' || e.mode === 'scream') {
      const dx = h.x - e.x;
      const dy = h.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 175) {
        ax += (dx / d) * 6;
        ay += (dy / d) * 6;
      }
    }
  }
  const danger = Math.hypot(ax, ay);
  // calm: drift toward the nearest gem, or circle slowly
  if (danger < 0.3) {
    let best = 1e9;
    for (const p of g.pickups) {
      const d = Math.hypot(p.x - h.x, p.y - h.y);
      if (d < best && d < 160) {
        best = d;
        ax += ((p.x - h.x) / d) * 0.6;
        ay += ((p.y - h.y) / d) * 0.6;
      }
    }
    ax += Math.cos(g.time * 0.4) * 0.3;
    ay += Math.sin(g.time * 0.4) * 0.3;
  }
  const m = Math.hypot(ax, ay);
  if (m <= 0.05) return [0, 0];
  // like a person would: if scenery blocks the way, turn a little until it's clear
  const base = Math.atan2(ay, ax);
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3]) {
    const a = base + turn;
    const probe = { x: h.x + Math.cos(a) * 26, y: h.y + Math.sin(a) * 26 };
    pushOut(probe, h.r);
    if (Math.hypot(probe.x - h.x, probe.y - h.y) > 20) return [Math.cos(a), Math.sin(a)];
  }
  return [ax / m, ay / m];
}

function pick(g: Game): number {
  const cs = g.choices!;
  // new weapons first while there is room, then weapon levels, then passives
  let best = 0;
  let bestScore = -1;
  cs.forEach((c, i) => {
    let s = 0;
    if (c.kind === 'weapon') s = c.level === 1 ? (g.weapons.length < 4 ? 3 : 0.5) : 2;
    else if (c.kind === 'passive') s = c.id === 'might' || c.id === 'haste' ? 1.5 : 1;
    if (s > bestScore) {
      bestScore = s;
      best = i;
    }
  });
  return best;
}

let wins = 0;
const rows: string[] = [];
for (let r = 0; r < RUNS; r++) {
  const g = new Game(100 + r, (process.env.START as never) || "slash");
  g.setView(420, 900);
  let peak = 0;
  let minHp = Infinity;
  while (g.status === 'playing') {
    if (g.choices) {
      g.choose(pick(g));
      continue;
    }
    const [mx, my] = steer(g);
    g.step(DT, mx, my);
    g.drainEvents();
    peak = Math.max(peak, g.enemies.length);
    minHp = Math.min(minHp, g.hero.hp);
  }
  if (g.status === 'won') wins++;
  const weapons = g.weapons.map((w) => `${w.id}${w.level}`).join(' ');
  rows.push(
    `${String(r + 1).padStart(2)}  ${g.status.padEnd(4)}  t=${g.time.toFixed(0).padStart(3)}s  lv=${String(g.level).padStart(2)}  kills=${String(g.kills).padStart(4)}  peak=${String(peak).padStart(3)}  lowHp=${Math.max(0, minHp).toFixed(0).padStart(3)}  ${weapons}`,
  );
}
console.log(rows.join('\n'));
console.log(`\nbot survived ${RUN_TIME}s in ${wins}/${RUNS} runs`);
