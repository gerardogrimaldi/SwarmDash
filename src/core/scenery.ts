// Graveyard scenery layout and its solid footprints.
// The world is split into chunks; each chunk's scenery comes from its coordinates, so it is
// the same every time you walk back (and the same for the game rules and the drawing).
import { mulberry32 } from './rng.ts';

export type Deco =
  | { kind: 'tree'; x: number; y: number; s: number; v: number; flip: number }
  | { kind: 'coffin'; x: number; y: number; a: number; open: boolean }
  | { kind: 'mausoleum'; x: number; y: number; s: number }
  | { kind: 'fence'; x: number; y: number; x2: number; y2: number; end: boolean }
  | { kind: 'grave'; x: number; y: number; v: number };

export const CHUNK = 360;
const POST = 14;

export function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function fenceLine(out: Deco[], x: number, y: number, x2: number, y2: number): void {
  const len = Math.hypot(x2 - x, y2 - y);
  const n = Math.max(1, Math.round(len / POST));
  for (let i = 0; i < n; i++) {
    const u0 = i / n;
    const u1 = (i + 1) / n;
    out.push({
      kind: 'fence', x: x + (x2 - x) * u0, y: y + (y2 - y) * u0, x2: x + (x2 - x) * u1, y2: y + (y2 - y) * u1, end: i === n - 1,
    });
  }
}

function makeChunk(cx: number, cy: number): Deco[] {
  const rng = mulberry32(Math.floor(hash(cx * 31 + 7, cy * 17 + 3) * 4294967296));
  const out: Deco[] = [];
  const ox = cx * CHUNK;
  const oy = cy * CHUNK;
  const tree = (x: number, y: number) =>
    out.push({ kind: 'tree', x, y, s: 0.85 + rng() * 0.4, v: Math.floor(rng() * 3), flip: rng() < 0.5 ? -1 : 1 });
  const r = rng();

  if (r < 0.3) {
    // a fenced plot with a gate at the bottom, gravestones inside, sometimes a mausoleum
    const w = 150 + Math.floor(rng() * 4) * POST;
    const h = 112 + Math.floor(rng() * 3) * POST;
    const x0 = ox + 20 + rng() * (CHUNK - 40 - w);
    const y0 = oy + 30 + rng() * (CHUNK - 60 - h);
    const x1 = x0 + w;
    const y1 = y0 + h;
    const gate = 2 * POST;
    fenceLine(out, x0, y0, x1, y0);
    fenceLine(out, x0, y0, x0, y1);
    fenceLine(out, x1, y0, x1, y1);
    fenceLine(out, x0, y1, (x0 + x1) / 2 - gate / 2, y1);
    fenceLine(out, (x0 + x1) / 2 + gate / 2, y1, x1, y1);
    const withTomb = rng() < 0.45;
    if (withTomb) out.push({ kind: 'mausoleum', x: (x0 + x1) / 2, y: y0 + 70, s: 0.85 });
    const cols = Math.floor(w / 40);
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < 2; j++) {
        const gx = x0 + 22 + i * ((w - 44) / Math.max(1, cols - 1));
        const gy = y0 + (withTomb ? 92 : 40) + j * 40;
        if (gy > y1 - 12 || (withTomb && j === 0 && Math.abs(gx - (x0 + x1) / 2) < 50)) continue;
        if (rng() < 0.8) out.push({ kind: 'grave', x: gx + (rng() - 0.5) * 6, y: gy, v: Math.floor(rng() * 3) });
      }
    }
    if (rng() < 0.6) tree(x1 + 18, y0 + 20);
    if (rng() < 0.4) tree(x0 - 18, y1 - 10);
  } else if (r < 0.48) {
    // a lone mausoleum between trees
    const x = ox + 80 + rng() * (CHUNK - 160);
    const y = oy + 110 + rng() * (CHUNK - 160);
    out.push({ kind: 'mausoleum', x, y, s: 1 + rng() * 0.2 });
    tree(x - 70, y - 20 + rng() * 30);
    if (rng() < 0.7) tree(x + 72, y - 10 + rng() * 20);
    if (rng() < 0.5) out.push({ kind: 'coffin', x: x + (rng() - 0.5) * 60, y: y + 40, a: (rng() - 0.5) * 0.8, open: rng() < 0.5 });
  } else {
    // open ground: a few trees, coffins and graves
    const trees = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < trees; i++) tree(ox + 30 + rng() * (CHUNK - 60), oy + 60 + rng() * (CHUNK - 80));
    const coffins = Math.floor(rng() * 3);
    for (let i = 0; i < coffins; i++) {
      out.push({ kind: 'coffin', x: ox + 30 + rng() * (CHUNK - 60), y: oy + 30 + rng() * (CHUNK - 60), a: (rng() - 0.5) * 1.2, open: rng() < 0.4 });
    }
    const graves = Math.floor(rng() * 4);
    for (let i = 0; i < graves; i++) out.push({ kind: 'grave', x: ox + 20 + rng() * (CHUNK - 40), y: oy + 30 + rng() * (CHUNK - 40), v: Math.floor(rng() * 3) });
    if (rng() < 0.25) {
      // a broken bit of fence
      const x = ox + 40 + rng() * (CHUNK - 160);
      const y = oy + 40 + rng() * (CHUNK - 80);
      fenceLine(out, x, y, x + POST * (3 + Math.floor(rng() * 4)), y);
    }
  }
  return out;
}

