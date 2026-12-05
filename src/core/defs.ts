// All the numbers that tune the game live here.

/** one run lasts this long; survive it to win */
export const RUN_TIME = 300;
export const HERO_R = 12;
export const HERO_SPEED = 110;
export const HERO_HP = 100;
export const BASE_MAGNET = 55;
/** most monsters alive at once */
export const MAX_ENEMIES = 320;
export const MAX_LEVEL = 5;

export type EnemyKind = 'zombie' | 'bat' | 'slime' | 'minislime' | 'ghost' | 'mummy' | 'brute' | 'bigslime' | 'king' | 'werewolf' | 'banshee' | 'pumpkin' | 'necro';

export interface EnemyDef {
  name: string;
  r: number;
  hp: number;
  speed: number;
  /** damage per bite */
  dmg: number;
  xp: number;
  /** resists knockback */
  mass: number;
  /** what it breaks into when it dies */
  splits?: { kind: EnemyKind; count: number };
  /** walks through other monsters */
  phase?: boolean;
  /** flies over scenery (fences, graves, trees) */
  fly?: boolean;
  boss?: boolean;
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  zombie: { name: 'Zombie', r: 12, hp: 11, speed: 38, dmg: 6, xp: 1, mass: 1 },
  bat: { name: 'Bat', r: 9, hp: 6, speed: 82, dmg: 4, xp: 1, mass: 0.6, fly: true },
  slime: { name: 'Slime', r: 11, hp: 12, speed: 46, dmg: 5, xp: 1, mass: 1, splits: { kind: 'minislime', count: 2 } },
  minislime: { name: 'Slimelet', r: 7, hp: 5, speed: 62, dmg: 3, xp: 1, mass: 0.5 },
  ghost: { name: 'Ghost', r: 11, hp: 16, speed: 58, dmg: 7, xp: 2, mass: 0.8, phase: true, fly: true },
  mummy: { name: 'Mummy', r: 12, hp: 30, speed: 52, dmg: 9, xp: 3, mass: 1.4 },
  brute: { name: 'Brute', r: 20, hp: 110, speed: 34, dmg: 15, xp: 8, mass: 4 },
  bigslime: { name: 'Big Slime', r: 30, hp: 420, speed: 30, dmg: 12, xp: 30, mass: 10, splits: { kind: 'slime', count: 6 }, boss: true },
  werewolf: { name: 'Werewolf', r: 28, hp: 2200, speed: 46, dmg: 8, xp: 60, mass: 18, boss: true },
  pumpkin: { name: 'Pumpkin Brute', r: 24, hp: 520, speed: 40, dmg: 10, xp: 40, mass: 16, boss: true },
  necro: { name: 'Necromancer', r: 20, hp: 1000, speed: 42, dmg: 8, xp: 60, mass: 12, boss: true },
  banshee: { name: 'Banshee', r: 26, hp: 2400, speed: 40, dmg: 14, xp: 120, mass: 20, boss: true, fly: true, phase: true },
  king: { name: 'Zombie King', r: 34, hp: 2600, speed: 36, dmg: 20, xp: 100, mass: 25, boss: true },
};

export type WeaponId = 'slash' | 'bolt' | 'blades' | 'pulse' | 'zap' | 'bomb';

