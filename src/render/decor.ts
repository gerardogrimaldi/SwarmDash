// Graveyard scenery: trees, coffins, mausoleums, iron fences and gravestones.
// The world is split into chunks; each chunk's scenery comes from its coordinates, so it is
// the same every time you walk back. Scenery is decoration only: monsters and the hero pass through.
import { mulberry32 } from '../core/rng.ts';

type Ctx = CanvasRenderingContext2D;

export type Deco =
  | { kind: 'tree'; x: number; y: number; s: number; v: number; flip: number }
  | { kind: 'coffin'; x: number; y: number; a: number; open: boolean }
  | { kind: 'mausoleum'; x: number; y: number; s: number }
  | { kind: 'fence'; x: number; y: number; x2: number; y2: number; end: boolean }
  | { kind: 'grave'; x: number; y: number; v: number };

/** coffins lie flat on the ground; everything else stands up and is depth-sorted */
export function isFlat(d: Deco): boolean {
  return d.kind === 'coffin';
}

/** the y used to sort a standing thing against monsters (its base) */
export function baseY(d: Deco): number {
  return d.kind === 'fence' ? Math.max(d.y, d.y2) : d.y;
}

/** box above the base that a tall thing covers: [half width, height], or null for low things */
export function cover(d: Deco): [number, number] | null {
  if (d.kind === 'tree') return [32 * d.s, 95 * d.s];
  if (d.kind === 'mausoleum') return [44 * d.s, 108 * d.s];
  return null;
}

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

/** scenery overlapping the box (x0, y0)-(x1, y1) */
export function decoIn(x0: number, y0: number, x1: number, y1: number): Deco[] {
  if (cache.size > 300) cache.clear();
  const out: Deco[] = [];
  for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++) {
    for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor(y1 / CHUNK); cy++) {
      const k = ((cx & 0xffff) << 16) | (cy & 0xffff);
      let list = cache.get(k);
      if (!list) {
        list = makeChunk(cx, cy);
        cache.set(k, list);
      }
      for (const d of list) out.push(d);
    }
  }
  return out;
}

// ---- drawing -------------------------------------------------------------

function shadow(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  ctx.fillStyle = 'rgba(10,8,30,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function stroke(ctx: Ctx, w: number, pts: number[]): void {
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.stroke();
}

