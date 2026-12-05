// Cute monsters drawn with plain canvas shapes, then cached as images per size.
import { ENEMIES } from '../core/defs.ts';
import type { EnemyKind } from '../core/defs.ts';

type Ctx = CanvasRenderingContext2D;

function circle(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function round(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** two cartoon eyes looking right; s = eye size */
function eyes(ctx: Ctx, x: number, y: number, gap: number, s: number, big = 1): void {
  circle(ctx, x - gap, y, s, '#fff');
  circle(ctx, x + gap, y, s * big, '#fff');
  circle(ctx, x - gap + s * 0.35, y + s * 0.1, s * 0.55, '#1b1530');
  circle(ctx, x + gap + s * 0.35 * big, y + s * 0.1, s * 0.55 * big, '#1b1530');
  circle(ctx, x - gap + s * 0.55, y - s * 0.25, s * 0.2, '#fff');
  circle(ctx, x + gap + s * 0.55 * big, y - s * 0.25, s * 0.2 * big, '#fff');
}

function blush(ctx: Ctx, x: number, y: number, gap: number, s: number): void {
  ellipse(ctx, x - gap, y, s, s * 0.6, 'rgba(255,120,150,0.45)');
  ellipse(ctx, x + gap, y, s, s * 0.6, 'rgba(255,120,150,0.45)');
}

function shadow(ctx: Ctx, r: number, w = 0.9): void {
  ellipse(ctx, 0, r * 0.95, r * w, r * 0.3, 'rgba(10,8,30,0.28)');
}

/** a zombie body shared by zombie, brute and king */
function zombieBody(ctx: Ctx, r: number, f: number, skin: string, dark: string, shirt: string): void {
  shadow(ctx, r);
  const bob = f ? -r * 0.06 : 0;
  // arms reaching forward
  const arm = f ? r * 0.1 : -r * 0.05;
  round(ctx, r * 0.2, -r * 0.15 + arm + bob, r * 1.05, r * 0.32, r * 0.16, dark);
  // body
  round(ctx, -r * 0.75, -r * 0.2 + bob, r * 1.5, r * 1.1, r * 0.45, shirt);
  // tattered hem
  ctx.fillStyle = shirt;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const x = -r * 0.75 + (i + 0.5) * r * 0.375;
    ctx.moveTo(x - r * 0.18, r * 0.8 + bob);
    ctx.lineTo(x, r * 0.98 + bob);
    ctx.lineTo(x + r * 0.18, r * 0.8 + bob);
  }
  ctx.fill();
  // head
  circle(ctx, 0, -r * 0.45 + bob, r * 0.78, skin);
  ellipse(ctx, -r * 0.3, -r * 0.05 + bob, r * 0.22, r * 0.14, dark);
  // stitches
  ctx.strokeStyle = dark;
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, -r * 0.85 + bob);
  ctx.lineTo(-r * 0.2, -r * 0.95 + bob);
  for (let i = 0; i < 3; i++) {
    const x = -r * 0.5 + i * r * 0.13;
    ctx.moveTo(x, -r * 0.98 + bob);
    ctx.lineTo(x + r * 0.03, -r * 0.8 + bob);
  }
  ctx.stroke();
  // arm in front
  round(ctx, r * 0.1, -r * 0.02 - arm + bob, r * 1.0, r * 0.3, r * 0.15, skin);
  eyes(ctx, r * 0.18, -r * 0.5 + bob, r * 0.24, r * 0.17, 1.35);
  // mouth
  round(ctx, r * 0.05, -r * 0.18 + bob, r * 0.4, r * 0.1, r * 0.05, '#2a1f3d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(r * 0.14, -r * 0.18 + bob, r * 0.07, r * 0.06);
}

export interface WolfLook {
  fur: string;
  dark: string;
  belly: string;
  eye: string;
  /** torn shorts, or null for none */
  pants: string | null;
  glow?: boolean;
}

export const WOLF_LOOKS: Record<string, WolfLook> = {
  classic: { fur: '#7f89ad', dark: '#5c648c', belly: '#c3c8de', eye: '#ffd34d', pants: '#5a3ea0' },
  brown: { fur: '#9a6a4a', dark: '#6e4a33', belly: '#dcb994', eye: '#ffe066', pants: '#3c6fb8' },
  midnight: { fur: '#4b3f7a', dark: '#33295a', belly: '#8a7fc0', eye: '#7cf7ff', pants: '#c0394b', glow: true },
};

/** a chunky, cute werewolf standing on two legs, claws up, facing right */
export function drawWerewolf(ctx: Ctx, r: number, f: number, L: WolfLook): void {
  shadow(ctx, r, 0.85);
  const bob = f ? -r * 0.05 : 0;
  const armA = f ? -r * 0.12 : r * 0.06;
  // bushy tail
  ctx.fillStyle = L.dark;
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, r * 0.25 + bob);
  ctx.quadraticCurveTo(-r * 1.25, r * 0.3 + bob, -r * 1.15, -r * 0.35 + bob - (f ? r * 0.08 : 0));
  ctx.quadraticCurveTo(-r * 0.95, -r * 0.05 + bob, -r * 0.45, -r * 0.05 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = L.belly;
  ctx.beginPath();
  ctx.ellipse(-r * 1.12, -r * 0.3 + bob - (f ? r * 0.08 : 0), r * 0.12, r * 0.08, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // legs and clawed feet
  for (const [x, lift] of [[-r * 0.42, f ? -r * 0.05 : 0], [r * 0.12, f ? 0 : -r * 0.05]] as [number, number][]) {
    round(ctx, x, r * 0.35 + lift, r * 0.34, r * 0.55, r * 0.15, L.dark);
    round(ctx, x - r * 0.04, r * 0.8 + lift, r * 0.46, r * 0.18, r * 0.09, L.dark);
    ctx.fillStyle = '#f4f0ff';
    for (let k = 0; k < 3; k++) ctx.fillRect(x + r * 0.06 + k * r * 0.12, r * 0.94 + lift, r * 0.06, r * 0.06);
  }
  // back arm, claws up
  round(ctx, r * 0.25, -r * 0.45 - armA + bob, r * 0.75, r * 0.26, r * 0.13, L.dark);
  ctx.fillStyle = '#f4f0ff';
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    const cx = r * 0.98;
    const cy = -r * 0.44 - armA + bob + k * r * 0.08;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.16, cy - r * 0.03);
    ctx.lineTo(cx, cy + r * 0.05);
    ctx.fill();
  }
  // torso
  ellipse(ctx, 0, -r * 0.05 + bob, r * 0.72, r * 0.62, L.fur);
  ellipse(ctx, r * 0.12, r * 0.02 + bob, r * 0.38, r * 0.42, L.belly);
  // shoulder fur tufts
  ctx.fillStyle = L.fur;
  ctx.beginPath();
  for (const [x, s] of [[-r * 0.55, -1], [r * 0.5, 1]] as [number, number][]) {
    ctx.moveTo(x - r * 0.2, -r * 0.45 + bob);
    ctx.lineTo(x + s * r * 0.15, -r * 0.78 + bob);
    ctx.lineTo(x + r * 0.2, -r * 0.4 + bob);
  }
  ctx.fill();
  // torn shorts
  if (L.pants) {
    ctx.fillStyle = L.pants;
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, r * 0.18 + bob);
    ctx.lineTo(r * 0.6, r * 0.18 + bob);
    ctx.lineTo(r * 0.55, r * 0.5 + bob);
    ctx.lineTo(r * 0.38, r * 0.42 + bob);
    ctx.lineTo(r * 0.24, r * 0.55 + bob);
    ctx.lineTo(r * 0.05, r * 0.46 + bob);
    ctx.lineTo(-r * 0.2, r * 0.56 + bob);
    ctx.lineTo(-r * 0.38, r * 0.44 + bob);
    ctx.lineTo(-r * 0.6, r * 0.52 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-r * 0.62, r * 0.18 + bob, r * 1.22, r * 0.07);
  }
  // head
  const hx = r * 0.12;
  const hy = -r * 0.78 + bob;
  // ears
  for (const [ex, tilt] of [[-r * 0.3, -1], [r * 0.18, 1]] as [number, number][]) {
    ctx.fillStyle = L.fur;
    ctx.beginPath();
    ctx.moveTo(hx + ex - r * 0.14, hy - r * 0.2);
    ctx.lineTo(hx + ex + tilt * r * 0.04, hy - r * 0.72);
    ctx.lineTo(hx + ex + r * 0.18, hy - r * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff9fb8';
    ctx.beginPath();
    ctx.moveTo(hx + ex - r * 0.06, hy - r * 0.26);
    ctx.lineTo(hx + ex + tilt * r * 0.03, hy - r * 0.58);
    ctx.lineTo(hx + ex + r * 0.1, hy - r * 0.28);
    ctx.closePath();
    ctx.fill();
  }
  circle(ctx, hx, hy, r * 0.48, L.fur);
  // cheek fluff
  ctx.fillStyle = L.fur;
  ctx.beginPath();
  ctx.moveTo(hx - r * 0.45, hy + r * 0.05);
  ctx.lineTo(hx - r * 0.62, hy + r * 0.28);
  ctx.lineTo(hx - r * 0.3, hy + r * 0.3);
  ctx.fill();
  // snout
  round(ctx, hx + r * 0.15, hy - r * 0.02, r * 0.62, r * 0.36, r * 0.17, L.belly);
  circle(ctx, hx + r * 0.74, hy + r * 0.04, r * 0.1, '#1b1530');
  // mouth and fangs
  ctx.strokeStyle = '#1b1530';
  ctx.lineWidth = r * 0.05;
  ctx.beginPath();
  ctx.moveTo(hx + r * 0.3, hy + r * 0.24);
  ctx.quadraticCurveTo(hx + r * 0.5, hy + r * 0.3, hx + r * 0.7, hy + r * 0.22);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  for (const fx of [r * 0.4, r * 0.6]) {
    ctx.beginPath();
    ctx.moveTo(hx + fx - r * 0.04, hy + r * 0.26);
    ctx.lineTo(hx + fx, hy + r * 0.38);
    ctx.lineTo(hx + fx + r * 0.04, hy + r * 0.26);
    ctx.fill();
  }
  // eyes with angry brows
  if (L.glow) {
    ctx.fillStyle = L.eye;
    ctx.shadowColor = L.eye;
    ctx.shadowBlur = r * 0.4;
  }
  for (const ex of [-r * 0.14, r * 0.14]) {
    circle(ctx, hx + ex, hy - r * 0.12, r * 0.11, L.glow ? L.eye : '#fff');
    if (!L.glow) {
      circle(ctx, hx + ex + r * 0.03, hy - r * 0.11, r * 0.08, L.eye);
      circle(ctx, hx + ex + r * 0.04, hy - r * 0.1, r * 0.04, '#1b1530');
    }
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#1b1530';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.moveTo(hx - r * 0.26, hy - r * 0.3);
  ctx.lineTo(hx - r * 0.05, hy - r * 0.2);
  ctx.moveTo(hx + r * 0.27, hy - r * 0.3);
  ctx.lineTo(hx + r * 0.06, hy - r * 0.2);
  ctx.stroke();
  // front arm, claws up
  round(ctx, r * 0.15, -r * 0.2 + armA + bob, r * 0.8, r * 0.28, r * 0.14, L.fur);
  ctx.fillStyle = '#f4f0ff';
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    const cx = r * 0.93;
    const cy = -r * 0.19 + armA + bob + k * r * 0.09;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.18, cy - r * 0.03);
    ctx.lineTo(cx, cy + r * 0.05);
    ctx.fill();
  }
}