export interface WeaponDef {
  name: string;
  icon: string;
  desc: string;
  /** what each level adds, for the level-up card (index = new level - 1) */
  ups: string[];
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  slash: {
    name: 'Sword Slash',
    icon: '⚔️',
    desc: 'Swings where you run, then behind you.',
    ups: ['Swings where you run, then behind you.', 'More damage, faster', 'Wider and longer swing', 'More damage, faster', 'Huge swing, more damage'],
  },
  bolt: {
    name: 'Magic Bolt',
    icon: '✨',
    desc: 'Shoots the closest monster.',
    ups: ['Shoots the closest monster.', '+1 pierce, more damage', '+1 bolt', '+1 pierce, more damage', '+1 bolt, more damage'],
  },
  blades: {
    name: 'Orbit Blades',
    icon: '🌀',
    desc: 'Blades spin around you.',
    ups: ['2 blades spin around you.', '+1 blade', 'More damage, wider spin', '+1 blade', '+1 blade, more damage'],
  },
  pulse: {
    name: 'Shockwave',
    icon: '💫',
    desc: 'A ring that hits and pushes everything near you.',
    ups: ['A ring that hits and pushes everything near you.', 'Bigger ring', 'More damage, faster', 'Bigger ring', 'Huge ring, more damage'],
  },
  zap: {
    name: 'Chain Zap',
    icon: '⚡',
    desc: 'Lightning jumps between monsters.',
    ups: ['Lightning jumps between 3 monsters.', '+1 jump', '+1 jump, more damage', '+1 jump, faster', '+2 jumps, more damage'],
  },
  bomb: {
    name: 'Bomb Toss',
    icon: '💣',
    desc: 'Lobs a bomb into the crowd.',
    ups: ['Lobs a bomb into the crowd.', 'More damage', '+1 bomb', 'Bigger blast', '+1 bomb, more damage'],
  },
};

/** per-level stats of each weapon (index = level - 1) */
export const SLASH = {
  cd: [1.05, 0.95, 0.9, 0.85, 0.75],
  dmg: [14, 18, 20, 23, 30],
  radius: [58, 60, 70, 72, 84],
  /** half the swing angle, radians */
  arc: [1.1, 1.1, 1.3, 1.3, 1.45],
  /** from this level it also swings behind */
  back: 1,
  knock: 150,
};
export const BOLT = {
  cd: [0.9, 0.85, 0.8, 0.7, 0.6],
  count: [1, 1, 2, 2, 3],
  dmg: [12, 14, 15, 18, 22],
  pierce: [0, 1, 1, 2, 2],
  speed: 420,
  range: 380,
};
export const BLADES = {
  count: [2, 3, 3, 4, 5],
  dmg: [8, 8, 11, 11, 14],
  radius: [56, 56, 64, 64, 70],
  spin: 3.4,
  r: 10,
  /** a monster can only be cut again after this long */
  rehit: 0.35,
};
export const PULSE = {
  cd: [2.6, 2.5, 2.2, 2.1, 1.8],
  radius: [72, 84, 84, 98, 118],
  dmg: [12, 14, 18, 20, 28],
  knock: 170,
};
export const ZAP = {
  cd: [1.6, 1.55, 1.5, 1.3, 1.2],
  jumps: [3, 4, 5, 6, 8],
  dmg: [14, 15, 18, 19, 25],
  reach: 260,
  hop: 120,
};
export const BOMB = {
  cd: [2.3, 2.2, 2.1, 2.0, 1.8],
  count: [1, 1, 2, 2, 3],
  dmg: [26, 34, 34, 36, 46],
  radius: [55, 58, 58, 72, 76],
  flight: 0.55,
};

export type PassiveId = 'might' | 'haste' | 'swift' | 'magnet' | 'vigor' | 'regen';

export interface PassiveDef {
  name: string;
  icon: string;
  desc: string;
}

export const PASSIVES: Record<PassiveId, PassiveDef> = {
  might: { name: 'Might', icon: '💪', desc: '+12% damage' },
  haste: { name: 'Haste', icon: '⏱️', desc: 'Weapons fire 8% faster' },
  swift: { name: 'Swift Boots', icon: '👟', desc: '+10% move speed' },
  magnet: { name: 'Magnet', icon: '🧲', desc: 'Pick up gems from 40% farther' },
  vigor: { name: 'Vigor', icon: '❤️', desc: '+20 max health, heals 20' },
  regen: { name: 'Regrowth', icon: '🌿', desc: 'Heal 0.5 health per second' },
};

/** xp needed to go from level n to n+1 */
export function xpNeed(level: number): number {
  return Math.round(2 + level * 2.5 + Math.pow(level, 1.65));
}