function drawTree(ctx: Ctx, d: Extract<Deco, { kind: 'tree' }>): void {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale(d.s * d.flip, d.s);
  if (d.v === 0) {
    // bare, twisted tree
    shadow(ctx, 4, 0, 26, 7);
    ctx.strokeStyle = '#3b2f52';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    stroke(ctx, 11, [0, 0, -2, -24, 3, -46]);
    stroke(ctx, 6, [3, -44, -14, -62, -24, -66]);
    stroke(ctx, 3, [-14, -62, -16, -76]);
    stroke(ctx, 6, [2, -40, 18, -58, 30, -58]);
    stroke(ctx, 3, [18, -58, 20, -76]);
    stroke(ctx, 4, [-1, -26, -15, -34]);
    stroke(ctx, 5, [3, -46, 5, -70]);
    ctx.strokeStyle = '#4c3d68';
    stroke(ctx, 3, [-3, -4, -4, -22, 0, -40]);
  } else if (d.v === 1) {
    // round, dark-leaved tree
    shadow(ctx, 3, 0, 30, 8);
    ctx.fillStyle = '#3b2f52';
    ctx.beginPath();
    ctx.roundRect(-5, -34, 10, 34, 3);
    ctx.fill();
    for (const [x, y, r, c] of [
      [-16, -42, 18, '#24474b'], [16, -44, 18, '#24474b'], [0, -58, 22, '#2b5458'], [-10, -64, 12, '#346469'], [10, -40, 14, '#2b5458'],
    ] as [number, number, number, string][]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(160,220,210,0.18)';
    ctx.beginPath();
    ctx.arc(-6, -66, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // tall cypress, the classic graveyard tree
    shadow(ctx, 2, 0, 16, 5);
    ctx.fillStyle = '#3b2f52';
    ctx.fillRect(-3, -10, 6, 10);
    ctx.fillStyle = '#1f3c42';
    ctx.beginPath();
    ctx.moveTo(0, -92);
    ctx.bezierCurveTo(16, -70, 16, -24, 0, -8);
    ctx.bezierCurveTo(-16, -24, -16, -70, 0, -92);
    ctx.fill();
    ctx.fillStyle = '#2a4f55';
    ctx.beginPath();
    ctx.moveTo(-2, -86);
    ctx.bezierCurveTo(-12, -64, -12, -30, -2, -14);
    ctx.bezierCurveTo(-4, -40, -4, -64, -2, -86);
    ctx.fill();
  }
  ctx.restore();
}

function drawCoffin(ctx: Ctx, d: Extract<Deco, { kind: 'coffin' }>): void {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.a);
  const shape = (s: number, dx = 0, dy = 0) => {
    ctx.beginPath();
    ctx.moveTo(-6 * s + dx, -22 * s + dy);
    ctx.lineTo(6 * s + dx, -22 * s + dy);
    ctx.lineTo(10 * s + dx, -12 * s + dy);
    ctx.lineTo(7 * s + dx, 22 * s + dy);
    ctx.lineTo(-7 * s + dx, 22 * s + dy);
    ctx.lineTo(-10 * s + dx, -12 * s + dy);
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(10,8,30,0.3)';
  shape(1.05, 2, 3);
  ctx.fill();
  ctx.fillStyle = '#5a3628';
  shape(1);
  ctx.fill();
  if (d.open) {
    ctx.fillStyle = '#160f24';
    shape(0.8);
    ctx.fill();
    // the lid slid off to the side
    ctx.save();
    ctx.translate(13, 5);
    ctx.rotate(0.35);
    ctx.fillStyle = '#7d4c38';
    shape(0.95);
    ctx.fill();
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(-1.5, -14, 3, 16);
    ctx.fillRect(-6, -9, 12, 3);
    ctx.restore();
  } else {
    ctx.fillStyle = '#7d4c38';
    shape(0.86);
    ctx.fill();
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(-1.5, -14, 3, 18);
    ctx.fillRect(-6, -9, 12, 3);
  }
  ctx.restore();
}

function drawMausoleum(ctx: Ctx, d: Extract<Deco, { kind: 'mausoleum' }>): void {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale(d.s, d.s);
  shadow(ctx, 4, 0, 50, 11);
  // steps
  ctx.fillStyle = '#454c7d';
  ctx.fillRect(-42, -8, 84, 8);
  ctx.fillStyle = '#525a8e';
  ctx.fillRect(-38, -14, 76, 7);
  // walls
  ctx.fillStyle = '#626aa2';
  ctx.fillRect(-32, -60, 64, 47);
  ctx.fillStyle = '#545b92';
  ctx.fillRect(18, -60, 14, 47);
  // columns
  ctx.fillStyle = '#7d85bd';
  ctx.fillRect(-30, -60, 8, 47);
  ctx.fillRect(22, -60, 8, 47);
  ctx.fillStyle = '#9097cc';
  ctx.fillRect(-30, -60, 2.5, 47);
  ctx.fillRect(22, -60, 2.5, 47);
  // arched door
  ctx.fillStyle = '#1a1530';
  ctx.beginPath();
  ctx.moveTo(-11, -14);
  ctx.lineTo(-11, -36);
  ctx.arc(0, -36, 11, Math.PI, 0);
  ctx.lineTo(11, -14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a3366';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.lineTo(0, -14);
  ctx.stroke();
  // roof
  ctx.fillStyle = '#7880b5';
  ctx.fillRect(-40, -66, 80, 7);
  ctx.fillStyle = '#4f5689';
  ctx.beginPath();
  ctx.moveTo(-40, -66);
  ctx.lineTo(0, -90);
  ctx.lineTo(40, -66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d6599';
  ctx.beginPath();
  ctx.moveTo(-28, -68);
  ctx.lineTo(0, -84);
  ctx.lineTo(28, -68);
  ctx.closePath();
  ctx.fill();
  // cross
  ctx.fillStyle = '#7880b5';
  ctx.fillRect(-2.5, -106, 5, 18);
  ctx.fillRect(-7, -100, 14, 4.5);
  // moss
  ctx.fillStyle = 'rgba(110,170,120,0.35)';
  ctx.beginPath();
  ctx.ellipse(-24, -14, 9, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(28, -61, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function post(ctx: Ctx, x: number, y: number): void {
  ctx.fillStyle = '#1b1932';
  ctx.fillRect(x - 1.8, y - 22, 3.6, 22);
  ctx.beginPath();
  ctx.moveTo(x - 3.2, y - 21);
  ctx.lineTo(x, y - 28);
  ctx.lineTo(x + 3.2, y - 21);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3c3a6a';
  ctx.fillRect(x - 1.8, y - 22, 1.2, 22);
}

function drawFence(ctx: Ctx, d: Extract<Deco, { kind: 'fence' }>): void {
  if (d.x === d.x2) {
    // runs away from the camera: no shadow strip, just posts and rails
  } else {
    ctx.fillStyle = 'rgba(10,8,30,0.22)';
    ctx.fillRect(Math.min(d.x, d.x2), d.y - 1, Math.abs(d.x2 - d.x), 4);
  }
  ctx.strokeStyle = '#1b1932';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(d.x, d.y - 17);
  ctx.lineTo(d.x2, d.y2 - 17);
  ctx.moveTo(d.x, d.y - 6);
  ctx.lineTo(d.x2, d.y2 - 6);
  ctx.stroke();
  post(ctx, d.x, d.y);
  if (d.end) post(ctx, d.x2, d.y2);
}

function drawGrave(ctx: Ctx, d: Extract<Deco, { kind: 'grave' }>): void {
  const { x, y } = d;
  shadow(ctx, x + 1, y + 1, 11, 4);
  if (d.v === 0) {
    ctx.fillStyle = '#4f5689';
    ctx.beginPath();
    ctx.roundRect(x - 8, y - 20, 16, 21, [8, 8, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#3d4373';
    ctx.fillRect(x - 1.5, y - 15, 3, 10);
    ctx.fillRect(x - 4.5, y - 12, 9, 3);
  } else if (d.v === 1) {
    // stone cross
    ctx.fillStyle = '#5a6196';
    ctx.fillRect(x - 3, y - 26, 6, 27);
    ctx.fillRect(x - 10, y - 19, 20, 6);
    ctx.fillStyle = '#6c74ab';
    ctx.fillRect(x - 3, y - 26, 2, 27);
  } else {
    // tilted old slab
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.18);
    ctx.fillStyle = '#474d80';
    ctx.beginPath();
    ctx.roundRect(-7, -17, 14, 18, [3, 3, 1, 1]);
    ctx.fill();
    ctx.fillStyle = '#373c69';
    ctx.fillRect(-4, -12, 8, 1.6);
    ctx.fillRect(-4, -8, 8, 1.6);
    ctx.restore();
  }
}

export function drawDeco(ctx: Ctx, d: Deco): void {
  switch (d.kind) {
    case 'tree':
      drawTree(ctx, d);
      break;
    case 'coffin':
      drawCoffin(ctx, d);
      break;
    case 'mausoleum':
      drawMausoleum(ctx, d);
      break;
    case 'fence':
      drawFence(ctx, d);
      break;
    case 'grave':
      drawGrave(ctx, d);
      break;
  }
}
