// core/run.js — the run: state, wave flow, scoring, death.
// One run is one attempt: 3 hulls, waves that escalate, contracts that pay,
// a score multiplier that only grows while you do not get hit. Pure state
// transitions; the canvas never appears here.
import { createReactor } from '../ship/reactor.js';
import { createStorm } from '../arena/storm.js';
import { drawOrders, noteOrderEvent, evaluateWaveOrders } from '../contracts/orders.js';
import { createUpgrades } from '../hangar/loadout.js';
import { createCodex } from '../codex/almanac.js';
import { createFx } from '../fx/particles.js';

export const ARENA_W = 1280;
export const ARENA_H = 800;

export function createRun() {
  return {
    screen: 'menu',
    t: 0,
    wave: 0,
    score: 0,
    mult: 1,
    combo: 0,
    bestCombo: 0,
    bestScore: 0,
    hull: 3,
    maxHull: 3,
    ship: { x: ARENA_W / 2, y: ARENA_H / 2, vx: 0, vy: 0, angle: 0, r: 14, alive: true, invuln: 0, shieldUp: false, boosting: false },
    reactor: createReactor(),
    storm: createStorm(),
    enemies: [],
    bullets: [],
    ebullets: [],
    cells: [],
    mines: [],
    warnings: [],
    fx: createFx(),
    orders: [],
    upgrades: createUpgrades(),
    codex: createCodex(),
    stats: { kills: 0, shots: 0, hits: 0, grazes: 0, vents: 0, stormKills: 0, overKills: 0 },
    waveStats: { shots: 0, hits: 0, grazes: 0, vents: 0 },
    hangarChoices: [],
    deathReason: '',
    shake: 0,
    hitStop: 0,
    flash: 0,
    bossWarned: false,
  };
}

export function startRun(state, rng) {
  const fresh = createRun();
  Object.assign(state, fresh);
  state.screen = 'playing';
  state.bestScore = 0;
  state.orders = drawOrders(rng || Math.random);
  startWave(state);
}

export function startWave(state) {
  state.wave += 1;
  state.waveStats = { shots: 0, hits: 0, grazes: 0, vents: 0 };
  state.bossWarned = false;
}

// Score: base x multiplier, x3 for storm kills, x2 for overcharge kills.
// The multiplier grows with kills made without taking damage, to x5.
export function addScore(state, base, opts) {
  let points = base * state.mult;
  if (opts && opts.inStorm) points *= 3;
  if (opts && opts.over) points *= 2;
  state.score += Math.round(points);
  return Math.round(points);
}

export function registerKill(state, enemy, opts) {
  state.stats.kills += 1;
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.mult = 1 + Math.min(state.combo, 40) * 0.1;
  if (opts && opts.inStorm) state.stats.stormKills += 1;
  if (opts && opts.over) state.stats.overKills += 1;
  const gained = addScore(state, enemy.score, opts);
  noteOrderEvent(state.orders, { type: 'kill', inStorm: !!(opts && opts.inStorm), over: !!(opts && opts.over) });
  return gained;
}

export function registerGraze(state) {
  state.stats.grazes += 1;
  state.waveStats.grazes += 1;
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.mult = 1 + Math.min(state.combo, 40) * 0.1;
  state.score += 50;
  noteOrderEvent(state.orders, { type: 'graze' });
}

export function registerVent(state) {
  state.stats.vents += 1;
  state.waveStats.vents += 1;
  noteOrderEvent(state.orders, { type: 'vent' });
}

// A hit lands. One hit costs one hull — the number that matters is the
// reason, which the game-over screen shows. Returns true when the run ends.
export function damagePlayer(state, dmg, reason) {
  if (!state.ship.alive || state.ship.invuln > 0) return false;
  state.hull -= 1;
  state.combo = 0;
  state.mult = 1;
  state.ship.invuln = 1.2;
  state.shake = 14;
  state.flash = 0.35;
  state.deathReason = reason || 'HULL BREACH';
  if (state.hull <= 0) {
    state.hull = 0;
    state.ship.alive = false;
    state.screen = 'gameover';
    state.bestScore = Math.max(state.bestScore, state.score);
    return true;
  }
  return false;
}

// Wave cleared: settle the wave contracts, pay +500 each, return them.
export function waveCleared(state) {
  const finished = evaluateWaveOrders(state.orders, state.waveStats);
  for (const order of finished) {
    state.score += 500;
  }
  return finished;
}

export function restartRun(state, rng) {
  startRun(state, rng || Math.random);
}
