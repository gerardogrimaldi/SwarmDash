// Model sheet (dev only): open /preview.html to see every monster, animated.
import { ENEMIES } from './core/defs.ts';
import type { EnemyKind } from './core/defs.ts';
import { HERO_R } from './core/defs.ts';
import { WOLF_LOOKS, drawBanshee, drawHero, drawKind, drawNecro, drawPumpkin, drawWerewolf } from './render/sprites.ts';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const W = 1100;
const H = 860;
const dpr = Math.min(2, window.devicePixelRatio || 1);
canvas.width = W * dpr;
canvas.height = H * dpr;
canvas.style.width = `${W}px`;
canvas.style.height = `${H}px`;

const LINEUP: (EnemyKind | 'hero')[] = ['hero', 'zombie', 'bat', 'slime', 'ghost', 'mummy', 'brute', 'pumpkin', 'necro', 'bigslime', 'werewolf', 'king', 'banshee'];

function label(text: string, x: number, y: number, size = 16, color = '#eef0ff'): void {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px Fredoka, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

function frame(t: number): void {
  const f = Math.floor(t / 250) % 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#2a3058';
  ctx.fillRect(0, 0, W, H);

  label('New bosses', W / 2, 40, 26);
  const cards: [string, (c: CanvasRenderingContext2D) => void][] = [
    ['1:00 Pumpkin Brute', (c) => drawPumpkin(c, 24, f)],
    ['2:00 Necromancer', (c) => drawNecro(c, 20, f)],
    ['3:00 Werewolf', (c) => drawWerewolf(c, 28, f, WOLF_LOOKS.midnight)],
    ['4:40 Banshee', (c) => drawBanshee(c, 26, f)],
  ];
  cards.forEach(([name, draw], i) => {
    const x = 140 + i * 274;
    ctx.fillStyle = '#2d335e';
    ctx.beginPath();
    ctx.roundRect(x - 130, 66, 260, 370, 24);
    ctx.fill();
    ctx.save();
    ctx.translate(x - 10, 290);
    ctx.scale(2.7, 2.7);
    draw(ctx);
    ctx.restore();
    label(name, x, 420, 18);
  });

  label('Real sizes in the game', W / 2, 500, 22);
  let x = 30;
  const y = 700;
  for (const k of LINEUP) {
    const r = k === 'hero' ? HERO_R : ENEMIES[k].r;
    const w = Math.max(r * 2.6 * 1.45, 44);
    const cx = x + w / 2;
    ctx.save();
    ctx.translate(cx, y);
    ctx.scale(1.45, 1.45);
    if (k === 'hero') drawHero(ctx, r, t / 1000, true, false);
    else drawKind(ctx, k, f, r);
    ctx.restore();
    label(k === 'hero' ? 'You' : ENEMIES[k].name, cx, y + r * 1.45 + 32, 12, '#b7bbe6');
    x += w + 8;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
