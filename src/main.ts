import './style.css';
import { Game } from './core/game.ts';
import type { Choice } from './core/game.ts';
import { ENEMIES, PASSIVES, RUN_TIME, WEAPONS } from './core/defs.ts';
import type { EnemyKind, WeaponId } from './core/defs.ts';
import { Renderer } from './render/renderer.ts';

const BEST_KEY = 'swarmdash.best';

const app = document.getElementById('app')!;
app.innerHTML = `
  <canvas id="view"></canvas>
  <div id="stick" class="stick" aria-hidden="true"><i></i></div>
  <button id="pause" class="pause" aria-label="Pause">II</button>
  <div id="menu" class="overlay show">
    <div class="panel">
      <h1 class="title">Swarm<span>Dash</span></h1>
      <p class="sub">Monsters are coming. Survive 5 minutes!</p>
      <ul class="how">
        <li>👆 Put your thumb anywhere and slide: a stick appears and steers your hero</li>
        <li>✨ Weapons fire by themselves</li>
        <li>💎 Grab gems to level up and pick new powers</li>
      </ul>
      <button class="btn" id="start">Play</button>
      <p class="best" id="best"></p>
    </div>
  </div>
  <div id="pick" class="overlay">
    <div class="panel wide">
      <h2>Choose your weapon</h2>
      <p class="sub">You start the run with it. A new mix every time!</p>
      <div class="cards" id="pickCards"></div>
    </div>
  </div>
  <div id="levelup" class="overlay">
    <div class="panel wide">
      <h2>Level up!</h2>
      <p class="sub">Pick one</p>
      <div class="cards" id="cards"></div>
    </div>
  </div>
  <div id="paused" class="overlay">
    <div class="panel">
      <h2>Paused</h2>
      <button class="btn" id="resume">Resume</button>
      <button class="btn ghost" id="quit">Quit run</button>
    </div>
  </div>
  <div id="end" class="overlay">
    <div class="panel">
      <h2 id="endTitle"></h2>
      <div class="stats" id="stats"></div>
      <button class="btn" id="again">Play again</button>
    </div>
  </div>
`;

const $ = (id: string) => document.getElementById(id)!;
const canvas = $('view') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const renderer = new Renderer();

let game = new Game();
let mode: 'menu' | 'play' | 'levelup' | 'paused' | 'end' = 'menu';
let cw = 0;
let ch = 0;
let dpr = 1;

