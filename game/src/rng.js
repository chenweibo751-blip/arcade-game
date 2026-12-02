// Deterministic randomness for NOVA RUSH: every random choice in the game
// draws from a seeded mulberry32 stream, so a fixed seed replays the same
// waves, drops and starfields exactly.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A uniform float in [min, max).
function randRange(rand, min, max) {
  return min + rand() * (max - min);
}

// A uniform integer in [min, max] inclusive.
function randInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

// One element of arr, uniformly.
function randPick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)];
}

// A weighted pick: entries are [value, weight].
function randWeighted(rand, entries) {
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = rand() * total;
  for (const [v, w] of entries) {
    roll -= w;
    if (roll <= 0) return v;
  }
  return entries[entries.length - 1][0];
}

if (typeof module !== 'undefined') {
  module.exports = { mulberry32, randRange, randInt, randPick, randWeighted };
}
