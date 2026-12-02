// src/boot.js — wiring: canvas, loop, screens, collisions, hooks.
// The loop runs at a fixed 60Hz step. All numbers the game runs on live on
// the HUD; every death names its reason; R restarts instantly.
import {
  createRun, startRun, startWave, registerKill, registerGraze, registerVent,
  damagePlayer, waveCleared, ARENA_W, ARENA_H,
} from './core/run.js';
import { createInput, attachInput, isDown, wasPressed, endFrameInput } from './core/input.js';
import { sfx } from './core/audio.js';
import {
  payShot, isOvercharged, startVent, updateReactor,
  BOOST_DRAIN, BOOST_HEAT, SHIELD_DRAIN, CELL_VALUE,
} from './ship/reactor.js';
import {
  updateStorm, inStorm, clampToSafe,
  STORM_ENEMY_DPS,
} from './arena/storm.js';
import { makeEnemy, stepEnemy } from './enemies/types.js';
import {
  createDirector, startWaveDirector, updateDirector, directorDone,
} from './enemies/director.js';
import { drawUpgrades } from './hangar/loadout.js';
import { unlockCodex } from './codex/almanac.js';
import { burst, ring, floatText, updateFx } from './fx/particles.js';
import { draw } from './hud/display.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
attachInput(input, canvas);

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const state = createRun();
state.director = createDirector();
state.fireT = 0;
state.bossCry = '';
state.bossCryT = 0;
state.stars = [];
{
  const rng = mulberry32(1337);
  for (let i = 0; i < 110; i++) {
    state.stars.push({ x: rng() * ARENA_W, y: rng() * ARENA_H, r: 1 + rng() * 2, tw: 0.5 + rng() * 2, ph: rng() * 6 });
  }
}

function beginWave() {
  startWave(state);
  startWaveDirector(state.director, state.wave, ARENA_W, ARENA_H, Math.random);
  if (state.wave % 5 === 0) {
    state.warnings.push({ x: 640, y: 140, text: 'DREADNOUGHT APPROACHES', ttl: 2.2, maxTtl: 2.2 });
  }
}

function launch() {
  const keepDirector = state.director;
  const keepStars = state.stars;
  startRun(state, Math.random);
  state.director = keepDirector;
  state.stars = keepStars;
  state.fireT = 0;
  state.bossCry = '';
  state.bossCryT = 0;
  startWaveDirector(state.director, state.wave, ARENA_W, ARENA_H, Math.random);
  sfx.ui();
}

function toMenu() {
  const keepDirector = state.director;
  const keepStars = state.stars;
  const best = state.bestScore;
  Object.assign(state, createRun());
  state.director = keepDirector;
  state.stars = keepStars;
  state.fireT = 0;
  state.bossCry = '';
  state.bossCryT = 0;
  state.bestScore = best;
  state.screen = 'menu';
}

function chooseUpgrade(i) {
  const choice = state.hangarChoices[i];
  if (!choice) return;
  choice.apply(state.upgrades);
  if (choice.id === 'cell') state.reactor.maxEnergy = 100 + state.upgrades.maxEnergyBonus;
  if (choice.id === 'hull') {
    state.maxHull += 1;
    state.hull = Math.min(state.maxHull, state.hull + 1);
  }
  sfx.ui();
  beginWave();
  state.screen = 'playing';
}

function dropCells(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    state.cells.push({
      x, y,
      vx: Math.cos(a) * 60,
      vy: Math.sin(a) * 60,
      value: CELL_VALUE,
      t: Math.random() * 6,
    });
  }
}

function killEnemy(e, opts) {
  const gained = registerKill(state, e, opts);
  burst(state.fx, e.x, e.y, e.color, e.type === 'dreadnought' ? 60 : 22, 260);
  ring(state.fx, e.x, e.y, e.color, e.type === 'dreadnought' ? 160 : 70);
  floatText(state.fx, e.x, e.y - 18, '+' + gained, '#ffe14d', 17);
  if (e.type === 'dreadnought') {
    state.shake = 22;
    state.hitStop = 0.12;
  } else {
    state.hitStop = Math.max(state.hitStop, 0.045);
    state.shake = Math.max(state.shake, 5);
  }
  sfx.explode();
  dropCells(e.x, e.y, opts && opts.inStorm ? 3 : Math.random() < 0.4 ? 2 : 1);
}