function resize(): void {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = window.innerWidth;
  ch = window.innerHeight;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${ch}px`;
  const z = Renderer.zoomFor(cw, ch);
  game.setView(cw / z, ch / z);
}
window.addEventListener('resize', resize);
resize();

// ---- input ----
// Touch: a floating thumbstick appears wherever you put your thumb; slide to steer.
// Mouse: the hero runs toward the cursor while the button is held. Keys (WASD/arrows) work too.

const STICK_R = 60; // how far the knob can travel (px)
const STICK_DEAD = 4; // ignore tiny wobbles of the thumb (px)
const STICK_FULL = 22; // push this far past the dead zone for full speed (px)
const pointer = { down: false, x: 0, y: 0, ox: 0, oy: 0, id: -1, touch: false };
const stickEl = document.getElementById('stick')!;
const knobEl = stickEl.firstElementChild as HTMLElement;

function drawStick(): void {
  stickEl.classList.toggle('on', pointer.down && pointer.touch);
  stickEl.style.transform = `translate(${pointer.ox}px, ${pointer.oy}px)`;
  knobEl.style.transform = `translate(${pointer.x - pointer.ox}px, ${pointer.y - pointer.oy}px)`;
}

function releaseStick(): void {
  pointer.down = false;
  drawStick();
}

canvas.addEventListener('pointerdown', (e) => {
  pointer.down = true;
  pointer.id = e.pointerId;
  pointer.touch = e.pointerType !== 'mouse';
  pointer.x = pointer.ox = e.clientX;
  pointer.y = pointer.oy = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  drawStick();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pointer.id) return;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  if (pointer.touch) {
    // drag past the edge and the whole stick follows your thumb
    const dx = pointer.x - pointer.ox;
    const dy = pointer.y - pointer.oy;
    const d = Math.hypot(dx, dy);
    if (d > STICK_R) {
      pointer.ox = pointer.x - (dx / d) * STICK_R;
      pointer.oy = pointer.y - (dy / d) * STICK_R;
    }
  }
  drawStick();
});
const release = (e: PointerEvent) => {
  if (e.pointerId === pointer.id) releaseStick();
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

const keys = new Set<string>();
window.addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key === 'Escape' || e.key === 'p') togglePause();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function moveInput(): [number, number] {
  if (pointer.down && pointer.touch) {
    // thumbstick: direction from the stick's center, speed from how far you push
    const dx = pointer.x - pointer.ox;
    const dy = pointer.y - pointer.oy;
    const d = Math.hypot(dx, dy);
    // sensitive: a small dead zone, and full speed after a short push
    if (d < STICK_DEAD) return [0, 0];
    const s = Math.min(1, (d - STICK_DEAD) / STICK_FULL);
    return [(dx / d) * s, (dy / d) * s];
  }
  if (pointer.down) {
    // mouse: run toward the cursor (the hero is always in the middle of the screen)
    const dx = pointer.x - cw / 2;
    const dy = pointer.y - ch / 2;
    const d = Math.hypot(dx, dy);
    if (d < 8) return [0, 0];
    const s = Math.min(1, (d - 8) / 50);
    return [(dx / d) * s, (dy / d) * s];
  }
  let x = 0;
  let y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x--;
  if (keys.has('d') || keys.has('arrowright')) x++;
  if (keys.has('w') || keys.has('arrowup')) y--;
  if (keys.has('s') || keys.has('arrowdown')) y++;
  return [x, y];
}

// ---- screens ----

function show(id: string | null): void {
  for (const o of document.querySelectorAll('.overlay')) o.classList.toggle('show', o.id === id);
  $('pause').style.display = mode === 'play' ? '' : 'none';
}

function bestTime(): number {
  return Number(localStorage.getItem(BEST_KEY)) || 0;
}

function fmt(t: number): string {
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
}

function showMenu(): void {
  mode = 'menu';
  const b = bestTime();
  $('best').textContent = b > 0 ? (b >= RUN_TIME ? 'Best: survived! 🏆' : `Best: ${fmt(b)}`) : '';
  show('menu');
}

// testing helper: ?give=bolt:3,zap starts the run with those weapons (level after the colon)
const params = new URLSearchParams(location.search);
const give = (params.get('give') ?? '').split(',').filter(Boolean);
// testing helper: ?boss=werewolf brings that boss in at the start of the run
const testBoss = params.get('boss');

/** before each run: three different weapons to start with, picked at random */
function showPick(): void {
  mode = 'menu';
  const ids = (Object.keys(WEAPONS) as WeaponId[]).sort(() => Math.random() - 0.5).slice(0, 3);
  const box = $('pickCards');
  box.innerHTML = '';
  for (const id of ids) {
    const w = WEAPONS[id];
    const b = document.createElement('button');
    b.className = 'card';
    b.innerHTML = `<div class="icon">${w.icon}</div><div class="txt"><b>${w.name}</b><span>${w.desc}</span></div>`;
    b.addEventListener('click', () => startRun(id));
    box.appendChild(b);
  }
  show('pick');
}

function startRun(start: WeaponId = 'slash'): void {
  game = new Game(Date.now(), start);
  for (const g of give) {
    const [id, lv] = g.split(':');
    if (!(id in WEAPONS)) continue;
    const level = Math.min(5, Math.max(1, Number(lv) || 1));
    const owned = game.weapons.find((w) => w.id === id);
    if (owned) owned.level = level;
    else game.weapons.push({ id: id as keyof typeof WEAPONS, level, t: 0.3 });
  }
  resize();
  if (testBoss && testBoss in ENEMIES) game.summon(testBoss as EnemyKind);
  releaseStick();
  mode = 'play';
  show(null);
}

function cardHtml(c: Choice): string {
  if (c.kind === 'weapon') {
    const w = WEAPONS[c.id];
    const tag = c.level === 1 ? '<span class="new">NEW</span>' : `<span class="lv">Lv ${c.level}</span>`;
    return `<div class="icon">${w.icon}</div><div class="txt"><b>${w.name} ${tag}</b><span>${w.ups[c.level - 1]}</span></div>`;
  }
  if (c.kind === 'passive') {
    const p = PASSIVES[c.id];
    const tag = c.level === 1 ? '<span class="new">NEW</span>' : `<span class="lv">Lv ${c.level}</span>`;
    return `<div class="icon">${p.icon}</div><div class="txt"><b>${p.name} ${tag}</b><span>${p.desc}</span></div>`;
  }
  return `<div class="icon">🍗</div><div class="txt"><b>Snack</b><span>Heal half your health</span></div>`;
}

function showLevelUp(): void {
  mode = 'levelup';
  releaseStick();
  const box = $('cards');
  box.innerHTML = '';
  const shownAt = performance.now();
  game.choices!.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'card';
    b.innerHTML = cardHtml(c);
    b.addEventListener('click', () => {
      // ignore taps from a finger that was still down when the cards appeared
      if (performance.now() - shownAt < 350) return;
      game.choose(i);
      if (game.choices) showLevelUp();
      else {
        mode = 'play';
        show(null);
      }
    });
    box.appendChild(b);
  });
  show('levelup');
}

function showEnd(won: boolean): void {
  mode = 'end';
  if (game.time > bestTime()) localStorage.setItem(BEST_KEY, String(Math.min(RUN_TIME, game.time)));
  $('endTitle').textContent = won ? 'You survived! 🏆' : 'Overrun!';
  const weapons = game.weapons.map((w) => `${WEAPONS[w.id].icon}${w.level}`).join(' ');
  $('stats').innerHTML = `
    <div><b>${fmt(game.time)}</b><span>time</span></div>
    <div><b>${game.kills}</b><span>monsters</span></div>
    <div><b>${game.level}</b><span>level</span></div>
    <p class="weapons">${weapons}</p>`;
  setTimeout(() => show('end'), won ? 300 : 700);
}

function togglePause(): void {
  if (mode === 'play') {
    mode = 'paused';
    show('paused');
  } else if (mode === 'paused') {
    mode = 'play';
    show(null);
  }
}

$('start').addEventListener('click', showPick);
$('again').addEventListener('click', showPick);
$('pause').addEventListener('click', togglePause);
$('resume').addEventListener('click', togglePause);
$('quit').addEventListener('click', showMenu);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') togglePause();
});

// ---- loop ----

let last = performance.now();
function frame(t: number): void {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (mode === 'play') {
    const [mx, my] = moveInput();
    // small fixed steps keep fast monsters and bullets from skipping
    let left = dt;
    while (left > 1e-6 && mode === 'play') {
      const s = Math.min(left, 1 / 60);
      game.step(s, mx, my);
      left -= s;
      if (game.choices) break;
    }
    renderer.handle(game.drainEvents(), t / 1000);
    if (game.status !== 'playing') showEnd(game.status === 'won');
    else if (game.choices) showLevelUp();
  }
  renderer.render(ctx, game, cw, ch, dpr, t / 1000, mode === 'play' || mode === 'end' ? dt : 0);
  requestAnimationFrame(frame);
}
showMenu();
requestAnimationFrame(frame);
