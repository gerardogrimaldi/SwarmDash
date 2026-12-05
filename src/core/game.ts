import { mulberry32 } from './rng.ts';
import { decoIn, pushOut } from './scenery.ts';
import {
  CHARGE, SUMMON, SLAM, WAIL, POUNCE, SLASH, BASE_MAGNET, BLADES, BOLT, BOMB, ENEMIES, HERO_HP, HERO_R, HERO_SPEED, MAX_ENEMIES, MAX_LEVEL, MIX,
  PASSIVES, PULSE, RUN_TIME, SCRIPT, WEAPONS, ZAP, hpScale, spawnRate, xpNeed,
} from './defs.ts';
import type { EnemyKind, PassiveId, WeaponId } from './defs.ts';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  r: number;
  hp: number;
  maxHp: number;
  speed: number;
  dmg: number;
  mass: number;
  /** knockback velocity, fades fast */
  kx: number;
  ky: number;
  /** seconds until it can bite again */
  bite: number;
  /** seconds until blades can cut it again */
  cut: number;
  /** white flash after a hit */
  flash: number;
  /** animation offset */
  seed: number;
  dead: boolean;
  /** boss moves: what it is doing and for how long */
  mode?: 'walk' | 'crouch' | 'leap' | 'rest' | 'vanish' | 'appear' | 'wind' | 'scream' | 'aim' | 'dash' | 'dizzy' | 'cast';
  /** how long the current move lasts in total */
  md?: number;
  /** charge direction */
  ang?: number;
  mt?: number;
  /** seconds until the next special move */
  cd?: number;
  /** leap start and landing spot */
  sx?: number;
  sy?: number;
  tx?: number;
  ty?: number;
  angry?: boolean;
  /** the banshee's scream already hit you this time */
  struck?: boolean;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  pierce: number;
  life: number;
  hit: number[];
}

export interface Bomb {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t: number;
  dmg: number;
  r: number;
}

export interface Pickup {
  kind: 'gem' | 'heart' | 'magnet' | 'chest';
  x: number;
  y: number;
  /** xp for gems */
  value: number;
  pulled: boolean;
  speed: number;
}

export interface Owned {
  id: WeaponId;
  level: number;
  /** seconds until it fires again */
  t: number;
  /** seconds until a follow-up swing (sword's back swing) */
  pend?: number;
}

export type Choice =
  | { kind: 'weapon'; id: WeaponId; level: number }
  | { kind: 'passive'; id: PassiveId; level: number }
  | { kind: 'heal' };

export type GameEvent =
  | { type: 'hit'; x: number; y: number; dmg: number }
  | { type: 'kill'; x: number; y: number; kind: EnemyKind }
  | { type: 'shoot'; x: number; y: number }
  | { type: 'slash'; x: number; y: number; a: number; r: number; arc: number }
  | { type: 'spark'; x: number; y: number }
  | { type: 'pulse'; x: number; y: number; r: number }
  | { type: 'zap'; pts: { x: number; y: number }[] }
  | { type: 'boom'; x: number; y: number; r: number }
  | { type: 'hurt'; dmg: number }
  | { type: 'pickup'; kind: Pickup['kind'] }
  | { type: 'boss'; kind: EnemyKind }
  | { type: 'warn'; x: number; y: number; r: number; dur: number }
  | { type: 'land'; x: number; y: number; r: number }
  | { type: 'angry'; x: number; y: number; kind: EnemyKind }
  | { type: 'scream'; x: number; y: number; r: number; dur: number }
  | { type: 'line'; x: number; y: number; a: number; len: number; w: number; dur: number }
  | { type: 'cast'; x: number; y: number; dur: number }
  | { type: 'rise'; x: number; y: number }
  | { type: 'levelup' }
  | { type: 'won' }
  | { type: 'lost' };

const CELL = 40;
const key = (cx: number, cy: number) => ((cx & 0xffff) << 16) | (cy & 0xffff);

export class Game {
  readonly rng: () => number;
  time = 0;
  status: 'playing' | 'won' | 'lost' = 'playing';
  hero = { x: 0, y: 0, r: HERO_R, hp: HERO_HP, face: 1, moving: false, hurt: 0, ax: 1, ay: 0, kx: 0, ky: 0 };
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  bombs: Bomb[] = [];
  pickups: Pickup[] = [];
  weapons: Owned[];
  passives: Record<PassiveId, number> = { might: 0, haste: 0, swift: 0, magnet: 0, vigor: 0, regen: 0 };
  level = 1;
  xp = 0;
  kills = 0;
  bladeAngle = 0;
  /** level-up cards waiting for a pick; the game is paused while set */
  choices: Choice[] | null = null;
  pendingLevels = 0;
  events: GameEvent[] = [];
  /** visible area in world units (set by the screen) */
  viewW = 420;
  viewH = 800;
  private spawnAcc = 0;
  private scriptAt = 0;
  private nextId = 1;
  private grid = new Map<number, Enemy[]>();