let activeEnemy = null;
const enemyApi = {
  fireBullet(x, y, vx, vy, dmg, r) {
    state.ebullets.push({ x, y, vx, vy, dmg, r, grazed: false });
  },
  spawnMine(x, y) {
    state.mines.push({ x, y, r: 9, t: 0, armed: false });
  },
  warn(text) {
    const at = activeEnemy || { x: 640, y: 120 };
    state.warnings.push({ x: at.x, y: at.y, text, ttl: 1.4, maxTtl: 1.4 });
    sfx.warn();
  },
  bossCry(text) {
    state.bossCry = text;
    state.bossCryT = 2;
    sfx.warn();
  },
};

function update(dt) {
  const ship = state.ship;
  const reactor = state.reactor;

  // Movement: same-frame answer, clamped to the shrinking safe arena.
  let mx = 0;
  let my = 0;
  if (isDown(input, 'KeyW') || isDown(input, 'ArrowUp')) my -= 1;
  if (isDown(input, 'KeyS') || isDown(input, 'ArrowDown')) my += 1;
  if (isDown(input, 'KeyA') || isDown(input, 'ArrowLeft')) mx -= 1;
  if (isDown(input, 'KeyD') || isDown(input, 'ArrowRight')) mx += 1;
  const ml = Math.hypot(mx, my) || 1;
  const boosting = (isDown(input, 'ShiftLeft') || isDown(input, 'ShiftRight')) && reactor.energy > 0 && !reactor.venting;
  ship.boosting = boosting;
  const speed = boosting ? 600 : 340;
  ship.vx += (mx / ml) * 1400 * dt;
  ship.vy += (my / ml) * 1400 * dt;
  const sp = Math.hypot(ship.vx, ship.vy);
  const cap = sp > speed ? speed / sp : 1;
  ship.vx *= cap;
  ship.vy *= cap;
  ship.vx *= 0.92;
  ship.vy *= 0.92;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const clamped = clampToSafe(ship.x, ship.y, ship.r, state.storm, ARENA_W, ARENA_H);
  ship.x = clamped.x;
  ship.y = clamped.y;
  ship.angle = Math.atan2(input.mouseY - ship.y, input.mouseX - ship.x);
  if (boosting) {
    reactor.energy = Math.max(0, reactor.energy - BOOST_DRAIN * dt);
    reactor.heat = Math.min(reactor.maxHeat, reactor.heat + BOOST_HEAT * dt);
    if (reactor.heat >= reactor.maxHeat && !reactor.venting) {
      startVent(reactor, false);
      registerVent(state);
    }
  }

  // Shield: hold Space, drains the same pool as fire.
  ship.shieldUp = (isDown(input, 'Space')) && reactor.energy > 0 && !reactor.venting;
  if (ship.shieldUp) {
    reactor.energy = Math.max(0, reactor.energy - SHIELD_DRAIN * state.upgrades.shieldDrain * dt);
    if (reactor.energy <= 0) ship.shieldUp = false;
  }

  // Vent: V vents early on purpose; 100% heat forces it.
  if (wasPressed(input, 'KeyV') && !reactor.venting) {
    if (startVent(reactor, true)) {
      registerVent(state);
      ring(state.fx, ship.x, ship.y, '#37e6ff', 120);
      sfx.vent();
    }
  }
  updateReactor(reactor, dt);

  // Fire: hold mouse. Overcharge above the threshold doubles damage.
  state.fireT -= dt;
  if (input.mouseDown && state.fireT <= 0) {
    const over = isOvercharged(reactor, state.upgrades.overAt);
    const heatScale = (over ? 2 : 1) * state.upgrades.heatPerShot;
    if (payShot(reactor, heatScale)) {
      state.fireT = 0.12;
      state.stats.shots += 1;
      state.waveStats.shots += 1;
      const n = state.upgrades.projectiles;
      for (let k = 0; k < n; k++) {
        const spread = (k - (n - 1) / 2) * 0.12;
        const a = ship.angle + spread;
        state.bullets.push({
          x: ship.x + Math.cos(a) * 20,
          y: ship.y + Math.sin(a) * 20,
          vx: Math.cos(a) * 640,
          vy: Math.sin(a) * 640,
          r: 4,
          dmg: over ? 24 : 12,
          crit: Math.random() < 0.12,
          over,
        });
      }
      sfx.shoot();
    }
  }

  // Storm: the sweep, the damage, the collapse.
  const stormEvent = updateStorm(state.storm, dt);
  if (stormEvent === 'sweep-start') {
    state.warnings.push({ x: 640, y: 100, text: 'SOLAR STORM INCOMING', ttl: 2, maxTtl: 2 });
    sfx.storm();
  }
  if (inStorm(ship.x, state.storm, ARENA_W)) {
    damagePlayer(state, 0, 'CAUGHT BY THE STORM');
    if (state.screen !== 'playing') return;
  }
  for (const e of state.enemies) {
    if (inStorm(e.x, state.storm, ARENA_W)) {
      e.hp -= STORM_ENEMY_DPS * dt;
    }
  }

  // Director: spawn queue plus telegraphs.
  const { spawned, telegraphs } = updateDirector(state.director, dt, ship);
  for (const s of spawned) {
    const e = makeEnemy(s.type, s.x, s.y, state.wave);
    state.enemies.push(e);
    unlockCodex(state.codex, s.type);
  }
  for (const tg of telegraphs) {
    state.warnings.push({ x: tg.x, y: tg.y, text: tg.text, ttl: 1.4, maxTtl: 1.4 });
    sfx.warn();
  }

  // Enemies.
  for (const e of state.enemies) {
    activeEnemy = e;
    stepEnemy(e, ship, dt, enemyApi);
    const s = state.storm;
    const safe = { x: 0, y: 0, w: ARENA_W, h: ARENA_H };
    e.x = Math.max(safe.x + e.r, Math.min(safe.x + safe.w - e.r, e.x));
    e.y = Math.max(safe.y + e.r, Math.min(safe.y + safe.h - e.r, e.y));
  }
  activeEnemy = null;

  // Player bullets.
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d < e.r + b.r) {
        const dmg = b.crit ? b.dmg * 2 : b.dmg;
        e.hp -= dmg;
        e.killedByOver = b.over;
        b.dead = true;
        state.stats.hits += 1;
        state.waveStats.hits += 1;
        floatText(state.fx, e.x, e.y - e.r - 6, b.crit ? 'CRIT ' + dmg : '-' + dmg, b.crit ? '#ffe14d' : '#e8f4ff', b.crit ? 18 : 14);
        burst(state.fx, b.x, b.y, '#37e6ff', 4, 120);
        sfx.hit();
        break;
      }
    }
  }
  state.bullets = state.bullets.filter((b) => !b.dead && b.x > -20 && b.x < ARENA_W + 20 && b.y > -20 && b.y < ARENA_H + 20);

  // Enemy bullets: graze pays, shield blocks, hits cost a hull.
  for (const b of state.ebullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const d = Math.hypot(ship.x - b.x, ship.y - b.y);
    if (!b.grazed && d < ship.r + 12 && d >= ship.r + b.r) {
      b.grazed = true;
      registerGraze(state);
      floatText(state.fx, ship.x, ship.y - 26, 'GRAZE +50', '#7dff6a', 14);
      sfx.pickup();
    }
    if (d < ship.r + b.r) {
      b.dead = true;
      if (ship.shieldUp) {
        burst(state.fx, b.x, b.y, '#37e6ff', 6, 140);
      } else {
        damagePlayer(state, b.dmg, 'ENEMY FIRE');
        if (state.screen !== 'playing') return;
      }
    }
  }
  state.ebullets = state.ebullets.filter((b) => !b.dead && b.x > -20 && b.x < ARENA_W + 20 && b.y > -20 && b.y < ARENA_H + 20);

  // Mines.
  for (const m of state.mines) {
    m.t += dt;
    if (m.t > 0.5) m.armed = true;
    if (m.armed && Math.hypot(ship.x - m.x, ship.y - m.y) < 30) {
      m.dead = true;
      burst(state.fx, m.x, m.y, '#ff3b30', 26, 300);
      ring(state.fx, m.x, m.y, '#ff3b30', 90);
      damagePlayer(state, 0, 'MINED — SHOOT MINES FROM RANGE');
      if (state.screen !== 'playing') return;
    }
  }
  state.mines = state.mines.filter((m) => !m.dead);

  // Cells: magnet, collect.
  for (const c of state.cells) {
    c.t += dt;
    const d = Math.hypot(ship.x - c.x, ship.y - c.y);
    if (d < state.upgrades.magnet) {
      c.vx += ((ship.x - c.x) / (d || 1)) * 500 * dt;
      c.vy += ((ship.y - c.y) / (d || 1)) * 500 * dt;
    }
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (d < 30) {
      c.dead = true;
      reactor.energy = Math.min(reactor.maxEnergy, reactor.energy + c.value);
      floatText(state.fx, ship.x, ship.y - 24, '+' + c.value + ' ENERGY', '#7dff6a', 14);
      sfx.pickup();
    }
  }
  state.cells = state.cells.filter((c) => !c.dead);

  // Contact damage: ramming hurts both.
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(ship.x - e.x, ship.y - e.y);
    if (d < ship.r + e.r) {
      e.hp -= 30;
      damagePlayer(state, 0, e.name + ' RAM');
      if (state.screen !== 'playing') return;
    }
  }

  // Storm kills and dead enemies.
  for (const e of state.enemies) {
    if (e.hp <= 0) {
      const inSt = inStorm(e.x, state.storm, ARENA_W);
      killEnemy(e, { inStorm: inSt, over: !!e.killedByOver });
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);

  // Wave clear: queue empty, field empty.
  if (directorDone(state.director, state.enemies.length)) {
    const finished = waveCleared(state);
    for (const o of finished) {
      floatText(state.fx, 640, 300, 'CONTRACT DONE +500', '#7dff6a', 20);
    }
    state.hangarChoices = drawUpgrades(Math.random);
    state.screen = 'hangar';
    sfx.ui();
  }
}

