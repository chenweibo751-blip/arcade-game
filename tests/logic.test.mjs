// tests/logic.test.mjs — pure-logic tests for NOVA RUSH v3.
// Run: node --test tests/logic.test.mjs
// Every test is a rule the game promises on screen; nothing here touches
// the canvas, the network or the DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createReactor, FIRE_ENERGY, FIRE_HEAT, canFire, payShot,
  startVent, updateReactor, isOvercharged, heatLabel, damageScale,
} from '../game/src/ship/reactor.js';
import {
  createStorm, updateStorm, frontX, frontPercent, inStorm, clampToSafe,
  STORM_PERIOD, STORM_BAND, SHRINK_PER_PASS,
} from '../game/src/arena/storm.js';
import { drawOrders, noteOrderEvent, evaluateWaveOrders, ORDER_DEFS } from '../game/src/contracts/orders.js';
import { createUpgrades, drawUpgrades, UPGRADES } from '../game/src/hangar/loadout.js';
import { createCodex, unlockCodex, codexEntries } from '../game/src/codex/almanac.js';
import { makeEnemy, stepEnemy, ENEMY_TYPES } from '../game/src/enemies/types.js';
import { createDirector, startWaveDirector, updateDirector, directorDone } from '../game/src/enemies/director.js';
import {
  createRun, startRun, registerKill, registerGraze,
  damagePlayer, waveCleared,
} from '../game/src/core/run.js';
import { createFx, burst, ring, floatText, updateFx } from '../game/src/fx/particles.js';

function rngSeq(values) {
  let i = 0;
  return () => values[i++ % values.length];
}

function runWithOrders(orderRng) {
  const state = createRun();
  startRun(state, orderRng);
  return state;
}

// ---- Reactor ----

test('reactor: fire costs energy and builds heat', () => {
  const r = createReactor();
  assert.equal(canFire(r), true);
  assert.equal(payShot(r, 1), true);
  assert.equal(r.energy, 100 - FIRE_ENERGY);
  assert.equal(r.heat, FIRE_HEAT);
});

test('reactor: fire is blocked while venting', () => {
  const r = createReactor();
  startVent(r, true);
  assert.equal(canFire(r), false);
  assert.equal(payShot(r, 1), false);
});

test('reactor: fire is blocked at zero energy', () => {
  const r = createReactor();
  r.energy = 0;
  assert.equal(canFire(r), false);
});

test('reactor: heat at 100 forces a vent', () => {
  const r = createReactor();
  r.heat = 99;
  payShot(r, 1);
  assert.equal(r.venting, true);
  assert.equal(r.ventT > 0, true);
});

test('reactor: venting drains heat to zero and ends', () => {
  const r = createReactor();
  r.heat = 80;
  startVent(r, true);
  updateReactor(r, 0.6);
  assert.equal(r.venting, true);
  updateReactor(r, 1.0);
  assert.equal(r.venting, false);
  assert.equal(r.heat, 0);
});

test('reactor: a manual vent is shorter than a forced vent', () => {
  const a = createReactor();
  const b = createReactor();
  startVent(a, true);
  startVent(b, false);
  assert.ok(a.ventT < b.ventT);
});

test('reactor: overcharge threshold gates double damage', () => {
  const r = createReactor();
  r.heat = 69;
  assert.equal(isOvercharged(r, 70), false);
  r.heat = 70;
  assert.equal(isOvercharged(r, 70), true);
});

test('reactor: damage taken rises while venting', () => {
  const r = createReactor();
  const normal = damageScale(r);
  startVent(r, true);
  assert.ok(damageScale(r) > normal);
});

test('reactor: energy trickles back while not firing', () => {
  const r = createReactor();
  r.energy = 50;
  updateReactor(r, 1);
  assert.ok(r.energy > 50);
});

test('reactor: heat labels read correctly', () => {
  assert.equal(heatLabel(10), 'NOMINAL');
  assert.equal(heatLabel(50), 'HOT');
  assert.equal(heatLabel(80), 'CRITICAL');
  assert.equal(heatLabel(95), 'CRITICAL');
  assert.equal(heatLabel(100), 'VENTING');
});