const cache = new Map<number, Deco[]>();

function chunk(cx: number, cy: number): Deco[] {
  const k = ((cx & 0xffff) << 16) | (cy & 0xffff);
  let list = cache.get(k);
  if (!list) {
    if (cache.size > 300) cache.clear();
    list = makeChunk(cx, cy);
    cache.set(k, list);
  }
  return list;
}

/** scenery overlapping the box (x0, y0)-(x1, y1) */
export function decoIn(x0: number, y0: number, x1: number, y1: number): Deco[] {
  const out: Deco[] = [];
  for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++) {
    for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor(y1 / CHUNK); cy++) {
      for (const d of chunk(cx, cy)) out.push(d);
    }
  }
  return out;
}

// ---- solid footprints ------------------------------------------------------
// Tall things block only at their base (pseudo-3D): you can walk "behind" a mausoleum's roof.

/** push circle p out of a circle at (cx, cy) */
function outOfCircle(p: { x: number; y: number }, r: number, cx: number, cy: number, cr: number): void {
  let dx = p.x - cx;
  let dy = p.y - cy;
  let d = Math.hypot(dx, dy);
  const m = r + cr;
  if (d >= m) return;
  if (d < 1e-6) {
    dx = 0;
    dy = 1;
    d = 1;
  }
  p.x = cx + (dx / d) * m;
  p.y = cy + (dy / d) * m;
}

function outOfSegment(p: { x: number; y: number }, r: number, x1: number, y1: number, x2: number, y2: number, sr: number): void {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - x1) * vx + (p.y - y1) * vy) / len2));
  outOfCircle(p, r, x1 + vx * t, y1 + vy * t, sr);
}

function outOfBox(p: { x: number; y: number }, r: number, x0: number, y0: number, x1: number, y1: number): void {
  const qx = Math.max(x0, Math.min(x1, p.x));
  const qy = Math.max(y0, Math.min(y1, p.y));
  if (qx !== p.x || qy !== p.y) {
    outOfCircle(p, r, qx, qy, 0);
    return;
  }
  // center is inside: leave by the nearest side
  const l = p.x - x0;
  const rt = x1 - p.x;
  const t = p.y - y0;
  const b = y1 - p.y;
  const m = Math.min(l, rt, t, b);
  if (m === l) p.x = x0 - r;
  else if (m === rt) p.x = x1 + r;
  else if (m === t) p.y = y0 - r;
  else p.y = y1 + r;
}

/** move a circle (position p, radius r) out of every solid piece of scenery it overlaps */
export function pushOut(p: { x: number; y: number }, r: number): void {
  for (let pass = 0; pass < 2; pass++) {
    const reach = r + 60;
    for (let cx = Math.floor((p.x - reach) / CHUNK); cx <= Math.floor((p.x + reach) / CHUNK); cx++) {
      for (let cy = Math.floor((p.y - reach) / CHUNK); cy <= Math.floor((p.y + reach) / CHUNK); cy++) {
        for (const d of chunk(cx, cy)) {
          if (Math.abs(d.x - p.x) > reach || Math.abs(d.y - p.y) > reach) continue;
          switch (d.kind) {
            case 'tree':
              outOfCircle(p, r, d.x, d.y - 2, 7 * d.s);
              break;
            case 'grave':
              outOfCircle(p, r, d.x, d.y - 2, 6);
              break;
            case 'coffin': {
              // lies along its rotated long axis
              const ax = -Math.sin(d.a) * 14;
              const ay = Math.cos(d.a) * 14;
              outOfSegment(p, r, d.x - ax, d.y - ay, d.x + ax, d.y + ay, 8);
              break;
            }
            case 'mausoleum':
              outOfBox(p, r, d.x - 40 * d.s, d.y - 22 * d.s, d.x + 40 * d.s, d.y + 1);
              break;
            case 'fence':
              outOfSegment(p, r, d.x, d.y, d.x2, d.y2, 2.5);
              break;
          }
        }
      }
    }
  }
}
