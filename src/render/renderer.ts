import { BLADES, ENEMIES, POUNCE, RUN_TIME, SLAM, WAIL, WEAPONS } from '../core/defs.ts';
import type { Game, GameEvent } from '../core/game.ts';
import { Sprites, drawHero } from './sprites.ts';
import { baseY, cover, decoIn, drawDeco, hash, isFlat } from './decor.ts';
import type { Enemy } from '../core/game.ts';

/** the short side of the screen shows this many world units */
export const VIEW_SHORT = 420;
const TILE = 64;

interface Num { x: number; y: number; v: number; t: number }
interface Part { x: number; y: number; vx: number; vy: number; t: number; life: number; color: string; r: number }
interface Ring { x: number; y: number; r: number; t: number; kind: 'pulse' | 'boom' }
interface Zap { pts: { x: number; y: number }[]; t: number }
interface Warn { x: number; y: number; r: number; t: number; dur: number }
interface Line { x: number; y: number; a: number; len: number; w: number; t: number; dur: number }
interface Slash { a: number; r: number; arc: number; t: number; dir: number }

const SLASH_TIME = 0.22;
const BOLT_SPARKS = ['#ffd34d', '#ff8af0', '#c9a2ff', '#ffffff'];

const KILL_COLORS: Record<string, string> = {
  zombie: '#8fd16a', brute: '#6fae55', king: '#a98ce0', bat: '#8a68d6', slime: '#4cc3ff',
  minislime: '#4cc3ff', bigslime: '#ff7eb6', ghost: '#f0f4ff', mummy: '#efe4c8', werewolf: '#8a7fc0',
};

export class Renderer {
  readonly sprites = new Sprites();
  private nums: Num[] = [];
  private parts: Part[] = [];
  private rings: Ring[] = [];
  private zaps: Zap[] = [];
  private slashes: Slash[] = [];
  private warns: Warn[] = [];
  private screams: Warn[] = [];
  private lines: Line[] = [];
  private bannerColor = '#ff5d7a';
  private swing = 1;
  private shake = 0;
  private hurtGlow = 0;
  private bossName = '';
  private bossAt = -10;

  /** css px per world unit for a screen of this size */
  static zoomFor(cw: number, ch: number): number {
    return Math.min(cw, ch) / VIEW_SHORT;
  }