  /** start: the weapon picked before the run */
  constructor(seed = Date.now(), start: WeaponId = 'slash') {
    this.rng = mulberry32(seed);
    this.weapons = [{ id: start, level: 1, t: 0.4 }];
  }

  // ---- stats -------------------------------------------------------------

  get might(): number {
    return 1 + 0.12 * this.passives.might;
  }
  get haste(): number {
    return 1 - 0.08 * this.passives.haste;
  }
  get speed(): number {
    return HERO_SPEED * (1 + 0.1 * this.passives.swift);
  }
  get magnet(): number {
    return BASE_MAGNET * (1 + 0.4 * this.passives.magnet);
  }
  get maxHp(): number {
    return HERO_HP + 20 * this.passives.vigor;
  }
  get xpNeed(): number {
    return xpNeed(this.level);
  }
  weaponLevel(id: WeaponId): number {
    return this.weapons.find((w) => w.id === id)?.level ?? 0;
  }

  setView(w: number, h: number): void {
    this.viewW = w;
    this.viewH = h;
  }

  /** where new monsters appear: just outside the screen */
  private get spawnR(): number {
    return Math.hypot(this.viewW, this.viewH) / 2 + 30;
  }

  // ---- main step ---------------------------------------------------------

  /** advance the world; (mx, my) is the move direction, length 0..1 */
  step(dt: number, mx: number, my: number): void {
    if (this.status !== 'playing' || this.choices) return;
    this.time += dt;
    const h = this.hero;

    const m = Math.hypot(mx, my);
    if (m > 1) {
      mx /= m;
      my /= m;
    }
    h.x += (mx * this.speed + h.kx) * dt;
    h.y += (my * this.speed + h.ky) * dt;
    h.kx *= Math.exp(-7 * dt);
    h.ky *= Math.exp(-7 * dt);
    pushOut(h, h.r);
    h.moving = m > 0.05;
    if (Math.abs(mx) > 0.05) h.face = mx > 0 ? 1 : -1;
    if (h.moving) {
      // the sword swings where you last ran
      h.ax = mx / m;
      h.ay = my / m;
    }
    h.hurt = Math.max(0, h.hurt - dt);
    h.hp = Math.min(this.maxHp, h.hp + 0.5 * this.passives.regen * dt);

    this.spawn(dt);
    this.moveEnemies(dt);
    this.buildGrid();
    this.separate();
    // walkers can't go through scenery; fliers and the big bosses ignore it
    for (const e of this.enemies) {
      const d = ENEMIES[e.kind];
      if (!d.fly && !d.boss) pushOut(e, e.r);
    }
    this.fireWeapons(dt);
    this.moveBullets(dt);
    this.moveBombs(dt);
    this.sweepDead();
    this.movePickups(dt);

    while (this.xp >= this.xpNeed) {
      this.xp -= this.xpNeed;
      this.level++;
      this.pendingLevels++;
    }
    if (this.pendingLevels > 0 && !this.choices) {
      this.choices = this.makeChoices();
      this.events.push({ type: 'levelup' });
    }

    if (h.hp <= 0) {
      h.hp = 0;
      this.status = 'lost';
      this.events.push({ type: 'lost' });
    } else if (this.time >= RUN_TIME) {
      this.status = 'won';
      this.events.push({ type: 'won' });
    }
  }

  // ---- monsters ----------------------------------------------------------

  private spawnEnemy(kind: EnemyKind, x: number, y: number): Enemy {
    const d = ENEMIES[kind];
    const hp = Math.round(d.hp * (d.boss ? 1 : hpScale(this.time)));
    const e: Enemy = {
      id: this.nextId++, kind, x, y, r: d.r, hp, maxHp: hp, speed: d.speed * (0.9 + this.rng() * 0.2),
      dmg: d.dmg, mass: d.mass, kx: 0, ky: 0, bite: 0, cut: 0, flash: 0, seed: this.rng() * 10, dead: false,
    };
    this.enemies.push(e);
    return e;
  }

  private ringPoint(r = this.spawnR): { x: number; y: number } {
    const a = this.rng() * Math.PI * 2;
    return { x: this.hero.x + Math.cos(a) * r, y: this.hero.y + Math.sin(a) * r };
  }

  private pickKind(): EnemyKind {
    let mix = MIX[0][1];
    for (const [t, w] of MIX) if (this.time >= t) mix = w;
    const entries = Object.entries(mix) as [EnemyKind, number][];
    let total = 0;
    for (const [, w] of entries) total += w;
    let r = this.rng() * total;
    for (const [k, w] of entries) if ((r -= w) <= 0) return k;
    return entries[0][0];
  }