/** a floating banshee: flowing pale dress, long teal hair, screaming face, arms reaching */
export function drawBanshee(ctx: Ctx, r: number, f: number): void {
  const lift = f ? -r * 0.1 : 0;
  ellipse(ctx, 0, r * 1.05, r * 0.55, r * 0.16, 'rgba(10,8,30,0.22)');
  // long hair streaming behind
  ctx.fillStyle = '#2c6874';
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, -r * 0.95 + lift);
  ctx.bezierCurveTo(-r * 0.9, -r * 0.9 + lift, -r * 0.9, -r * 0.2 + lift, -r * 1.35, r * 0.15 + lift);
  ctx.bezierCurveTo(-r * 1.0, r * (f ? 0.15 : 0.3) + lift, -r * 0.85, r * 0.0 + lift, -r * 0.55, r * 0.2 + lift);
  ctx.bezierCurveTo(-r * 0.6, -r * 0.2 + lift, -r * 0.35, -r * 0.4 + lift, -r * 0.2, -r * 0.95 + lift);
  ctx.fill();
  // back arm
  ctx.strokeStyle = '#bfeaf5';
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.16;
  ctx.beginPath();
  ctx.moveTo(r * 0.15, -r * 0.2 + lift);
  ctx.quadraticCurveTo(r * 0.6, -r * 0.45 + lift, r * 0.95, -r * (f ? 0.75 : 0.6) + lift);
  ctx.stroke();
  // flowing dress with a wavy hem and wisps trailing back
  ctx.fillStyle = 'rgba(215,246,255,0.93)';
  ctx.beginPath();
  ctx.moveTo(-r * 0.3, -r * 0.3 + lift);
  ctx.lineTo(r * 0.35, -r * 0.3 + lift);
  ctx.quadraticCurveTo(r * 0.7, r * 0.3 + lift, r * 0.75, r * 0.75 + lift);
  const waves = 4;
  for (let i = 0; i < waves; i++) {
    const x0 = r * 0.75 - (i * r * 1.5) / waves;
    const x1 = x0 - (r * 1.5) / waves;
    ctx.quadraticCurveTo((x0 + x1) / 2, r * (f ? 1.05 : 0.9) + lift - (i % 2) * r * 0.08, x1, r * 0.75 + lift);
  }
  ctx.quadraticCurveTo(-r * 1.15, r * 0.95 + lift, -r * 1.2, r * 0.5 + lift);
  ctx.quadraticCurveTo(-r * 0.75, r * 0.45 + lift, -r * 0.6, r * 0.2 + lift);
  ctx.quadraticCurveTo(-r * 0.5, -r * 0.1 + lift, -r * 0.3, -r * 0.3 + lift);
  ctx.fill();
  ctx.fillStyle = 'rgba(150,215,235,0.55)';
  ctx.beginPath();
  ctx.moveTo(r * 0.05, -r * 0.2 + lift);
  ctx.quadraticCurveTo(r * 0.2, r * 0.4 + lift, r * 0.05, r * 0.8 + lift);
  ctx.quadraticCurveTo(-r * 0.05, r * 0.4 + lift, r * 0.05, -r * 0.2 + lift);
  ctx.fill();
  // head
  const hx = r * 0.05;
  const hy = -r * 0.62 + lift;
  circle(ctx, hx, hy, r * 0.42, '#eafcff');
  // bangs and side strands
  ctx.fillStyle = '#2c6874';
  ctx.beginPath();
  ctx.arc(hx, hy - r * 0.04, r * 0.45, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(hx + r * 0.25, hy - r * 0.25, hx, hy - r * 0.3);
  ctx.quadraticCurveTo(hx - r * 0.25, hy - r * 0.2, hx - r * 0.45, hy);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - r * 0.44, hy - r * 0.05);
  ctx.quadraticCurveTo(hx - r * 0.55, hy + r * 0.4, hx - r * 0.35, hy + r * 0.6);
  ctx.quadraticCurveTo(hx - r * 0.3, hy + r * 0.25, hx - r * 0.3, hy);
  ctx.fill();
  // hollow eyes with a cold glint, and a screaming mouth
  ellipse(ctx, hx - r * 0.02, hy + r * 0.0, r * 0.08, r * 0.12, '#1d2a40');
  ellipse(ctx, hx + r * 0.24, hy + r * 0.0, r * 0.08, r * 0.12, '#1d2a40');
  circle(ctx, hx + r * 0.0, hy - r * 0.04, r * 0.03, '#9ff4ff');
  circle(ctx, hx + r * 0.26, hy - r * 0.04, r * 0.03, '#9ff4ff');
  ellipse(ctx, hx + r * 0.12, hy + r * 0.24, r * 0.07, r * (f ? 0.11 : 0.08), '#1d2a40');
  ellipse(ctx, hx - r * 0.12, hy + r * 0.14, r * 0.07, r * 0.04, 'rgba(120,200,230,0.5)');
  ellipse(ctx, hx + r * 0.36, hy + r * 0.14, r * 0.07, r * 0.04, 'rgba(120,200,230,0.5)');
  // front arm reaching out
  ctx.strokeStyle = '#d7f6ff';
  ctx.lineWidth = r * 0.16;
  ctx.beginPath();
  ctx.moveTo(r * 0.2, -r * 0.15 + lift);
  ctx.quadraticCurveTo(r * 0.65, -r * 0.2 + lift, r * 1.0, -r * (f ? 0.35 : 0.5) + lift);
  ctx.stroke();
}