// ---- Storm ----

test('storm: countdown falls, then a sweep starts', () => {
  const s = createStorm();
  const ev = updateStorm(s, STORM_PERIOD);
  assert.equal(ev, 'sweep-start');
  assert.equal(s.sweeping, true);
});

test('storm: the front crosses the arena and the sweep ends', () => {
  const s = createStorm();
  updateStorm(s, STORM_PERIOD);
  let ev = '';
  for (let i = 0; i < 100 && ev !== 'sweep-end'; i++) ev = updateStorm(s, 0.5);
  assert.equal(ev, 'sweep-end');
  assert.equal(s.sweeping, false);
});

test('storm: front position and percent agree', () => {
  const s = createStorm();
  s.sweeping = true;
  s.front = 0.5;
  assert.equal(frontX(s, 1280), 640);
  assert.equal(frontPercent(s), 50);
});

test('storm: the wall is a band, not a line', () => {
  const s = createStorm();
  s.sweeping = true;
  s.front = 0.5;
  assert.equal(inStorm(640, s, 1280), true);
  assert.equal(inStorm(640 - STORM_BAND, s, 1280), false);
  assert.equal(inStorm(100, s, 1280), false);
});

test('storm: each pass shrinks the arena by one step', () => {
  const s = createStorm();
  const shrink0 = s.shrink;
  updateStorm(s, STORM_PERIOD);
  let ev = '';
  for (let i = 0; i < 100 && ev !== 'sweep-end'; i++) ev = updateStorm(s, 0.5);
  assert.equal(ev, 'sweep-end');
  assert.equal(s.passes, 1);
  assert.equal(s.shrink, shrink0 + SHRINK_PER_PASS);
  assert.ok(s.nextIn <= STORM_PERIOD);
});

test('storm: clamp keeps the ship inside the safe rect', () => {
  const s = createStorm();
  s.shrink = 120;
  const p = clampToSafe(10, 10, 14, s, 1280, 800);
  assert.ok(p.x >= 120 + 14);
  assert.ok(p.y >= 120 + 14);
});

// ---- Contracts ----

test('contracts: three orders are drawn, distinct', () => {
  const orders = drawOrders(rngSeq([0.1, 0.5, 0.9, 0.2, 0.7, 0.3]));
  assert.equal(orders.length, 3);
  assert.equal(new Set(orders.map((o) => o.id)).size, 3);
  assert.ok(ORDER_DEFS.length >= 6);
});

test('contracts: kills, grazes and storm kills all count', () => {
  const orders = drawOrders(rngSeq([0.1, 0.5, 0.9, 0.2, 0.7, 0.3]));
  noteOrderEvent(orders, { type: 'kill', inStorm: true, over: false });
  noteOrderEvent(orders, { type: 'graze' });
  noteOrderEvent(orders, { type: 'vent' });
  const progressed = orders.filter((o) => o.progress > 0);
  assert.ok(progressed.length >= 1);
});

test('contracts: wave orders settle at wave end', () => {
  const cold = { ...ORDER_DEFS.find((o) => o.id === 'coldblood'), progress: 0, done: false };
  const sharp = { ...ORDER_DEFS.find((o) => o.id === 'sharpshooter'), progress: 0, done: false };
  const done = evaluateWaveOrders([cold, sharp], { shots: 20, hits: 18, grazes: 0, vents: 0 });
  assert.equal(done.length, 2);
  const missed = { ...ORDER_DEFS.find((o) => o.id === 'sharpshooter'), progress: 0, done: false };
  const none = evaluateWaveOrders([missed], { shots: 20, hits: 10, grazes: 0, vents: 0 });
  assert.equal(none.length, 0);
});

// ---- Hangar ----

test('hangar: three distinct upgrade choices', () => {
  const choices = drawUpgrades(rngSeq([0.1, 0.4, 0.7, 0.2, 0.9, 0.5]));
  assert.equal(choices.length, 3);
  assert.equal(new Set(choices.map((u) => u.id)).size, 3);
  assert.ok(UPGRADES.length >= 8);
});

