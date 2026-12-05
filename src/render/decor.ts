// Drawing for the graveyard scenery (layout and collisions live in core/scenery.ts).
import type { Deco } from '../core/scenery.ts';
export { decoIn, hash } from '../core/scenery.ts';

type Ctx = CanvasRenderingContext2D;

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
