// NOVA RUSH — a small seeded random generator (mulberry32), so the
// screenshot states and the logic tests can replay the exact same numbers.
'use strict';

function novaMulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one element of an array with the given random function.
function novaPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A number in [min, max) from the given random function.
function novaRange(rng, min, max) {
  return min + rng() * (max - min);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { novaMulberry32, novaPick, novaRange };
}