  private spawn(dt: number): void {
    while (this.scriptAt < SCRIPT.length && this.time >= SCRIPT[this.scriptAt].t) {
      const s = SCRIPT[this.scriptAt++];
      if (s.kind === 'boss') {
        const p = this.ringPoint();
        this.spawnEnemy(s.enemy, p.x, p.y);
        this.events.push({ type: 'boss', kind: s.enemy });
      } else {
        // a closing circle of monsters
        for (let i = 0; i < s.count; i++) {
          const a = (i / s.count) * Math.PI * 2;
          this.spawnEnemy(s.enemy, this.hero.x + Math.cos(a) * this.spawnR, this.hero.y + Math.sin(a) * this.spawnR);
        }
      }
    }
    this.spawnAcc += spawnRate(this.time) * dt;
    while (this.spawnAcc >= 1) {
      this.spawnAcc--;
      if (this.enemies.length >= MAX_ENEMIES) continue;
      const p = this.ringPoint();
      this.spawnEnemy(this.pickKind(), p.x, p.y);
    }
  }

  private moveEnemies(dt: number): void {
    const h = this.hero;
    const fade = Math.exp(-9 * dt);
    const far = this.spawnR * 1.5;
    for (const e of this.enemies) {
      if (e.kind === 'werewolf' && this.pounce(e, dt, POUNCE)) continue;
      if (e.kind === 'king' && this.pounce(e, dt, SLAM)) continue;
      if (e.kind === 'pumpkin' && this.charge(e, dt)) continue;
      if (e.kind === 'necro' && this.necro(e, dt)) continue;
      if (e.kind === 'banshee' && this.wail(e, dt)) continue;
      let dx = h.x - e.x;
      let dy = h.y - e.y;
      let d = Math.hypot(dx, dy) || 1;
      // stragglers left far behind come back on the other side
      if (d > far && !ENEMIES[e.kind].boss) {
        const p = this.ringPoint();
        e.x = p.x;
        e.y = p.y;
        dx = h.x - e.x;
        dy = h.y - e.y;
        d = Math.hypot(dx, dy) || 1;
      }
      let vx = (dx / d) * e.speed;
      let vy = (dy / d) * e.speed;
      if (e.kind === 'bat') {
        // bats flutter from side to side
        const w = Math.sin(this.time * 6 + e.seed) * 0.8;
        vx += (-dy / d) * e.speed * w;
        vy += (dx / d) * e.speed * w;
      }
      e.x += (vx + e.kx) * dt;
      e.y += (vy + e.ky) * dt;
      e.kx *= fade;
      e.ky *= fade;
      e.bite = Math.max(0, e.bite - dt);
      e.cut = Math.max(0, e.cut - dt);
      e.flash = Math.max(0, e.flash - dt);
      if (d < e.r + h.r && e.bite <= 0) {
        e.bite = 0.8;
        h.hp -= e.dmg;
        h.hurt = 0.25;
        this.events.push({ type: 'hurt', dmg: e.dmg });
      }
    }
  }

  /** shared start of every boss move: angry check and timers. */
  private bossTick(e: Enemy, dt: number, angryAt: number, angrySpeed = 1): void {
    if (!e.angry && e.hp < e.maxHp * angryAt) {
      e.angry = true;
      e.speed *= angrySpeed;
      this.events.push({ type: 'angry', x: e.x, y: e.y, kind: e.kind });
    }
    e.mode ??= 'walk';
    e.cd ??= 2;
    e.mt = (e.mt ?? 0) - dt;
  }

  /** the boss is busy with a move: it doesn't walk, but timers still run */
  private busy(e: Enemy, dt: number): void {
    e.flash = Math.max(0, e.flash - dt);
    e.cut = Math.max(0, e.cut - dt);
    e.bite = Math.max(0, e.bite - dt);
    e.kx = 0;
    e.ky = 0;
  }

  private setMode(e: Enemy, mode: NonNullable<Enemy['mode']>, time: number): void {
    e.mode = mode;
    e.mt = time;
    e.md = time;
  }

  /** hit the hero with a boss move and throw them back from (x, y) */
  private smack(x: number, y: number, dmg: number, push: number): void {
    const h = this.hero;
    const d = Math.hypot(h.x - x, h.y - y) || 1;
    h.hp -= dmg;
    h.hurt = 0.35;
    h.kx += ((h.x - x) / d) * push;
    h.ky += ((h.y - y) / d) * push;
    this.events.push({ type: 'hurt', dmg });
  }

