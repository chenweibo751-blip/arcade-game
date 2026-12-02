// NOVA RUSH — pure game rules. No DOM, no canvas, no side effects: every
// function here is covered by the node logic tests, and the gameplay files
// call these instead of re-implementing the numbers.
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function circleHit(ax, ay, ar, bx, by, br) {
  const r = ar + br;
  return dist2(ax, ay, bx, by) <= r * r;
}

// Enemies in a wave: 6 in wave 1, +3 every wave after.
function waveSize(wave) {
  return 6 + 3 * (wave - 1);
}

// Enemies get 6% faster every wave.
function waveSpeedMul(wave) {
  return 1 + 0.06 * (wave - 1);
}

// Every fifth wave is a boss wave.
function isBossWave(wave) {
  return wave % 5 === 0;
}

// The boss grows tougher with the wave number.
function bossHp(wave) {
  return 100 + wave * 10;
}

// The ordered spawn list for a wave: a shuffled mix of the six regular
// kinds, plus the boss first on a boss wave. `rand` is a () => [0,1) stream.
function composeWave(wave, rand) {
  const n = waveSize(wave);
  const kinds = [];
  const weights = [
    ['chaser', 0.34],
    ['spinner', 0.18],
    ['splitter', 0.14],
    ['spiker', 0.12],
    ['dasher', 0.12],
    ['weaver', 0.1],
  ];
  for (let i = 0; i < n; i++) {
    let total = 0;
    for (const [, w] of weights) total += w;
    let roll = rand() * total;
    let pick = 'chaser';
    for (const [kind, w] of weights) {
      roll -= w;
      if (roll <= 0) {
        pick = kind;
        break;
      }
    }
    kinds.push(pick);
  }
  // Shuffle so the wave never opens with the same kind twice in a row.
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = kinds[i];
    kinds[i] = kinds[j];
    kinds[j] = tmp;
  }
  if (isBossWave(wave)) kinds.unshift('boss');
  return kinds;
}

// Base points per kill, by enemy kind.
function baseScore(kind) {
  const table = {
    chaser: 10,
    spinner: 20,
    splitter: 30,
    spiker: 50,
    dasher: 25,
    weaver: 35,
    mini: 5,
    boss: 500,
  };
  return table[kind] || 0;
}

// Combo multiplier: +1 every 4 chained kills, capped at ×8.
function comboMult(comboKills) {
  return Math.min(8, 1 + Math.floor(comboKills / 4));
}

// Points for one kill at the current combo count.
function killScore(kind, comboKills) {
  return baseScore(kind) * comboMult(comboKills);
}

// Clearing a wave pays wave * 50.
function waveBonus(wave) {
  return wave * 50;
}

// What a kill drops: 2% of kills drop an extra life, another 10% drop a
// power-up (shield / rapid / spread / bomb). `rand` is a () => [0,1) stream.
function rollDrop(rand) {
  const roll = rand();
  if (roll < 0.02) return 'life';
  if (roll >= 0.12) return null;
  const pick = rand();
  if (pick < 0.3) return 'shield';
  if (pick < 0.55) return 'rapid';
  if (pick < 0.8) return 'spread';
  return 'bomb';
}

// A spawn point just outside one random edge of the arena.
function spawnPoint(rand, w, h, margin) {
  const edge = Math.floor(rand() * 4);
  if (edge === 0) return { x: rand() * w, y: -margin };
  if (edge === 1) return { x: w + margin, y: rand() * h };
  if (edge === 2) return { x: rand() * w, y: h + margin };
  return { x: -margin, y: rand() * h };
}

if (typeof module !== 'undefined') {
  module.exports = {
    clamp,
    dist2,
    circleHit,
    waveSize,
    waveSpeedMul,
    isBossWave,
    bossHp,
    composeWave,
    baseScore,
    comboMult,
    killScore,
    waveBonus,
    rollDrop,
    spawnPoint,
  };
}