/** Pumpkin Brute: a carved, glowing pumpkin head on a patched scarecrow body */
export function drawPumpkin(ctx: Ctx, r: number, f: number): void {
  shadow(ctx, r, 0.85);
  const bob = f ? -r * 0.05 : 0;
  // legs
  round(ctx, -r * 0.42, r * 0.45 + (f ? -r * 0.05 : 0), r * 0.3, r * 0.5, r * 0.12, '#3a2c4f');
  round(ctx, r * 0.1, r * 0.45 + (f ? 0 : -r * 0.05), r * 0.3, r * 0.5, r * 0.12, '#3a2c4f');
  round(ctx, -r * 0.48, r * 0.82, r * 0.4, r * 0.16, r * 0.08, '#2a1f3d');
  round(ctx, r * 0.06, r * 0.82, r * 0.4, r * 0.16, r * 0.08, '#2a1f3d');
  // back arm
  round(ctx, r * 0.2, -r * 0.05 + bob - (f ? r * 0.08 : 0), r * 0.75, r * 0.24, r * 0.12, '#5b3f7a');
  // patched coat
  round(ctx, -r * 0.62, -r * 0.2 + bob, r * 1.24, r * 0.82, r * 0.3, '#6b4a8f');
  round(ctx, -r * 0.4, 0 + bob, r * 0.3, r * 0.28, r * 0.05, '#4f8a5a');
  ctx.strokeStyle = '#2a1f3d';
  ctx.lineWidth = r * 0.04;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(-r * 0.36 + i * r * 0.1, -r * 0.02 + bob);
    ctx.lineTo(-r * 0.36 + i * r * 0.1, r * 0.3 + bob);
  }
  ctx.stroke();
  // straw sticking out
  ctx.strokeStyle = '#e9c46a';
  ctx.lineWidth = r * 0.05;
  ctx.beginPath();
  for (const [x, a] of [[-r * 0.55, -0.6], [r * 0.55, 0.5], [-r * 0.3, -0.2]] as [number, number][]) {
    ctx.moveTo(x, r * 0.55 + bob);
    ctx.lineTo(x + Math.sin(a) * r * 0.25, r * 0.75 + bob);
  }
  ctx.stroke();
  // pumpkin head: ribbed orange body
  const hx = r * 0.05;
  const hy = -r * 0.62 + bob;
  for (const [dx, rx, c] of [[-r * 0.32, r * 0.38, '#e8762c'], [r * 0.32, r * 0.38, '#e8762c'], [0, r * 0.42, '#ff8f3a']] as [number, number, string][]) {
    ellipse(ctx, hx + dx, hy, rx, r * 0.5, c);
  }
  ctx.strokeStyle = 'rgba(160,70,20,0.5)';
  ctx.lineWidth = r * 0.04;
  ctx.beginPath();
  ctx.ellipse(hx, hy, r * 0.2, r * 0.48, 0, 0, Math.PI * 2);
  ctx.stroke();
  // stem and leaf
  round(ctx, hx - r * 0.06, hy - r * 0.64, r * 0.12, r * 0.2, r * 0.04, '#4f6b3a');
  ctx.fillStyle = '#6fae55';
  ctx.beginPath();
  ctx.ellipse(hx + r * 0.16, hy - r * 0.56, r * 0.14, r * 0.07, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // carved face glowing from inside
  ctx.fillStyle = '#ffd34d';
  ctx.shadowColor = '#ffb020';
  ctx.shadowBlur = r * 0.3;
  for (const ex of [-r * 0.14, r * 0.26]) {
    ctx.beginPath();
    ctx.moveTo(hx + ex - r * 0.12, hy - r * 0.04);
    ctx.lineTo(hx + ex + r * 0.12, hy - r * 0.04);
    ctx.lineTo(hx + ex + (ex < 0 ? r * 0.06 : -r * 0.06), hy - r * 0.22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(hx - r * 0.24, hy + r * 0.12);
  for (let i = 0; i <= 6; i++) {
    const x = hx - r * 0.24 + i * r * 0.1;
    ctx.lineTo(x, hy + r * (i % 2 ? 0.2 : 0.12));
  }
  ctx.lineTo(hx + r * 0.36, hy + r * 0.12);
  ctx.quadraticCurveTo(hx + r * 0.06, hy + r * 0.42, hx - r * 0.24, hy + r * 0.12);
  ctx.fill();
  ctx.shadowBlur = 0;
  // front arm with a stitched glove
  round(ctx, r * 0.15, r * 0.08 + bob + (f ? r * 0.06 : 0), r * 0.8, r * 0.26, r * 0.13, '#6b4a8f');
  circle(ctx, r * 0.98, r * 0.21 + bob + (f ? r * 0.06 : 0), r * 0.17, '#c9a26b');
}

/** Necromancer: a hooded robe, glowing green eyes and a skull staff */
export function drawNecro(ctx: Ctx, r: number, f: number): void {
  shadow(ctx, r, 0.75);
  const bob = f ? -r * 0.06 : 0;
  // staff behind the arm, with a skull and green flame
  ctx.strokeStyle = '#5a3d2b';
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.moveTo(r * 0.75, r * 0.95);
  ctx.lineTo(r * 0.85, -r * 1.05 + bob);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,255,160,0.35)';
  ctx.beginPath();
  ctx.arc(r * 0.86, -r * 1.3 + bob, r * (f ? 0.42 : 0.36), 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, r * 0.86, -r * 1.22 + bob, r * 0.22, '#f1ecdf');
  round(ctx, r * 0.76, -r * 1.08 + bob, r * 0.2, r * 0.12, r * 0.03, '#f1ecdf');
  circle(ctx, r * 0.8, -r * 1.24 + bob, r * 0.06, '#1b1530');
  circle(ctx, r * 0.93, -r * 1.24 + bob, r * 0.06, '#1b1530');
  // robe flaring to the ground
  ctx.fillStyle = '#3d2a63';
  ctx.beginPath();
  ctx.moveTo(-r * 0.35, -r * 0.55 + bob);
  ctx.lineTo(r * 0.4, -r * 0.55 + bob);
  ctx.quadraticCurveTo(r * 0.75, r * 0.3, r * 0.75, r * 0.95);
  for (let i = 0; i < 4; i++) {
    const x0 = r * 0.75 - i * r * 0.38;
    ctx.lineTo(x0 - r * 0.19, r * (f ? 0.85 : 0.8));
    ctx.lineTo(x0 - r * 0.38, r * 0.95);
  }
  ctx.quadraticCurveTo(-r * 0.75, r * 0.3, -r * 0.35, -r * 0.55 + bob);
  ctx.fill();
  ctx.fillStyle = '#4c3679';
  ctx.beginPath();
  ctx.moveTo(r * 0.0, -r * 0.4 + bob);
  ctx.lineTo(r * 0.14, r * 0.9);
  ctx.lineTo(-r * 0.12, r * 0.9);
  ctx.closePath();
  ctx.fill();
  // rope belt with a little skull
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(-r * 0.5, r * 0.05 + bob, r * 1.05, r * 0.09);
  circle(ctx, -r * 0.2, r * 0.2 + bob, r * 0.09, '#f1ecdf');
  // hood
  ctx.fillStyle = '#4c3679';
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.45 + bob);
  ctx.quadraticCurveTo(-r * 0.55, -r * 1.25 + bob, r * 0.05, -r * 1.35 + bob);
  ctx.quadraticCurveTo(r * 0.6, -r * 1.2 + bob, r * 0.55, -r * 0.45 + bob);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, r * 0.1, -r * 0.82 + bob, r * 0.33, r * 0.3, '#160f24');
  // glowing eyes
  ctx.shadowColor = '#7dff9e';
  ctx.shadowBlur = r * 0.35;
  circle(ctx, r * 0.0, -r * 0.84 + bob, r * 0.07, '#9dffb6');
  circle(ctx, r * 0.22, -r * 0.84 + bob, r * 0.07, '#9dffb6');
  ctx.shadowBlur = 0;
  // bony hand on the staff
  circle(ctx, r * 0.8, -r * 0.15 + bob, r * 0.13, '#f1ecdf');
  round(ctx, r * 0.3, -r * 0.25 + bob, r * 0.5, r * 0.2, r * 0.1, '#3d2a63');
}