  /**
   * Werewolf and Zombie King: crouch (red circle where you stand), leap, land, rest.
   * Returns true when it handled its own movement this step; false lets it walk normally.
   */
  private pounce(e: Enemy, dt: number, P: typeof POUNCE | typeof SLAM): boolean {
    const h = this.hero;
    this.bossTick(e, dt, P.angryAt, P.angrySpeed);
    if (e.mode === 'walk') {
      e.cd! -= dt;
      if (e.cd! > 0 || Math.hypot(h.x - e.x, h.y - e.y) > P.range) return false;
      this.setMode(e, 'crouch', e.angry ? P.crouchAngry : P.crouch);
      e.tx = h.x;
      e.ty = h.y;
      this.events.push({ type: 'warn', x: e.tx, y: e.ty, r: P.radius, dur: e.mt! + P.leap });
    }
    this.busy(e, dt);
    if (e.mt! > 0) {
      if (e.mode === 'leap') {
        const u = 1 - e.mt! / P.leap;
        e.x = e.sx! + (e.tx! - e.sx!) * u;
        e.y = e.sy! + (e.ty! - e.sy!) * u;
      }
      return true;
    }
    if (e.mode === 'crouch') {
      this.setMode(e, 'leap', P.leap);
      e.sx = e.x;
      e.sy = e.y;
    } else if (e.mode === 'leap') {
      e.x = e.tx!;
      e.y = e.ty!;
      this.setMode(e, 'rest', P.rest);
      e.cd = e.angry ? P.everyAngry : P.every;
      e.bite = 1; // no bite right after landing
      this.events.push({ type: 'land', x: e.x, y: e.y, r: P.radius });
      if (Math.hypot(h.x - e.x, h.y - e.y) < P.radius + h.r) this.smack(e.x, e.y, P.dmg, P.push);
    } else {
      e.mode = 'walk';
    }
    return true;
  }

  /** Pumpkin Brute: aim (red line), charge straight, dizzy */
  private charge(e: Enemy, dt: number): boolean {
    const h = this.hero;
    const C = CHARGE;
    this.bossTick(e, dt, C.angryAt);
    if (e.mode === 'walk') {
      e.cd! -= dt;
      if (e.cd! > 0 || Math.hypot(h.x - e.x, h.y - e.y) > C.range) return false;
      this.setMode(e, 'aim', e.angry ? C.aimAngry : C.aim);
      e.ang = Math.atan2(h.y - e.y, h.x - e.x);
      this.events.push({ type: 'line', x: e.x, y: e.y, a: e.ang, len: C.length, w: e.r * 2, dur: e.mt! });
    }
    this.busy(e, dt);
    if (e.mode === 'dash') {
      const s = C.speed * dt;
      e.x += Math.cos(e.ang!) * s;
      e.y += Math.sin(e.ang!) * s;
      if (!e.struck && Math.hypot(h.x - e.x, h.y - e.y) < e.r + h.r) {
        e.struck = true;
        this.smack(e.x, e.y, C.dmg, C.push);
      }
    }
    if (e.mt! > 0) return true;
    if (e.mode === 'aim') {
      this.setMode(e, 'dash', C.length / C.speed);
      e.struck = false;
    } else if (e.mode === 'dash') {
      this.setMode(e, 'dizzy', C.dizzy);
      e.cd = e.angry ? C.everyAngry : C.every;
      e.bite = 0.6;
    } else {
      e.mode = 'walk';
    }
    return true;
  }

  /** Necromancer: keep away from you, now and then raise zombies from nearby graves */
  private necro(e: Enemy, dt: number): boolean {
    const h = this.hero;
    const S = SUMMON;
    this.bossTick(e, dt, S.angryAt);
    if (e.mode === 'walk') {
      e.cd! -= dt;
      if (e.cd! <= 0) {
        this.setMode(e, 'cast', S.cast);
        this.events.push({ type: 'cast', x: e.x, y: e.y, dur: S.cast });
      } else {
        // hover at a distance: back off when you come close
        const dx = e.x - h.x;
        const dy = e.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        const dir = d < S.near ? 1 : d > S.far ? -1 : 0;
        e.x += (dx / d) * dir * e.speed * dt + e.kx * dt;
        e.y += (dy / d) * dir * e.speed * dt + e.ky * dt;
        e.kx *= Math.exp(-9 * dt);
        e.ky *= Math.exp(-9 * dt);
        e.flash = Math.max(0, e.flash - dt);
        e.cut = Math.max(0, e.cut - dt);
        return true;
      }
    }
    this.busy(e, dt);
    if (e.mt! > 0) return true;
    // the spell lands: zombies climb out of the graves closest to you (or the bare ground)
    const n = e.angry ? S.countAngry : S.count;
    const graves = decoIn(h.x - this.viewW / 2, h.y - this.viewH / 2, h.x + this.viewW / 2, h.y + this.viewH / 2)
      .filter((d) => d.kind === 'grave' && Math.hypot(d.x - h.x, d.y - h.y) > 60)
      .sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    for (let i = 0; i < n; i++) {
      let x: number;
      let y: number;
      if (i < graves.length) {
        x = graves[i].x;
        y = graves[i].y + 14;
      } else {
        const a = this.rng() * Math.PI * 2;
        const r = 100 + this.rng() * 60;
        x = h.x + Math.cos(a) * r;
        y = h.y + Math.sin(a) * r;
      }
      this.spawnEnemy('zombie', x, y);
      this.events.push({ type: 'rise', x, y });
    }
    e.mode = 'walk';
    e.cd = e.angry ? S.everyAngry : S.every;
    return true;
  }