/** werewolf pounce: crouch (red circle shows where it lands), leap, short rest */
export const POUNCE = {
  every: 4,
  everyAngry: 2.4,
  /** only pounces when you are this close */
  range: 300,
  crouch: 0.75,
  crouchAngry: 0.5,
  leap: 0.45,
  rest: 0.45,
  /** landing hits everything inside this radius */
  radius: 48,
  dmg: 22,
  /** angry below this share of health: faster and pounces more often */
  angryAt: 0.5,
  angrySpeed: 1.3,
  /** a landing that hits you also throws you back */
  push: 380,
  height: 60,
};

/** Zombie King: jumps and slams down where you stood (same moves as the werewolf, bigger) */
export const SLAM = {
  every: 4.5,
  everyAngry: 3,
  range: 240,
  crouch: 0.85,
  crouchAngry: 0.65,
  leap: 0.6,
  rest: 0.7,
  radius: 74,
  dmg: 26,
  angryAt: 0.4,
  angrySpeed: 1.2,
  push: 460,
  height: 90,
};

/** Pumpkin Brute: aims (red line), charges in a straight line, then is dizzy for a moment */
export const CHARGE = {
  every: 3.6,
  everyAngry: 2.4,
  range: 320,
  aim: 0.8,
  aimAngry: 0.6,
  length: 320,
  speed: 460,
  dizzy: 0.8,
  dmg: 18,
  push: 420,
  angryAt: 0.5,
};

/** Necromancer: keeps its distance and raises zombies from the graves around you */
export const SUMMON = {
  every: 5.5,
  everyAngry: 3.8,
  cast: 0.9,
  count: 6,
  countAngry: 9,
  /** prefers to stay this far from you */
  near: 150,
  far: 240,
  angryAt: 0.5,
};

/** banshee: fades out, reappears next to you, then screams a ring that hurts and pushes */
export const WAIL = {
  every: 5,
  everyAngry: 3.2,
  vanish: 0.45,
  appear: 0.35,
  /** warning before the scream (longer = more time to step out) */
  wind: 0.85,
  /** the ring grows to this radius */
  radius: 105,
  scream: 0.5,
  dmg: 14,
  push: 320,
  /** how far from you it reappears */
  near: 100,
  angryAt: 0.5,
};

/** which monsters show up when: [from second, weights] */
export const MIX: [number, Partial<Record<EnemyKind, number>>][] = [
  [0, { zombie: 6, slime: 3 }],
  [30, { zombie: 5, slime: 3, bat: 3 }],
  [75, { zombie: 4, slime: 2, bat: 3, ghost: 3 }],
  [130, { zombie: 3, slime: 2, bat: 3, ghost: 3, mummy: 3 }],
  [165, { zombie: 3, slime: 1, bat: 2, ghost: 3, mummy: 4, brute: 1 }],
  [240, { zombie: 2, bat: 2, ghost: 3, mummy: 4, brute: 2 }],
];

/** monsters per second at time t */
export function spawnRate(t: number): number {
  return 1.6 + t * 0.032 + (t > 240 ? 2 : 0);
}

/** monster health grows over the run */
export function hpScale(t: number): number {
  return 1 + t / 85;
}

/** one-off moments: [second, what happens] */
export type Script = { t: number; kind: 'ring'; enemy: EnemyKind; count: number } | { t: number; kind: 'boss'; enemy: EnemyKind };
export const SCRIPT: Script[] = [
  { t: 50, kind: 'ring', enemy: 'bat', count: 22 },
  { t: 60, kind: 'boss', enemy: 'pumpkin' },
  { t: 120, kind: 'boss', enemy: 'necro' },
  { t: 150, kind: 'boss', enemy: 'bigslime' },
  { t: 160, kind: 'ring', enemy: 'zombie', count: 32 },
  { t: 180, kind: 'boss', enemy: 'werewolf' },
  { t: 210, kind: 'ring', enemy: 'ghost', count: 26 },
  { t: 240, kind: 'boss', enemy: 'king' },
  { t: 270, kind: 'ring', enemy: 'mummy', count: 34 },
  { t: 280, kind: 'boss', enemy: 'banshee' },
];