export function drawKind(ctx: Ctx, kind: EnemyKind, f: number, r: number): void {
  switch (kind) {
    case 'pumpkin':
      drawPumpkin(ctx, r, f);
      break;
    case 'necro':
      drawNecro(ctx, r, f);
      break;
    case 'banshee':
      drawBanshee(ctx, r, f);
      break;
    case 'werewolf':
      drawWerewolf(ctx, r, f, WOLF_LOOKS.midnight);
      break;
    case 'zombie':
      zombieBody(ctx, r, f, '#8fd16a', '#5e9a45', '#5b6fb8');
      break;
    case 'brute': {
      zombieBody(ctx, r, f, '#6fae55', '#467a38', '#8a4b3a');
      // angry brows
      ctx.strokeStyle = '#2a1f3d';
      ctx.lineWidth = r * 0.08;
      ctx.beginPath();
      const b = f ? -r * 0.06 : 0;
      ctx.moveTo(-r * 0.2, -r * 0.82 + b);
      ctx.lineTo(r * 0.12, -r * 0.7 + b);
      ctx.moveTo(r * 0.68, -r * 0.84 + b);
      ctx.lineTo(r * 0.3, -r * 0.7 + b);
      ctx.stroke();
      break;
    }
    case 'king': {
      zombieBody(ctx, r, f, '#a98ce0', '#7356b0', '#c0394b');
      const b = f ? -r * 0.06 : 0;
      // crown
      ctx.fillStyle = '#ffc93c';
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 1.0 + b);
      ctx.lineTo(-r * 0.5, -r * 1.42 + b);
      ctx.lineTo(-r * 0.25, -r * 1.2 + b);
      ctx.lineTo(0, -r * 1.5 + b);
      ctx.lineTo(r * 0.25, -r * 1.2 + b);
      ctx.lineTo(r * 0.5, -r * 1.42 + b);
      ctx.lineTo(r * 0.45, -r * 1.0 + b);
      ctx.closePath();
      ctx.fill();
      circle(ctx, 0, -r * 1.12 + b, r * 0.08, '#ff5d7a');
      break;
    }
    case 'bat': {
      shadow(ctx, r, 0.6);
      const up = f ? -1 : 0.4;
      ctx.fillStyle = '#6a4bb5';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * r * 0.4, -r * 0.2);
        ctx.quadraticCurveTo(s * r * 1.3, -r * 0.4 + up * r * 0.8, s * r * 1.75, -r * 0.1 + up * r * 0.6);
        ctx.quadraticCurveTo(s * r * 1.2, r * 0.05, s * r * 1.1, r * 0.35);
        ctx.quadraticCurveTo(s * r * 0.8, r * 0.1, s * r * 0.4, r * 0.3);
        ctx.closePath();
        ctx.fill();
      }
      circle(ctx, 0, 0, r * 0.75, '#8a68d6');
      // ears
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.4);
      ctx.lineTo(-r * 0.4, -r * 1.05);
      ctx.lineTo(-r * 0.1, -r * 0.6);
      ctx.moveTo(r * 0.55, -r * 0.4);
      ctx.lineTo(r * 0.4, -r * 1.05);
      ctx.lineTo(r * 0.1, -r * 0.6);
      ctx.fill();
      eyes(ctx, r * 0.08, -r * 0.1, r * 0.3, r * 0.2);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(-r * 0.05, r * 0.28);
      ctx.lineTo(r * 0.05, r * 0.5);
      ctx.lineTo(r * 0.14, r * 0.28);
      ctx.fill();
      break;
    }
    case 'slime':
    case 'minislime':
    case 'bigslime': {
      const [base, light] = kind === 'bigslime' ? ['#ff7eb6', '#ffc1dc'] : ['#4cc3ff', '#b5e8ff'];
      shadow(ctx, r, 1);
      const sq = f ? 0.1 : -0.04;
      const w = r * (1 + sq);
      const hgt = r * (1 - sq);
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.moveTo(-w, r * 0.85);
      ctx.bezierCurveTo(-w * 1.05, -hgt * 0.6, -w * 0.4, -hgt * 1.05, 0, -hgt * 1.05);
      ctx.bezierCurveTo(w * 0.4, -hgt * 1.05, w * 1.05, -hgt * 0.6, w, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ellipse(ctx, -w * 0.45, -hgt * 0.55, w * 0.18, hgt * 0.12, light);
      eyes(ctx, r * 0.1, -r * 0.05, r * 0.3, r * 0.18);
      blush(ctx, r * 0.1, r * 0.25, r * 0.5, r * 0.14);
      ctx.strokeStyle = '#1b1530';
      ctx.lineWidth = r * 0.07;
      ctx.beginPath();
      ctx.arc(r * 0.1, r * 0.2, r * 0.12, 0.2, Math.PI - 0.2);
      ctx.stroke();
      break;
    }
    case 'ghost': {
      shadow(ctx, r, 0.6);
      const lift = f ? -r * 0.12 : 0;
      ctx.fillStyle = 'rgba(240,244,255,0.92)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.6 + lift);
      ctx.lineTo(-r * 0.85, -r * 0.1 + lift);
      ctx.arc(0, -r * 0.1 + lift, r * 0.85, Math.PI, 0);
      ctx.lineTo(r * 0.85, r * 0.6 + lift);
      const waves = 4;
      for (let i = 0; i < waves; i++) {
        const x0 = r * 0.85 - (i * r * 1.7) / waves;
        const x1 = x0 - (r * 1.7) / waves;
        ctx.quadraticCurveTo((x0 + x1) / 2, r * (f ? 1.05 : 0.85) + lift, x1, r * 0.6 + lift);
      }
      ctx.fill();
      ellipse(ctx, r * 0.0, -r * 0.2 + lift, r * 0.13, r * 0.2, '#2a2340');
      ellipse(ctx, r * 0.45, -r * 0.2 + lift, r * 0.13, r * 0.2, '#2a2340');
      blush(ctx, r * 0.22, r * 0.08 + lift, r * 0.36, r * 0.12);
      ellipse(ctx, r * 0.22, r * 0.2 + lift, r * 0.1, r * 0.12, '#2a2340');
      break;
    }
    case 'mummy': {
      shadow(ctx, r);
      const bob = f ? -r * 0.06 : 0;
      round(ctx, r * 0.15, -r * 0.1 + bob, r * 1.0, r * 0.3, r * 0.15, '#e8dcc0');
      round(ctx, -r * 0.75, -r * 1.15 + bob, r * 1.5, r * 2.05, r * 0.6, '#efe4c8');
      ctx.strokeStyle = '#cbbd9a';
      ctx.lineWidth = r * 0.09;
      for (let i = 0; i < 6; i++) {
        const y = -r * 0.95 + i * r * 0.33 + bob;
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, y + (i % 2 ? r * 0.08 : -r * 0.06));
        ctx.lineTo(r * 0.7, y + (i % 2 ? -r * 0.06 : r * 0.08));
        ctx.stroke();
      }
      // eye gap with one glowing eye
      round(ctx, -r * 0.45, -r * 0.62 + bob, r * 1.1, r * 0.34, r * 0.17, '#2a2340');
      circle(ctx, r * 0.32, -r * 0.45 + bob, r * 0.12, '#ffd34d');
      circle(ctx, -r * 0.1, -r * 0.45 + bob, r * 0.07, '#ffd34d');
      round(ctx, r * 0.1, r * 0.05 - (f ? r * 0.08 : 0) + bob, r * 0.95, r * 0.28, r * 0.14, '#f6edd6');
      break;
    }
  }
}

