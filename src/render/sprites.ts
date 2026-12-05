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

function drawKind(ctx: Ctx, kind: EnemyKind, f: number, r: number): void {
  switch (kind) {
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

  get(kind: EnemyKind, frame: number, flash: boolean): { img: HTMLCanvasElement; half: number } {
    const k = `${kind}:${frame}:${flash ? 1 : 0}`;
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
      if (flash) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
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