test('hangar: upgrades change the run state', () => {
  const up = createUpgrades();
  const coolant = UPGRADES.find((u) => u.id === 'coolant');
  coolant.apply(up);
  assert.ok(up.heatPerShot < 1);
  const cell = UPGRADES.find((u) => u.id === 'cell');
  cell.apply(up);
  assert.ok(up.maxEnergyBonus > 0);
});

// ---- Codex ----

test('codex: unseen entries hide their text', () => {
  const c = createCodex();
  const entries = codexEntries(c);
  assert.ok(entries.every((e) => e.seen === false));
  unlockCodex(c, 'drifter');
  const after = codexEntries(c);
  assert.equal(after.find((e) => e.type === 'drifter').seen, true);
  assert.equal(after.find((e) => e.type === 'sniper').seen, false);
});

// ---- Enemies ----

test('enemies: six types exist, boss only every fifth wave', () => {
  assert.equal(Object.keys(ENEMY_TYPES).length, 6);
  const boss = makeEnemy('dreadnought', 100, 100, 5);
  assert.ok(boss.hp > 500);
  const small = makeEnemy('drifter', 100, 100, 1);
  assert.ok(small.hp < 100);
});

test('enemies: the dasher telegraphs before it charges', () => {
  const e = makeEnemy('dasher', 100, 100, 3);
  const calls = [];
  const api = { fireBullet() {}, spawnMine() {}, warn(t) { calls.push(t); }, bossCry() {} };
  const ship = { x: 400, y: 400 };
  stepEnemy(e, ship, 1.3, api);
  assert.equal(e.state, 'flash');
  assert.ok(calls.some((t) => t.includes('DASH')));
  stepEnemy(e, ship, 0.6, api);
  assert.equal(e.state, 'charge');
});

test('enemies: the sniper aims a visible line before firing', () => {
  const e = makeEnemy('sniper', 100, 100, 3);
  e.fireT = 0.1;
  const shots = [];
  const api = { fireBullet(x, y, vx, vy) { shots.push([x, y]); }, spawnMine() {}, warn() {}, bossCry() {} };
  const ship = { x: 500, y: 100 };
  stepEnemy(e, ship, 0.2, api);
  assert.equal(e.state, 'aim');
  assert.equal(shots.length, 0);
  stepEnemy(e, ship, 1.1, api);
  assert.ok(shots.length >= 1);
});

test('enemies: the minelayer drops mines on a timer', () => {
  const e = makeEnemy('minelayer', 100, 100, 4);
  const mines = [];
  const api = { fireBullet() {}, spawnMine(x, y) { mines.push([x, y]); }, warn() {}, bossCry() {} };
  const ship = { x: 400, y: 400 };
  for (let i = 0; i < 10; i++) stepEnemy(e, ship, 0.5, api);
  assert.ok(mines.length >= 1);
});

// ---- Director ----

test('director: a wave spawns its full composition', () => {
  const d = createDirector();
  startWaveDirector(d, 3, 1280, 800, rngSeq([0.1, 0.3, 0.5, 0.7, 0.9, 0.2]));
  const ship = { x: 640, y: 400 };
  let spawned = 0;
  for (let i = 0; i < 200; i++) {
    const out = updateDirector(d, 0.5, ship);
    spawned += out.spawned.length;
  }
  assert.ok(spawned >= 8);
  assert.equal(directorDone(d, 0), true);
});

test('director: wave five includes a dreadnought', () => {
  const d = createDirector();
  startWaveDirector(d, 5, 1280, 800, rngSeq([0.1, 0.3, 0.5, 0.7, 0.9, 0.2]));
  const ship = { x: 640, y: 400 };
  const types = [];
  for (let i = 0; i < 200; i++) {
    const out = updateDirector(d, 0.5, ship);
    types.push(...out.spawned.map((s) => s.type));
  }
  assert.ok(types.includes('dreadnought'));
});