/** cached images, keyed by kind / frame / flash, rebuilt when the zoom changes */
export class Sprites {
  private cache = new Map<string, HTMLCanvasElement>();
  private zoom = 0;

  setZoom(z: number): void {
    if (Math.abs(z - this.zoom) < 1e-3) return;
    this.zoom = z;
    this.cache.clear();
  }

  get(kind: EnemyKind, frame: number, flash: boolean, angry = false): { img: HTMLCanvasElement; half: number } {
    const k = `${kind}:${frame}:${flash ? 1 : 0}:${angry ? 1 : 0}`;
    const r = ENEMIES[kind].r;
    const halfWorld = r * 1.9;
    let img = this.cache.get(k);
    if (!img) {
      const px = Math.ceil(halfWorld * 2 * this.zoom);
      img = document.createElement('canvas');
      img.width = img.height = px;
      const ctx = img.getContext('2d')!;
      ctx.translate(px / 2, px / 2);
      ctx.scale(this.zoom, this.zoom);
      drawKind(ctx, kind, frame, r);
      if (flash || angry) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = flash ? 'rgba(255,255,255,0.85)' : 'rgba(255,40,70,0.3)';
        ctx.fillRect(0, 0, px, px);
      }
      this.cache.set(k, img);
    }
    return { img, half: halfWorld };
  }
}

