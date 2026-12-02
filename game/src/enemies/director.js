// enemies/director.js — the wave director.
// Composes each wave, announces every spawn with a telegraph (distance plus
// counter hint) before the enemy appears, and calls the wave clear. A boss
// every 5th wave. Pure logic apart from Math.random callers pass in.
export function waveComp(wave) {
  const list = [];
  const add = (type, n) => {
    for (let i = 0; i < n; i++) list.push(type);
  };
  add('drifter', 4 + wave);
  if (wave >= 2) add('dasher', 1 + Math.floor(wave / 2));
  if (wave >= 3) add('weaver', 1 + Math.floor(wave / 3));
  if (wave >= 4) add('sniper', Math.floor(wave / 2));
  if (wave >= 5) add('minelayer', Math.floor(wave / 3));
  if (wave % 5 === 0) add('dreadnought', 1);
  return list;
}

export function createDirector() {
  return { queue: [], spawnT: 0, active: false };
}

// Build the spawn queue for a wave. Positions are picked at the arena edge;
// each entry carries a telegraph shown before the enemy appears.
export function startWaveDirector(director, wave, width, height, rng) {
  const comp = waveComp(wave);
  director.queue = comp.map((type, i) => {
    const edge = Math.floor(rng() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) {
      x = rng() * width;
      y = 30;
    } else if (edge === 1) {
      x = rng() * width;
      y = height - 30;
    } else if (edge === 2) {
      x = 30;
      y = rng() * height;
    } else {
      x = width - 30;
      y = rng() * height;
    }
    return { type, x, y, delay: 0.6 + i * 0.55 };
  });
  director.spawnT = 0;
  director.active = true;
}

// Advance the director. Returns spawned entries [{type, x, y}] and
// telegraphs [{x, y, type, text}] due this frame.
export function updateDirector(director, dt, ship) {
  const spawned = [];
  const telegraphs = [];
  if (!director.active) return { spawned, telegraphs };
  director.spawnT += dt;
  while (director.queue.length > 0 && director.queue[0].delay <= director.spawnT) {
    const next = director.queue.shift();
    spawned.push(next);
    const d = Math.round(Math.hypot(ship.x - next.x, ship.y - next.y));
    const hint = next.type === 'dasher'
      ? 'SIDESTEP BREAKS THE CHARGE'
      : next.type === 'sniper'
        ? 'BREAK THE AIM LINE'
        : next.type === 'minelayer'
          ? 'SHOOT THE MINES'
          : next.type === 'dreadnought'
            ? 'DREADNOUGHT — KITE IT INTO THE STORM'
            : 'INCOMING';
    telegraphs.push({ x: next.x, y: next.y, type: next.type, text: next.type.toUpperCase() + ' ' + d + 'm — ' + hint });
  }
  return { spawned, telegraphs };
}

export function directorDone(director, enemyCount) {
  return director.active && director.queue.length === 0 && enemyCount === 0;
}
