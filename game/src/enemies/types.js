// enemies/types.js — every enemy: definition plus its own AI.
// Each type has a readable pattern and a named counter (see codex/almanac).
// Enemies are plain objects; stepEnemy mutates one and reports what it did
// through the api (fireBullet, spawnMine, warn). No DOM, no canvas.
export const ENEMY_TYPES = {
  drifter: {
    name: 'DRIFTER', hp: 20, speed: 55, score: 100, color: '#ff5d8f', radius: 16,
  },
  dasher: {
    name: 'DASHER', hp: 30, speed: 70, score: 150, color: '#ff9f1c', radius: 15,
  },
  weaver: {
    name: 'WEAVER', hp: 25, speed: 80, score: 150, color: '#c77dff', radius: 15,
  },
  sniper: {
    name: 'SNIPER', hp: 25, speed: 42, score: 200, color: '#ff3b30', radius: 14,
  },
  minelayer: {
    name: 'MINELAYER', hp: 35, speed: 45, score: 200, color: '#7bd389', radius: 16,
  },
  dreadnought: {
    name: 'DREADNOUGHT', hp: 900, speed: 30, score: 2000, color: '#ffb02e', radius: 46,
  },
};

export function makeEnemy(type, x, y, wave) {
  const def = ENEMY_TYPES[type];
  const scale = 1 + (wave - 1) * 0.12;
  return {
    type,
    name: def.name,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: Math.round(def.hp * scale),
    maxHp: Math.round(def.hp * scale),
    r: def.radius,
    score: def.score,
    color: def.color,
    t: 0,
    state: 'enter',
    stateT: 0,
    angle: 0,
    fireT: 1.5 + Math.random() * 1.5,
    aimX: 0,
    aimY: 0,
    chargeX: 0,
    chargeY: 0,
    phase: 0,
  };
}

function distToShip(e, ship) {
  const dx = ship.x - e.x;
  const dy = ship.y - e.y;
  return { dx, dy, d: Math.hypot(dx, dy) || 1 };
}

function aimAt(e, ship, speed) {
  const { dx, dy, d } = distToShip(e, ship);
  e.vx = (dx / d) * speed;
  e.vy = (dy / d) * speed;
}

// One AI step. api: { fireBullet(x, y, vx, vy, dmg, r), spawnMine(x, y),
// warn(text), bossCry(text) }.
export function stepEnemy(e, ship, dt, api) {
  const def = ENEMY_TYPES[e.type];
  e.t += dt;
  e.stateT += dt;
  const { dx, dy, d } = distToShip(e, ship);

  if (e.type === 'drifter') {
    aimAt(e, ship, def.speed);
    e.fireT -= dt;
    if (e.fireT <= 0 && d < 560) {
      const sp = 240;
      api.fireBullet(e.x, e.y, (dx / d) * sp, (dy / d) * sp, 10, 5);
      e.fireT = 2.2;
    }
  } else if (e.type === 'dasher') {
    if (e.state === 'enter' || e.state === 'stalk') {
      aimAt(e, ship, def.speed * 0.8);
      if (e.stateT > 1.2) {
        e.state = 'flash';
        e.stateT = 0;
        e.chargeX = dx / d;
        e.chargeY = dy / d;
        api.warn('DASHER ' + Math.round(d) + 'm — SIDESTEP BREAKS THE CHARGE');
      }
    } else if (e.state === 'flash') {
      e.vx = 0;
      e.vy = 0;
      if (e.stateT > 0.5) {
        e.state = 'charge';
        e.stateT = 0;
        e.vx = e.chargeX * 520;
        e.vy = e.chargeY * 520;
      }
    } else if (e.state === 'charge') {
      if (e.stateT > 0.6) {
        e.state = 'recover';
        e.stateT = 0;
      }
    } else {
      e.vx *= 0.9;
      e.vy *= 0.9;
      if (e.stateT > 0.8) {
        e.state = 'stalk';
        e.stateT = 0;
      }
    }
  } else if (e.type === 'weaver') {
    const perp = Math.sin(e.t * 3.2) * 90;
    const nx = dx / d;
    const ny = dy / d;
    e.vx = nx * def.speed + -ny * perp;
    e.vy = ny * def.speed + nx * perp;
    e.fireT -= dt;
    if (e.fireT <= 0 && d < 520) {
      const sp = 220;
      for (const a of [-0.28, 0, 0.28]) {
        const base = Math.atan2(dy, dx) + a;
        api.fireBullet(e.x, e.y, Math.cos(base) * sp, Math.sin(base) * sp, 8, 5);
      }
      e.fireT = 2.8;
    }
  } else if (e.type === 'sniper') {
    if (d > 420) {
      aimAt(e, ship, def.speed);
    } else if (d < 300) {
      aimAt(e, ship, -def.speed);
    } else {
      e.vx = 0;
      e.vy = 0;
    }
    if (e.state === 'enter' || e.state === 'reposition') {
      e.fireT -= dt;
      if (e.fireT <= 0 && d < 640) {
        e.state = 'aim';
        e.stateT = 0;
        e.aimX = ship.x;
        e.aimY = ship.y;
        api.warn('SNIPER AIMING — BREAK THE LINE');
      }
    } else if (e.state === 'aim') {
      e.vx = 0;
      e.vy = 0;
      if (e.stateT > 1.0) {
        const ax = e.aimX - e.x;
        const ay = e.aimY - e.y;
        const ad = Math.hypot(ax, ay) || 1;
        api.fireBullet(e.x, e.y, (ax / ad) * 520, (ay / ad) * 520, 18, 6);
        e.state = 'reposition';
        e.stateT = 0;
        e.fireT = 2.4;
      }
    }
  } else if (e.type === 'minelayer') {
    if (d > 320) {
      aimAt(e, ship, def.speed);
    } else {
      e.vx = 0;
      e.vy = 0;
    }
    e.fireT -= dt;
    if (e.fireT <= 0) {
      api.spawnMine(e.x, e.y);
      e.fireT = 3.0;
    }
  } else if (e.type === 'dreadnought') {
    if (d > 380) {
      aimAt(e, ship, def.speed);
    } else {
      e.vx = 0;
      e.vy = 0;
    }
    e.fireT -= dt;
    if (e.fireT <= 0) {
      if (e.phase === 0) {
        // Aimed triple burst.
        for (let k = 0; k < 3; k++) {
          const a = Math.atan2(dy, dx) + (k - 1) * 0.16;
          api.fireBullet(e.x, e.y, Math.cos(a) * 300, Math.sin(a) * 300, 14, 7);
        }
        e.phase = 1;
        e.fireT = 1.6;
      } else {
        // Ring barrage, telegraphed by name.
        api.bossCry('RING BARRAGE INCOMING');
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          api.fireBullet(e.x, e.y, Math.cos(a) * 170, Math.sin(a) * 170, 12, 6);
        }
        e.phase = 0;
        e.fireT = 2.6;
      }
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
}