  /** Banshee moves; same contract as wolf() */
  private wail(e: Enemy, dt: number): boolean {
    const h = this.hero;
    if (!e.angry && e.hp < e.maxHp * WAIL.angryAt) {
      e.angry = true;
      this.events.push({ type: 'angry', x: e.x, y: e.y, kind: e.kind });
    }
    e.mode ??= 'walk';
    e.cd ??= 3;
    e.mt = (e.mt ?? 0) - dt;
    if (e.mode === 'walk') {
      e.cd -= dt;
      if (e.cd > 0) return false;
      this.setMode(e, 'vanish', WAIL.vanish);
    }
    e.flash = Math.max(0, e.flash - dt);
    e.cut = Math.max(0, e.cut - dt);
    e.bite = Math.max(0, e.bite - dt);
    e.kx = 0;
    e.ky = 0;
    if (e.mt > 0) {
      if (e.mode === 'scream') {
        // the ring's edge sweeps outward; touching it hurts and throws you back
        const u = 1 - e.mt / WAIL.scream;
        const edge = WAIL.radius * u;
        const d = Math.hypot(h.x - e.x, h.y - e.y) || 1;
        if (!e.struck && d < edge + h.r && d > edge - 26) {
          e.struck = true;
          h.hp -= WAIL.dmg;
          h.hurt = 0.35;
          h.kx += ((h.x - e.x) / d) * WAIL.push;
          h.ky += ((h.y - e.y) / d) * WAIL.push;
          this.events.push({ type: 'hurt', dmg: WAIL.dmg });
        }
      }
      return true;
    }
    switch (e.mode) {
      case 'vanish': {
        // reappear next to you
        const a = this.rng() * Math.PI * 2;
        e.x = h.x + Math.cos(a) * WAIL.near;
        e.y = h.y + Math.sin(a) * WAIL.near;
        e.mode = 'appear';
        e.mt = WAIL.appear;
        break;
      }
      case 'appear':
        e.mode = 'wind';
        e.mt = e.angry ? WAIL.wind * 0.7 : WAIL.wind;
        this.events.push({ type: 'warn', x: e.x, y: e.y, r: WAIL.radius, dur: e.mt });
        break;
      case 'wind':
        e.mode = 'scream';
        e.mt = WAIL.scream;
        e.struck = false;
        this.events.push({ type: 'scream', x: e.x, y: e.y, r: WAIL.radius, dur: WAIL.scream });
        break;
      default:
        e.mode = 'walk';
        e.cd = e.angry ? WAIL.everyAngry : WAIL.every;
    }
    return true;
  }

  /** bring in a boss right now (testing helper) */
  summon(kind: EnemyKind): void {
    const p = this.ringPoint(this.spawnR * 0.6);
    this.spawnEnemy(kind, p.x, p.y);
    this.events.push({ type: 'boss', kind });
  }

  /** the boss that is alive right now, if any (for the health bar) */
  get boss(): Enemy | undefined {
    return this.enemies.find((e) => !e.dead && ENEMIES[e.kind].boss);
  }

  private buildGrid(): void {
    this.grid.clear();
    for (const e of this.enemies) {
      const k = key(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
      const list = this.grid.get(k);
      if (list) list.push(e);
      else this.grid.set(k, [e]);
    }
  }

  /** every living monster whose body might touch the circle (x, y, r) */
  private near(x: number, y: number, r: number, out: Enemy[] = []): Enemy[] {
    out.length = 0;
    const pad = r + 34; // biggest monster radius
    const x0 = Math.floor((x - pad) / CELL);
    const x1 = Math.floor((x + pad) / CELL);
    const y0 = Math.floor((y - pad) / CELL);
    const y1 = Math.floor((y + pad) / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const list = this.grid.get(key(cx, cy));
        if (!list) continue;
        for (const e of list) {
          if (e.dead) continue;
          const dx = e.x - x;
          const dy = e.y - y;
          const rr = e.r + r;
          if (dx * dx + dy * dy < rr * rr) out.push(e);
        }
      }
    }
    return out;
  }