function handleScreens() {
  // One transition per frame: the chain is if/else-if so a key that closes
  // a screen cannot reopen it in the same frame.
  const pC = wasPressed(input, 'KeyC');
  const pX = wasPressed(input, 'KeyX');
  const pP = wasPressed(input, 'KeyP');
  const pEsc = wasPressed(input, 'Escape');
  if (state.screen === 'menu') {
    if (wasPressed(input, 'Enter') || wasPressed(input, 'Mouse0')) launch();
  } else if (state.screen === 'hangar') {
    if (wasPressed(input, 'Digit1')) chooseUpgrade(0);
    else if (wasPressed(input, 'Digit2')) chooseUpgrade(1);
    else if (wasPressed(input, 'Digit3')) chooseUpgrade(2);
    else if (wasPressed(input, 'Mouse0')) {
      for (let i = 0; i < 3; i++) {
        const x = 180 + i * 320;
        if (input.mouseX >= x && input.mouseX <= x + 280 && input.mouseY >= 200 && input.mouseY <= 390) {
          chooseUpgrade(i);
        }
      }
    }
  } else if (state.screen === 'contracts' || state.screen === 'codex') {
    if (pC || pX || pEsc) {
      state.screen = 'playing';
    }
  } else if (state.screen === 'gameover') {
    if (wasPressed(input, 'KeyR')) launch();
    else if (wasPressed(input, 'Enter')) toMenu();
  } else if (state.screen === 'playing') {
    if (pP) {
      state.screen = 'paused';
    } else if (pC) {
      state.screen = 'contracts';
    } else if (pX) {
      state.screen = 'codex';
    }
  } else if (state.screen === 'paused') {
    if (pP) state.screen = 'playing';
  }
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  handleScreens();
  if (state.hitStop > 0) {
    state.hitStop -= dt;
  } else if (state.screen === 'playing') {
    acc += dt;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
      if (state.screen !== 'playing') {
        acc = 0;
        break;
      }
    }
  }
  state.t += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 40 * dt);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
  if (state.ship.invuln > 0) state.ship.invuln -= dt;
  if (state.bossCryT > 0) {
    state.bossCryT -= dt;
    if (state.bossCryT <= 0) state.bossCry = '';
  }
  for (const w of state.warnings) w.ttl -= dt;
  state.warnings = state.warnings.filter((w) => w.ttl > 0);
  updateFx(state.fx, dt);
  draw(ctx, state);
  endFrameInput(input);
}
requestAnimationFrame(frame);

// Hooks for play-testing and screenshots. The game itself never calls these.
window.__nova = {
  state,
  input,
  launch,
  setHeat(v) {
    state.reactor.heat = v;
  },
  setEnergy(v) {
    state.reactor.energy = v;
  },
  setScore(v) {
    state.score = v;
  },
  setCombo(v) {
    state.combo = v;
    state.mult = 1 + Math.min(v, 40) * 0.1;
  },
  setWave(v) {
    state.wave = v;
  },
  setHull(v) {
    state.hull = v;
  },
  spawn(type, x, y) {
    const e = makeEnemy(type, x !== undefined ? x : 640, y !== undefined ? y : 300, state.wave);
    state.enemies.push(e);
    unlockCodex(state.codex, type);
    return e;
  },
  stormNow() {
    state.storm.nextIn = 0;
  },
  openHangar() {
    state.hangarChoices = drawUpgrades(Math.random);
    state.screen = 'hangar';
  },
  openContracts() {
    state.screen = 'contracts';
  },
  openCodex() {
    state.screen = 'codex';
  },
  endRun(reason) {
    state.hull = 1;
    state.ship.invuln = 0;
    damagePlayer(state, 0, reason || 'SNIPER FIRE');
  },
};