/** the hero: a small kid in a hoodie with a big round head */
export function drawHero(ctx: Ctx, r: number, t: number, moving: boolean, hurt: boolean): void {
  const step = moving ? Math.sin(t * 14) : 0;
  const bob = moving ? -Math.abs(step) * r * 0.12 : Math.sin(t * 3) * r * 0.03;
  shadow(ctx, r, 0.75);
  // feet
  round(ctx, -r * 0.5 + step * r * 0.15, r * 0.6, r * 0.42, r * 0.32, r * 0.15, '#2c2f5c');
  round(ctx, r * 0.08 - step * r * 0.15, r * 0.6, r * 0.42, r * 0.32, r * 0.15, '#2c2f5c');
  // cape
  ctx.fillStyle = '#ff5d7a';
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.15 + bob);
  ctx.quadraticCurveTo(-r * 1.15, r * 0.4 + bob, -r * 0.9 - step * r * 0.1, r * 0.75 + bob);
  ctx.lineTo(r * 0.1, r * 0.45 + bob);
  ctx.closePath();
  ctx.fill();
  // body
  round(ctx, -r * 0.6, -r * 0.2 + bob, r * 1.2, r * 0.95, r * 0.4, '#5a8dff');
  round(ctx, -r * 0.15, r * 0.15 + bob, r * 0.5, r * 0.25, r * 0.1, '#4774dd');
  // head
  circle(ctx, 0, -r * 0.65 + bob, r * 0.72, hurt ? '#ffd0d0' : '#ffd9b8');
  // hair
  ctx.fillStyle = '#4a3326';
  ctx.beginPath();
  ctx.arc(0, -r * 0.72 + bob, r * 0.74, Math.PI * 1.05, Math.PI * 1.95);
  ctx.quadraticCurveTo(r * 0.3, -r * 1.0 + bob, -r * 0.05, -r * 0.95 + bob);
  ctx.quadraticCurveTo(-r * 0.4, -r * 0.9 + bob, -r * 0.7, -r * 0.6 + bob);
  ctx.fill();
  eyes(ctx, r * 0.2, -r * 0.6 + bob, r * 0.22, r * 0.14);
  blush(ctx, r * 0.2, -r * 0.35 + bob, r * 0.38, r * 0.1);
  ctx.strokeStyle = '#4a2a20';
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.arc(r * 0.22, -r * 0.4 + bob, r * 0.1, 0.2, Math.PI - 0.2);
  ctx.stroke();
}