  handle(events: GameEvent[], now: number): void {
    for (const e of events) {
      switch (e.type) {
        case 'hit':
          if (this.nums.length < 70) this.nums.push({ x: e.x + (Math.random() - 0.5) * 8, y: e.y, v: e.dmg, t: 0 });
          break;
        case 'kill': {
          const c = KILL_COLORS[e.kind] ?? '#fff';
          const n = ENEMIES[e.kind].boss ? 40 : 7;
          for (let i = 0; i < n && this.parts.length < 400; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 40 + Math.random() * (ENEMIES[e.kind].boss ? 200 : 90);
            this.parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, t: 0, life: 0.45 + Math.random() * 0.3, color: c, r: 2 + Math.random() * 2.5 });
          }
          if (ENEMIES[e.kind].boss) this.shake = 0.5;
          break;
        }
        case 'pulse':
          this.rings.push({ x: e.x, y: e.y, r: e.r, t: 0, kind: 'pulse' });
          break;
        case 'boom':
          this.rings.push({ x: e.x, y: e.y, r: e.r, t: 0, kind: 'boom' });
          this.shake = Math.max(this.shake, 0.12);
          break;
        case 'slash':
          // alternate the swing direction each time, like a real sword
          this.swing = -this.swing;
          this.slashes.push({ a: e.a, r: e.r, arc: e.arc, t: 0, dir: this.swing });
          break;
        case 'spark':
          for (let i = 0; i < 7 && this.parts.length < 400; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 50 + Math.random() * 110;
            this.parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.25 + Math.random() * 0.2, color: BOLT_SPARKS[i % 4], r: 1.5 + Math.random() * 1.8 });
          }
          break;
        case 'zap':
          this.zaps.push({ pts: e.pts, t: 0 });
          break;
        case 'hurt':
          this.shake = Math.max(this.shake, 0.18);
          this.hurtGlow = 1;
          break;
        case 'boss':
          this.bossName = `${ENEMIES[e.kind].name} is coming!`;
          this.bannerColor = '#ff5d7a';
          this.bossAt = now;
          break;
        case 'angry':
          this.bossName = `${ENEMIES[e.kind].name} is furious!`;
          this.bannerColor = '#ffb347';
          this.bossAt = now;
          this.shake = Math.max(this.shake, 0.3);
          for (let i = 0; i < 24 && this.parts.length < 400; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 60 + Math.random() * 140;
            this.parts.push({ x: e.x, y: e.y - 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.6, color: '#ff4d6a', r: 2.5 });
          }
          break;
        case 'warn':
          this.warns.push({ x: e.x, y: e.y, r: e.r, t: 0, dur: e.dur });
          break;
        case 'line':
          this.lines.push({ x: e.x, y: e.y, a: e.a, len: e.len, w: e.w, t: 0, dur: e.dur });
          break;
        case 'rise':
          // dirt bursts out as a zombie climbs up
          for (let i = 0; i < 12 && this.parts.length < 400; i++) {
            const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
            const sp = 60 + Math.random() * 90;
            this.parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.55, color: i % 3 ? '#5a4a3a' : '#9dffb6', r: 2 + Math.random() * 2.5 });
          }
          break;
        case 'scream':
          this.screams.push({ x: e.x, y: e.y, r: e.r, t: 0, dur: e.dur });
          this.shake = Math.max(this.shake, 0.25);
          break;
        case 'land':
          this.shake = Math.max(this.shake, 0.35);
          this.rings.push({ x: e.x, y: e.y, r: e.r, t: 0, kind: 'pulse' });
          for (let i = 0; i < 22 && this.parts.length < 400; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 60 + Math.random() * 120;
            this.parts.push({ x: e.x + Math.cos(a) * 20, y: e.y + Math.sin(a) * 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.5 - 40, t: 0, life: 0.5, color: '#7a7fb0', r: 3 + Math.random() * 3 });
          }
          break;
      }
    }
  }

  private update(dt: number): void {
    for (const n of this.nums) n.t += dt;
    this.nums = this.nums.filter((n) => n.t < 0.6);
    for (const p of this.parts) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-4 * dt);
      p.vy = p.vy * Math.exp(-4 * dt) + 160 * dt;
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < 0.35);
    for (const w of this.warns) w.t += dt;
    this.warns = this.warns.filter((w) => w.t < w.dur);
    for (const l of this.lines) l.t += dt;
    this.lines = this.lines.filter((l) => l.t < l.dur);
    for (const w of this.screams) w.t += dt;
    this.screams = this.screams.filter((w) => w.t < w.dur);
    for (const sl of this.slashes) sl.t += dt;
    this.slashes = this.slashes.filter((sl) => sl.t < SLASH_TIME);
    for (const z of this.zaps) z.t += dt;
    this.zaps = this.zaps.filter((z) => z.t < 0.18);
    this.shake = Math.max(0, this.shake - dt);
    this.hurtGlow = Math.max(0, this.hurtGlow - dt * 3);
  }

  render(ctx: CanvasRenderingContext2D, g: Game, cw: number, ch: number, dpr: number, now: number, dt: number): void {
    this.update(dt);
    const zoom = Renderer.zoomFor(cw, ch);
    this.sprites.setZoom(zoom * dpr);
    const h = g.hero;
    const sx = this.shake > 0 ? (Math.random() - 0.5) * 10 * this.shake : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * 10 * this.shake : 0;
    const vw = cw / zoom;
    const vh = ch / zoom;
    const camX = h.x - vw / 2 + sx;
    const camY = h.y - vh / 2 + sy;
    const k = zoom * dpr;
    ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);

    this.drawGround(ctx, camX, camY, vw, vh);
    // scenery: tall things reach up to ~110 units above their base, so look a bit below the screen
    const decos = decoIn(camX - 60, camY - 20, camX + vw + 60, camY + vh + 120);
    for (const d of decos) if (isFlat(d)) drawDeco(ctx, d);

    // pickups under everything
    for (const p of g.pickups) {
      if (Math.abs(p.x - h.x) > vw / 2 + 20 || Math.abs(p.y - h.y) > vh / 2 + 20) continue;
      if (p.kind === 'gem') this.gem(ctx, p.x, p.y, p.value, now);
      else if (p.kind === 'heart') this.heart(ctx, p.x, p.y, now);
      else if (p.kind === 'chest') this.chest(ctx, p.x, p.y, now);
      else this.magnetIcon(ctx, p.x, p.y, now);
    }

    // boss attack warnings: a red zone that fills up until the hit lands
    for (const w of this.warns) {
      const u = w.t / w.dur;
      ctx.fillStyle = 'rgba(255,50,80,0.16)';
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,50,80,${0.18 + 0.2 * u})`;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,90,110,${0.6 + 0.4 * Math.sin(now * 30)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // charge warnings: a red lane that fills up toward the far end
    for (const l of this.lines) {
      const u = l.t / l.dur;
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.a);
      ctx.fillStyle = 'rgba(255,50,80,0.16)';
      ctx.beginPath();
      ctx.roundRect(0, -l.w / 2, l.len, l.w, l.w / 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,50,80,${0.2 + 0.2 * u})`;
      ctx.beginPath();
      ctx.roundRect(0, -l.w / 2, Math.max(l.w, l.len * u), l.w, l.w / 2);
      ctx.fill();
      // arrow heads along the lane
      ctx.fillStyle = `rgba(255,120,130,${0.5 + 0.4 * Math.sin(now * 25)})`;
      for (let x = 30; x < l.len - 10; x += 46) {
        ctx.beginPath();
        ctx.moveTo(x, -8);
        ctx.lineTo(x + 12, 0);
        ctx.lineTo(x, 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // shockwave rings sit on the ground
    for (const r of this.rings) {
      if (r.kind !== 'pulse') continue;
      const u = r.t / 0.35;
      ctx.strokeStyle = `rgba(160,230,255,${0.7 * (1 - u)})`;
      ctx.lineWidth = 6 * (1 - u) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * (0.4 + 0.6 * u), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(160,230,255,${0.12 * (1 - u)})`;
      ctx.fill();
    }

    // bomb shadows
    for (const b of g.bombs) {
      ctx.fillStyle = 'rgba(10,8,30,0.25)';
      ctx.beginPath();
      ctx.ellipse(b.x1, b.y1, b.r * 0.35 * b.t + 4, b.r * 0.15 * b.t + 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // monsters, hero and standing scenery, back to front
    const margin = 60;
    type Item = { y: number; e?: Enemy; d?: (typeof decos)[number] };
    const items: Item[] = [];
    for (const e of g.enemies) {
      if (Math.abs(e.x - h.x) < vw / 2 + margin && Math.abs(e.y - h.y) < vh / 2 + margin) items.push({ y: e.y, e });
    }
    for (const d of decos) if (!isFlat(d)) items.push({ y: baseY(d), d });
    items.push({ y: h.y });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.d) {
        // see-through when the hero is behind it, so you never lose track of yourself
        const c = cover(it.d);
        const behind = c && Math.abs(h.x - it.d.x) < c[0] + 6 && h.y < it.d.y && h.y > it.d.y - c[1] - 6;
        if (behind) ctx.globalAlpha = 0.4;
        drawDeco(ctx, it.d);
        ctx.globalAlpha = 1;
        continue;
      }
      const e = it.e;
      if (!e) {
        this.drawHeroAt(ctx, g, now);
        continue;
      }
      const frame = Math.floor(now * (e.kind === 'bat' ? 8 : 4) + e.seed) % 2;
      const { img, half } = this.sprites.get(e.kind, frame, e.flash > 0, !!e.angry);
      const face = h.x < e.x ? -1 : 1;
      // boss poses: crouch before a pounce, arc through the air, fade in and out, tremble before a scream
      let sqx = 1;
      let sqy = 1;
      let lift = 0;
      let jig = 0;
      const mt = e.mt ?? 0;
      if (e.mode === 'crouch') {
        sqx = 1.14;
        sqy = 0.8;
        jig = (Math.random() - 0.5) * 2;
      } else if (e.mode === 'leap') {
        const md = e.md ?? POUNCE.leap;
        lift = Math.sin(Math.PI * Math.min(1, 1 - mt / md)) * (e.kind === 'king' ? SLAM.height : POUNCE.height);
      } else if (e.mode === 'aim') {
        sqx = 1.08;
        sqy = 0.9;
        jig = (Math.random() - 0.5) * 3;
      } else if (e.mode === 'dash') {
        if (this.parts.length < 400) {
          this.parts.push({ x: e.x + (Math.random() - 0.5) * e.r, y: e.y + e.r * 0.6, vx: (Math.random() - 0.5) * 40, vy: -20, t: 0, life: 0.4, color: '#e8762c', r: 2.5 + Math.random() * 2 });
        }
      } else if (e.mode === 'vanish') {
        ctx.globalAlpha = Math.max(0, mt / WAIL.vanish);
      } else if (e.mode === 'appear') {
        ctx.globalAlpha = 1 - Math.max(0, mt / WAIL.appear);
      } else if (e.mode === 'wind') {
        jig = (Math.random() - 0.5) * 4;
      }
      ctx.save();
      ctx.translate(e.x + jig, e.y + e.r - lift);
      ctx.scale(face * sqx, sqy);
      ctx.translate(0, -e.r);
      ctx.drawImage(img, -half, -half, half * 2, half * 2);
      ctx.restore();
      ctx.globalAlpha = 1;
      if (e.mode === 'dizzy') {
        // stars circling its head
        for (let k = 0; k < 3; k++) {
          const a = now * 6 + (k * Math.PI * 2) / 3;
          ctx.fillStyle = '#ffd34d';
          ctx.font = '700 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('★', e.x + Math.cos(a) * e.r * 0.8, e.y - e.r * 1.6 + Math.sin(a) * 5);
        }
      } else if (e.mode === 'cast') {
        // green spell glow around the necromancer
        const u = 1 - (e.mt ?? 0) / (e.md ?? 1);
        ctx.strokeStyle = `rgba(140,255,170,${0.4 + 0.5 * u})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y - e.r * 0.3, e.r * (1.2 + u * 0.8), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // blades
    const bl = g.weaponLevel('blades');
    if (bl > 0) {
      const n = BLADES.count[bl - 1];
      const rad = BLADES.radius[bl - 1];
      for (let i = 0; i < n; i++) {
        const a = g.bladeAngle + (i / n) * Math.PI * 2;
        ctx.save();
        ctx.translate(h.x + Math.cos(a) * rad, h.y + Math.sin(a) * rad);
        ctx.rotate(a + Math.PI / 2 + now * 10);
        ctx.fillStyle = '#e9edff';
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.quadraticCurveTo(6, -2, 0, 13);
        ctx.quadraticCurveTo(-6, -2, 0, -13);
        ctx.fill();
        ctx.fillStyle = '#9aa6e8';
        ctx.fillRect(-4, -1.5, 8, 3);
        ctx.restore();
      }
    }

    // bolts
    this.drawBolts(ctx, g, now, dt);
    this.drawSlashes(ctx, g);

    // bombs in the air
    for (const b of g.bombs) {
      const x = b.x0 + (b.x1 - b.x0) * b.t;
      const y = b.y0 + (b.y1 - b.y0) * b.t - Math.sin(Math.PI * b.t) * 70;
      ctx.fillStyle = '#2c2f5c';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(x + 4, y - 6, 2.5 + Math.random() * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // explosions
    for (const r of this.rings) {
      if (r.kind !== 'boom') continue;
      const u = r.t / 0.35;
      ctx.fillStyle = `rgba(255,190,80,${0.55 * (1 - u)})`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * (0.5 + 0.5 * u), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,250,210,${0.8 * (1 - u)})`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * 0.45 * (1 - u), 0, Math.PI * 2);
      ctx.fill();
    }

    // banshee screams: a ring that sweeps outward
    for (const w of this.screams) {
      const u = w.t / w.dur;
      const rr = w.r * u;
      ctx.strokeStyle = `rgba(160,240,255,${0.35 * (1 - u)})`;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.arc(w.x, w.y, Math.max(1, rr - 8), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(240,255,255,${0.9 * (1 - u * 0.6)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w.x, w.y, Math.max(1, rr), 0, Math.PI * 2);
      ctx.stroke();
    }

    // lightning
    for (const z of this.zaps) {
      const a = 1 - z.t / 0.18;
      for (const [w, c] of [[6, `rgba(140,200,255,${0.4 * a})`], [2.2, `rgba(255,255,255,${a})`]] as [number, string][]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < z.pts.length - 1; i++) {
          const p = z.pts[i];
          const q = z.pts[i + 1];
          if (i === 0) ctx.moveTo(p.x, p.y);
          for (let s = 1; s <= 4; s++) {
            const u = s / 4;
            const j = s < 4 ? (hash(i * 7 + s, Math.floor(z.t * 60)) - 0.5) * 14 : 0;
            ctx.lineTo(p.x + (q.x - p.x) * u + j, p.y + (q.y - p.y) * u + j);
          }
        }
        ctx.stroke();
      }
    }

    // particles and damage numbers
    for (const p of this.parts) {
      ctx.globalAlpha = 1 - p.t / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const n of this.nums) {
      const u = n.t / 0.6;
      ctx.globalAlpha = 1 - u * u;
      ctx.font = `700 ${n.v >= 40 ? 13 : 10}px Fredoka, system-ui, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(20,16,50,0.8)';
      ctx.strokeText(String(n.v), n.x, n.y - u * 18);
      ctx.fillStyle = n.v >= 40 ? '#ffd34d' : '#fff';
      ctx.fillText(String(n.v), n.x, n.y - u * 18);
    }
    ctx.globalAlpha = 1;

    // screen space: hurt glow and HUD
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.hurtGlow > 0) {
      const gr = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
      gr.addColorStop(0, 'rgba(255,40,80,0)');
      gr.addColorStop(1, `rgba(255,40,80,${0.35 * this.hurtGlow})`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, cw, ch);
    }
    this.hud(ctx, g, cw, ch, now);
  }

  /** magic bolts: a glowing orb with a spinning star inside and a sparkly trail */
  private drawBolts(ctx: CanvasRenderingContext2D, g: Game, now: number, dt: number): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of g.bullets) {
      const s = Math.hypot(b.vx, b.vy) || 1;
      const ux = b.vx / s;
      const uy = b.vy / s;
      // tapered comet tail
      const tail = ctx.createLinearGradient(b.x, b.y, b.x - ux * 30, b.y - uy * 30);
      tail.addColorStop(0, 'rgba(255,120,240,0.55)');
      tail.addColorStop(1, 'rgba(120,80,255,0)');
      ctx.fillStyle = tail;
      ctx.beginPath();
      ctx.moveTo(b.x + uy * 6, b.y - ux * 6);
      ctx.lineTo(b.x - ux * 30, b.y - uy * 30);
      ctx.lineTo(b.x - uy * 6, b.y + ux * 6);
      ctx.closePath();
      ctx.fill();
      // halo
      const halo = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 15);
      halo.addColorStop(0, 'rgba(255,200,255,0.9)');
      halo.addColorStop(0.4, 'rgba(220,110,255,0.45)');
      halo.addColorStop(1, 'rgba(120,60,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 15, 0, Math.PI * 2);
      ctx.fill();
      // sparkles left behind
      if (dt > 0 && this.parts.length < 400 && Math.random() < 0.6) {
        this.parts.push({
          x: b.x - ux * 6 + (Math.random() - 0.5) * 6, y: b.y - uy * 6 + (Math.random() - 0.5) * 6,
          vx: -ux * 30 + (Math.random() - 0.5) * 30, vy: -uy * 30 + (Math.random() - 0.5) * 30,
          t: 0, life: 0.3 + Math.random() * 0.2, color: BOLT_SPARKS[Math.floor(Math.random() * 4)], r: 1 + Math.random() * 1.5,
        });
      }
    }
    ctx.restore();
    // spinning star core
    for (const b of g.bullets) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(now * 12 + b.x * 0.01);
      ctx.fillStyle = '#fffbe6';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 6.5 : 2.2;
        const a = (i / 8) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /** sword swings: a bright crescent that sweeps across the arc, following the hero */
  private drawSlashes(ctx: CanvasRenderingContext2D, g: Game): void {
    const h = g.hero;
    for (const sl of this.slashes) {
      const u = sl.t / SLASH_TIME;
      const sweep = 1 - Math.pow(1 - Math.min(1, u * 1.6), 3); // fast start, eases out
      const fade = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
      const start = sl.a - sl.arc * sl.dir;
      const end = start + 2 * sl.arc * sl.dir * sweep;
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      const outer = sl.r;
      const inner = sl.r * 0.5;
      // body of the swing
      ctx.fillStyle = `rgba(200,225,255,${0.35 * fade})`;
      ctx.beginPath();
      ctx.arc(h.x, h.y, outer, lo, hi);
      ctx.arc(h.x, h.y, inner, hi, lo, true);
      ctx.closePath();
      ctx.fill();
      // bright leading part
      const lead = 0.45;
      const a0 = sl.dir > 0 ? Math.max(lo, end - lead) : end;
      const a1 = sl.dir > 0 ? end : Math.min(hi, end + lead);
      ctx.fillStyle = `rgba(255,255,255,${0.75 * fade})`;
      ctx.beginPath();
      ctx.arc(h.x, h.y, outer, a0, a1);
      ctx.arc(h.x, h.y, outer * 0.72, a1, a0, true);
      ctx.closePath();
      ctx.fill();
      // sharp outer edge
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * fade})`;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(h.x, h.y, outer, lo, hi);
      ctx.stroke();
    }
  }

  private drawHeroAt(ctx: CanvasRenderingContext2D, g: Game, now: number): void {
    const h = g.hero;
    ctx.save();
    ctx.translate(h.x, h.y);
    if (h.face < 0) ctx.scale(-1, 1);
    drawHero(ctx, h.r, now, h.moving, h.hurt > 0);
    ctx.restore();
    this.bar(ctx, h.x, h.y + h.r + 9, 30, h.hp / g.maxHp, h.hp / g.maxHp > 0.35 ? '#5ee08a' : '#ff5d7a');
  }

  private bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, u: number, color: string): void {
    ctx.fillStyle = 'rgba(15,12,40,0.7)';
    ctx.beginPath();
    ctx.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y, Math.max(0, w * Math.min(1, u)), 4, 2);
    ctx.fill();
  }

  private drawGround(ctx: CanvasRenderingContext2D, camX: number, camY: number, vw: number, vh: number): void {
    ctx.fillStyle = '#2a3058';
    ctx.fillRect(camX - 2, camY - 2, vw + 4, vh + 4);
    const x0 = Math.floor(camX / TILE);
    const y0 = Math.floor(camY / TILE);
    const x1 = Math.ceil((camX + vw) / TILE);
    const y1 = Math.ceil((camY + vh) / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      for (let ty = y0; ty <= y1; ty++) {
        const x = tx * TILE;
        const y = ty * TILE;
        if ((tx + ty) % 2 === 0) {
          ctx.fillStyle = '#2d335e';
          ctx.fillRect(x, y, TILE, TILE);
        }
        const r = hash(tx, ty);
        if (r < 0.28) {
          // grass tuft
          const gx = x + hash(tx + 9, ty) * TILE;
          const gy = y + hash(tx, ty + 9) * TILE;
          ctx.strokeStyle = '#3d4a7a';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(gx - 4, gy);
          ctx.lineTo(gx - 6, gy - 6);
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx, gy - 8);
          ctx.moveTo(gx + 4, gy);
          ctx.lineTo(gx + 6, gy - 6);
          ctx.stroke();
        } else if (r < 0.36) {
          // pebbles
          ctx.fillStyle = '#39406f';
          const gx = x + hash(tx + 5, ty) * TILE;
          const gy = y + hash(tx, ty + 5) * TILE;
          ctx.beginPath();
          ctx.arc(gx, gy, 3, 0, Math.PI * 2);
          ctx.arc(gx + 6, gy + 2, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  private gem(ctx: CanvasRenderingContext2D, x: number, y: number, v: number, now: number): void {
    const [c, l] = v >= 20 ? ['#ff8a3d', '#ffd0a8'] : v >= 5 ? ['#b06bff', '#e2c6ff'] : v >= 2 ? ['#3ee089', '#b9ffd8'] : ['#4cc3ff', '#c4ecff'];
    const s = v >= 20 ? 7 : v >= 5 ? 6 : 4.5;
    const b = Math.sin(now * 4 + x * 0.1) * 1.2;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 1.3 + b);
    ctx.lineTo(x + s, y + b);
    ctx.lineTo(x, y + s * 1.3 + b);
    ctx.lineTo(x - s, y + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = l;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 1.3 + b);
    ctx.lineTo(x + s * 0.45, y - s * 0.2 + b);
    ctx.lineTo(x - s * 0.2, y + b);
    ctx.closePath();
    ctx.fill();
  }

  private heart(ctx: CanvasRenderingContext2D, x: number, y: number, now: number): void {
    const s = 7 + Math.sin(now * 6) * 0.8;
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.4, x, y - s * 0.45);
    ctx.bezierCurveTo(x + s * 0.7, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(x - s * 0.5, y - s * 0.45, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  private chest(ctx: CanvasRenderingContext2D, x: number, y: number, now: number): void {
    const b = Math.sin(now * 4) * 1.5;
    // glow so you notice it
    const g = ctx.createRadialGradient(x, y + b, 2, x, y + b, 24);
    g.addColorStop(0, 'rgba(255,215,90,0.5)');
    g.addColorStop(1, 'rgba(255,215,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y + b, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4b2e';
    ctx.beginPath();
    ctx.roundRect(x - 11, y - 4 + b, 22, 13, 2);
    ctx.fill();
    ctx.fillStyle = '#9a6038';
    ctx.beginPath();
    ctx.roundRect(x - 11, y - 12 + b, 22, 9, [6, 6, 1, 1]);
    ctx.fill();
    ctx.fillStyle = '#ffc93c';
    ctx.fillRect(x - 11, y - 5 + b, 22, 2.5);
    ctx.fillRect(x - 2.5, y - 7 + b, 5, 7);
  }

  private magnetIcon(ctx: CanvasRenderingContext2D, x: number, y: number, now: number): void {
    const b = Math.sin(now * 5) * 1.5;
    ctx.lineWidth = 5;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.arc(x, y + b, 7, Math.PI, 0, true);
    ctx.stroke();
    ctx.strokeStyle = '#e9edff';
    ctx.beginPath();
    ctx.moveTo(x - 7, y + b);
    ctx.lineTo(x - 7, y - 5 + b);
    ctx.moveTo(x + 7, y + b);
    ctx.lineTo(x + 7, y - 5 + b);
    ctx.stroke();
  }

  private hud(ctx: CanvasRenderingContext2D, g: Game, cw: number, ch: number, now: number): void {
    const top = 10;
    const pad = 12;
    // xp bar
    const w = cw - pad * 2;
    ctx.fillStyle = 'rgba(15,12,40,0.75)';
    ctx.beginPath();
    ctx.roundRect(pad, top, w, 18, 9);
    ctx.fill();
    const u = Math.min(1, g.xp / g.xpNeed);
    const grad = ctx.createLinearGradient(pad, 0, pad + w, 0);
    grad.addColorStop(0, '#4cc3ff');
    grad.addColorStop(1, '#b06bff');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(pad + 2, top + 2, Math.max(0, (w - 4) * u), 14, 7);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.font = '700 14px Fredoka, system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(`LV ${g.level}`, pad + 9, top + 9.5);

    // clock counts down to the end of the run
    const left = Math.max(0, RUN_TIME - g.time);
    const mm = Math.floor(left / 60);
    const ss = Math.floor(left % 60);
    ctx.textAlign = 'center';
    ctx.font = '700 24px Fredoka, system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(15,12,40,0.6)';
    const clock = `${mm}:${String(ss).padStart(2, '0')}`;
    ctx.strokeText(clock, cw / 2, top + 40);
    ctx.fillStyle = left < 30 ? '#ffd34d' : '#fff';
    ctx.fillText(clock, cw / 2, top + 40);

    ctx.font = '600 17px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.strokeText(`💀 ${g.kills}`, cw - pad - 44, top + 40);
    ctx.fillStyle = '#fff';
    ctx.fillText(`💀 ${g.kills}`, cw - pad - 44, top + 40);

    // weapon tiles: big icon, level badge in the corner
    const tile = 38;
    let x = pad;
    const ty = top + 62;
    for (const wpn of g.weapons) {
      ctx.fillStyle = 'rgba(15,12,40,0.7)';
      ctx.beginPath();
      ctx.roundRect(x, ty, tile, tile, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(WEAPONS[wpn.id].icon, x + tile / 2, ty + tile / 2 + 1);
      // level badge
      const bx = x + tile - 4;
      const by = ty + tile - 4;
      ctx.fillStyle = wpn.level >= 5 ? '#ff8a3d' : '#ffd34d';
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,12,40,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#2a1c00';
      ctx.font = '700 12px Fredoka, system-ui, sans-serif';
      ctx.fillText(wpn.level >= 5 ? 'M' : String(wpn.level), bx, by + 0.5);
      x += tile + 8;
    }

    // big boss health bar
    const boss = g.boss;
    if (boss) {
      const bw = Math.min(cw - 60, 380);
      const bx = (cw - bw) / 2;
      const by = ch - 46;
      ctx.textAlign = 'center';
      ctx.font = '700 13px Fredoka, system-ui, sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15,12,40,0.7)';
      ctx.strokeText(ENEMIES[boss.kind].name, cw / 2, by - 2);
      ctx.fillStyle = boss.angry ? '#ffb347' : '#fff';
      ctx.fillText(ENEMIES[boss.kind].name, cw / 2, by - 2);
      ctx.fillStyle = 'rgba(15,12,40,0.75)';
      ctx.beginPath();
      ctx.roundRect(bx, by + 6, bw, 12, 6);
      ctx.fill();
      ctx.fillStyle = boss.angry ? '#ff7b3d' : '#ff5d7a';
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 8, Math.max(0, (bw - 4) * (boss.hp / boss.maxHp)), 8, 4);
      ctx.fill();
    }

    // boss warning
    const bt = now - this.bossAt;
    if (bt < 2.5) {
      ctx.globalAlpha = Math.min(1, bt * 4, (2.5 - bt) * 2);
      ctx.textAlign = 'center';
      ctx.font = '700 26px Fredoka, system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(15,12,40,0.7)';
      ctx.lineWidth = 6;
      const msg = this.bossName;
      ctx.strokeText(msg, cw / 2, top + 135);
      ctx.fillStyle = this.bannerColor;
      ctx.fillText(msg, cw / 2, top + 135);
      ctx.globalAlpha = 1;
    }
  }
}