  /** monsters push each other apart so they form a crowd, not a single blob */
  private separate(): void {
    const buf: Enemy[] = [];
    for (const e of this.enemies) {
      if (ENEMIES[e.kind].phase) continue;
      this.near(e.x, e.y, e.r, buf);
      for (const o of buf) {
        if (o.id <= e.id || ENEMIES[o.kind].phase) continue;
        const dx = o.x - e.x;
        const dy = o.y - e.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const overlap = e.r + o.r - d;
        if (overlap <= 0) continue;
        const total = e.mass + o.mass;
        const push = Math.min(overlap, 6) * 0.5;
        e.x -= (dx / d) * push * (o.mass / total) * 2;
        e.y -= (dy / d) * push * (o.mass / total) * 2;
        o.x += (dx / d) * push * (e.mass / total) * 2;
        o.y += (dy / d) * push * (e.mass / total) * 2;
      }
    }
  }

  /** hurt a monster; (nx, ny) is the push direction */
  private hurt(e: Enemy, dmg: number, nx = 0, ny = 0, knock = 0): void {
    if (e.dead) return;
    const amount = Math.round(dmg * this.might);
    e.hp -= amount;
    e.flash = 0.09;
    if (knock) {
      e.kx += (nx * knock) / e.mass;
      e.ky += (ny * knock) / e.mass;
    }
    this.events.push({ type: 'hit', x: e.x, y: e.y - e.r, dmg: amount });
    if (e.hp <= 0) e.dead = true;
  }

  private sweepDead(): void {
    let w = 0;
    const born: [EnemyKind, number, number][] = [];
    for (const e of this.enemies) {
      if (!e.dead) {
        this.enemies[w++] = e;
        continue;
      }
      const d = ENEMIES[e.kind];
      this.kills++;
      this.events.push({ type: 'kill', x: e.x, y: e.y, kind: e.kind });
      this.drop(e.x, e.y, d.xp);
      if (d.boss) {
        this.pickups.push({ kind: 'heart', x: e.x + 14, y: e.y, value: 0, pulled: false, speed: 0 });
        this.pickups.push({ kind: 'magnet', x: e.x - 14, y: e.y, value: 0, pulled: false, speed: 0 });
        this.pickups.push({ kind: 'chest', x: e.x, y: e.y + 16, value: 0, pulled: false, speed: 0 });
      } else {
        const r = this.rng();
        if (r < 0.012) this.pickups.push({ kind: 'heart', x: e.x, y: e.y, value: 0, pulled: false, speed: 0 });
        else if (r < 0.016) this.pickups.push({ kind: 'magnet', x: e.x, y: e.y, value: 0, pulled: false, speed: 0 });
      }
      if (d.splits) {
        for (let i = 0; i < d.splits.count; i++) {
          const a = (i / d.splits.count) * Math.PI * 2;
          born.push([d.splits.kind, e.x + Math.cos(a) * e.r * 0.6, e.y + Math.sin(a) * e.r * 0.6]);
        }
      }
    }
    this.enemies.length = w;
    for (const [k, x, y] of born) {
      const c = this.spawnEnemy(k, x, y);
      // splits pop outward
      c.kx = (this.rng() - 0.5) * 160;
      c.ky = (this.rng() - 0.5) * 160;
    }
  }

  private drop(x: number, y: number, xp: number): void {
    // too many gems on the ground: fold the oldest into the next one
    if (this.pickups.length > 500) {
      const i = this.pickups.findIndex((p) => p.kind === 'gem' && !p.pulled);
      const j = this.pickups.findIndex((p, n) => n > i && p.kind === 'gem' && !p.pulled);
      if (i >= 0 && j >= 0) {
        this.pickups[j].value += this.pickups[i].value;
        this.pickups.splice(i, 1);
      }
    }
    this.pickups.push({ kind: 'gem', x, y, value: xp, pulled: false, speed: 0 });
  }

  // ---- weapons -----------------------------------------------------------