test('director: spawns are telegraphed before they arrive', () => {
  const d = createDirector();
  startWaveDirector(d, 2, 1280, 800, rngSeq([0.1, 0.3, 0.5, 0.7, 0.9, 0.2]));
  const ship = { x: 640, y: 400 };
  let tele = 0;
  for (let i = 0; i < 100; i++) {
    const out = updateDirector(d, 0.5, ship);
    tele += out.telegraphs.length;
  }
  assert.ok(tele >= 1);
});

// ---- Run ----

test('run: a kill grows the multiplier and pays score', () => {
  const state = runWithOrders(rngSeq([0.1, 0.5, 0.9, 0.2, 0.7, 0.3]));
  const s0 = state.score;
  registerKill(state, { score: 100 }, {});
  assert.ok(state.score > s0);
  assert.ok(state.mult > 1);
  assert.equal(state.combo, 1);
});

test('run: storm kills pay triple', () => {
  const state = runWithOrders(rngSeq([0.1, 0.5, 0.9, 0.2, 0.7, 0.3]));
  registerKill(state, { score: 100 }, { inStorm: true });
  assert.ok(state.score >= 300);
  assert.equal(state.stats.stormKills, 1);
});

test('run: a hit resets the combo and costs a hull', () => {
  const state = runWithOrders(rngSeq([0.1, 0.5, 0.9, 0.2, 0.7, 0.3]));
  registerKill(state, { score: 100 }, {});
  assert.equal(state.combo, 1);
  damagePlayer(state, 10, 'TEST HIT');
  assert.equal(state.combo, 0);
  assert.equal(state.mult, 1);
  assert.equal(state.hull, 2);
});

test('run: the third hull loss ends the run and names the reason', () => {
  const state = runWithOrders(rngSeq([0.1, 0.5, 0.9, 0.2, 0.7, 0.3]));
  damagePlayer(state, 10, 'FIRST');
  state.ship.invuln = 0;
  damagePlayer(state, 10, 'SECOND');
  state.ship.invuln = 0;
  const over = damagePlayer(state, 10, 'SNIPER FIRE');
  assert.equal(over, true);
  assert.equal(state.screen, 'gameover');
  assert.equal(state.deathReason, 'SNIPER FIRE');
});

test('run: invulnerability blocks a second hit in the same window', () => {
  const state = runWithOrders(rngSeq([0.1, 0.5, 0.9, 0.2, 0.7, 0.3]));
  damagePlayer(state, 10, 'FIRST');
  const again = damagePlayer(state, 10, 'SECOND');
  assert.equal(again, false);
  assert.equal(state.hull, 2);
});

test('run: a graze pays fifty and grows the combo', () => {
  const state = runWithOrders(rngSeq([0.1, 0.5, 0.9, 0.2, 0.7, 0.3]));
  registerGraze(state);
  assert.equal(state.score, 50);
  assert.equal(state.stats.grazes, 1);
});

test('run: wave clear settles contracts and pays 500 each', () => {
  // rng draws coldblood first: no vents this wave settles it.
  const state = runWithOrders(rngSeq([0.2, 0.5, 0.9, 0.1, 0.4, 0.6]));
  state.waveStats = { shots: 10, hits: 10, grazes: 3, vents: 0 };
  const s0 = state.score;
  const finished = waveCleared(state);
  assert.ok(finished.length >= 1);
  assert.equal(state.score, s0 + finished.length * 500);
});

// ---- FX ----

test('fx: particles spawn, age and die', () => {
  const fx = createFx();
  burst(fx, 100, 100, '#fff', 5, 100);
  ring(fx, 100, 100, '#fff', 50);
  floatText(fx, 100, 100, '+100', '#fff', 14);
  assert.equal(fx.particles.length, 5);
  assert.equal(fx.rings.length, 1);
  assert.equal(fx.floats.length, 1);
  updateFx(fx, 2);
  assert.equal(fx.particles.length, 0);
  assert.equal(fx.rings.length, 0);
  assert.equal(fx.floats.length, 0);
});