  /** living monsters sorted by distance to the hero, within range */
  private closest(range: number, n: number): Enemy[] {
    const h = this.hero;
    const list: [number, Enemy][] = [];
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (d <= range) list.push([d, e]);
    }
    list.sort((a, b) => a[0] - b[0]);
    return list.slice(0, n).map((p) => p[1]);
  }

  private onScreen(e: Enemy): boolean {
    return Math.abs(e.x - this.hero.x) < this.viewW / 2 && Math.abs(e.y - this.hero.y) < this.viewH / 2;
  }

  private fireWeapons(dt: number): void {
    const h = this.hero;
    const buf: Enemy[] = [];
    for (const w of this.weapons) {
      const i = w.level - 1;
      if (w.id === 'blades') {
        this.bladeAngle += BLADES.spin * dt;
        const n = BLADES.count[i];
        for (let b = 0; b < n; b++) {
          const a = this.bladeAngle + (b / n) * Math.PI * 2;
          const bx = h.x + Math.cos(a) * BLADES.radius[i];
          const by = h.y + Math.sin(a) * BLADES.radius[i];
          for (const e of this.near(bx, by, BLADES.r, buf)) {
            if (e.cut > 0) continue;
            e.cut = BLADES.rehit;
            const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
            this.hurt(e, BLADES.dmg[i], (e.x - h.x) / d, (e.y - h.y) / d, 90);
          }
        }
        continue;
      }
      if (w.pend !== undefined && w.pend > 0) {
        w.pend -= dt;
        if (w.pend <= 0) this.swingSlash(i, Math.atan2(h.ay, h.ax) + Math.PI);
      }
      w.t -= dt;
      if (w.t > 0) continue;
      switch (w.id) {
        case 'slash': {
          // front swing now, the back swing a moment later
          this.swingSlash(i, Math.atan2(h.ay, h.ax));
          if (w.level >= SLASH.back) w.pend = 0.16;
          w.t = SLASH.cd[i] * this.haste;
          break;
        }
        case 'bolt': {
          const targets = this.closest(BOLT.range, BOLT.count[i]);
          if (targets.length === 0) {
            w.t = 0.1;
            continue;
          }
          for (let k = 0; k < BOLT.count[i]; k++) {
            const t = targets[k % targets.length];
            const spread = targets.length < BOLT.count[i] && k >= targets.length ? (k - targets.length + 1) * 0.25 : 0;
            const a = Math.atan2(t.y - h.y, t.x - h.x) + spread;
            this.bullets.push({
              x: h.x, y: h.y, vx: Math.cos(a) * BOLT.speed, vy: Math.sin(a) * BOLT.speed,
              dmg: BOLT.dmg[i], pierce: BOLT.pierce[i], life: 1.2, hit: [],
            });
          }
          this.events.push({ type: 'shoot', x: h.x, y: h.y });
          w.t = BOLT.cd[i] * this.haste;
          break;
        }
        case 'pulse': {
          const r = PULSE.radius[i];
          for (const e of this.near(h.x, h.y, r, buf)) {
            const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
            this.hurt(e, PULSE.dmg[i], (e.x - h.x) / d, (e.y - h.y) / d, PULSE.knock);
          }
          this.events.push({ type: 'pulse', x: h.x, y: h.y, r });
          w.t = PULSE.cd[i] * this.haste;
          break;
        }
        case 'zap': {
          const first = this.closest(ZAP.reach, 1)[0];
          if (!first) {
            w.t = 0.1;
            continue;
          }
          const pts = [{ x: h.x, y: h.y }];
          const hitIds = new Set<number>();
          let cur: Enemy | undefined = first;
          for (let k = 0; k < ZAP.jumps[i] && cur; k++) {
            hitIds.add(cur.id);
            pts.push({ x: cur.x, y: cur.y });
            this.hurt(cur, ZAP.dmg[i]);
            let best: Enemy | undefined;
            let bestD = ZAP.hop;
            for (const o of this.near(cur.x, cur.y, ZAP.hop, buf)) {
              if (hitIds.has(o.id)) continue;
              const d = Math.hypot(o.x - cur.x, o.y - cur.y);
              if (d < bestD) {
                bestD = d;
                best = o;
              }
            }
            cur = best;
          }
          this.events.push({ type: 'zap', pts });
          w.t = ZAP.cd[i] * this.haste;
          break;
        }
        case 'bomb': {
          const pool = this.enemies.filter((e) => !e.dead && this.onScreen(e));
          if (pool.length === 0) {
            w.t = 0.2;
            continue;
          }
          for (let k = 0; k < BOMB.count[i]; k++) {
            const t = pool[Math.floor(this.rng() * pool.length)];
            this.bombs.push({ x0: h.x, y0: h.y, x1: t.x, y1: t.y, t: 0, dmg: BOMB.dmg[i], r: BOMB.radius[i] });
          }
          w.t = BOMB.cd[i] * this.haste;
          break;
        }
      }
    }
  }

  /** one sword swing from the hero toward angle a */
  private swingSlash(i: number, a: number): void {
    const h = this.hero;
    const r = SLASH.radius[i];
    const arc = SLASH.arc[i];
    for (const e of this.near(h.x, h.y, r)) {
      const dx = e.x - h.x;
      const dy = e.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      let diff = Math.abs(Math.atan2(dy, dx) - a) % (Math.PI * 2);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      // monsters right on top of you always get hit; others must be inside the swing
      if (d > e.r + h.r && diff > arc + Math.atan(e.r / d)) continue;
      this.hurt(e, SLASH.dmg[i], dx / d, dy / d, SLASH.knock);
    }
    this.events.push({ type: 'slash', x: h.x, y: h.y, a, r, arc });
  }

  private moveBullets(dt: number): void {
    const buf: Enemy[] = [];
    let w = 0;
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let alive = b.life > 0;
      if (alive) {
        for (const e of this.near(b.x, b.y, 5, buf)) {
          if (b.hit.includes(e.id)) continue;
          b.hit.push(e.id);
          this.events.push({ type: 'spark', x: b.x, y: b.y });
          const s = Math.hypot(b.vx, b.vy) || 1;
          this.hurt(e, b.dmg, b.vx / s, b.vy / s, 60);
          if (b.pierce-- <= 0) {
            alive = false;
            break;
          }
        }
      }
      if (alive) this.bullets[w++] = b;
    }
    this.bullets.length = w;
  }

  private moveBombs(dt: number): void {
    const buf: Enemy[] = [];
    let w = 0;
    for (const b of this.bombs) {
      b.t += dt / BOMB.flight;
      if (b.t < 1) {
        this.bombs[w++] = b;
        continue;
      }
      for (const e of this.near(b.x1, b.y1, b.r, buf)) {
        const d = Math.hypot(e.x - b.x1, e.y - b.y1) || 1;
        this.hurt(e, b.dmg, (e.x - b.x1) / d, (e.y - b.y1) / d, 140);
      }
      this.events.push({ type: 'boom', x: b.x1, y: b.y1, r: b.r });
    }
    this.bombs.length = w;
  }

  // ---- pickups -----------------------------------------------------------

  private movePickups(dt: number): void {
    const h = this.hero;
    const mag = this.magnet;
    let w = 0;
    for (const p of this.pickups) {
      const dx = h.x - p.x;
      const dy = h.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (!p.pulled && d < (p.kind === 'gem' ? mag : 26)) p.pulled = true;
      if (p.pulled) {
        p.speed = Math.min(650, p.speed + 900 * dt);
        const s = Math.min(d, p.speed * dt);
        p.x += (dx / d) * s;
        p.y += (dy / d) * s;
      }
      if (d < h.r + 6) {
        if (p.kind === 'gem') this.xp += p.value;
        else if (p.kind === 'heart') h.hp = Math.min(this.maxHp, h.hp + 30);
        else if (p.kind === 'chest') this.pendingLevels++; // a free level-up
        else for (const g of this.pickups) if (g.kind === 'gem') g.pulled = true;
        this.events.push({ type: 'pickup', kind: p.kind });
        continue;
      }
      this.pickups[w++] = p;
    }
    this.pickups.length = w;
  }

  // ---- level-ups ---------------------------------------------------------

  private makeChoices(): Choice[] {
    const pool: [Choice, number][] = [];
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      const lv = this.weaponLevel(id);
      if (lv === 0) pool.push([{ kind: 'weapon', id, level: 1 }, 1.4]);
      else if (lv < MAX_LEVEL) pool.push([{ kind: 'weapon', id, level: lv + 1 }, 1.2]);
    }
    for (const id of Object.keys(PASSIVES) as PassiveId[]) {
      const lv = this.passives[id];
      if (lv < MAX_LEVEL) pool.push([{ kind: 'passive', id, level: lv + 1 }, 0.8]);
    }
    const out: Choice[] = [];
    while (out.length < 3 && pool.length > 0) {
      let total = 0;
      for (const [, w] of pool) total += w;
      let r = this.rng() * total;
      let i = 0;
      for (; i < pool.length - 1; i++) if ((r -= pool[i][1]) <= 0) break;
      out.push(pool[i][0]);
      pool.splice(i, 1);
    }
    if (out.length === 0) out.push({ kind: 'heal' });
    return out;
  }

  choose(index: number): void {
    const c = this.choices?.[index];
    if (!c) return;
    if (c.kind === 'weapon') {
      const w = this.weapons.find((o) => o.id === c.id);
      if (w) w.level = c.level;
      else this.weapons.push({ id: c.id, level: 1, t: 0.3 });
    } else if (c.kind === 'passive') {
      this.passives[c.id] = c.level;
      if (c.id === 'vigor') this.hero.hp = Math.min(this.maxHp, this.hero.hp + 20);
    } else {
      this.hero.hp = Math.min(this.maxHp, this.hero.hp + this.maxHp * 0.5);
    }
    this.pendingLevels--;
    this.choices = this.pendingLevels > 0 ? this.makeChoices() : null;
  }

  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }
}
