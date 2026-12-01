// NOVA RUSH — pure game logic with no DOM in it, so the node tests can
// load this file on its own and check the numbers the game plays by.
// The browser loads it as a classic script; node loads it with require.
'use strict';

function novaLogic(settings) {
  const S = settings;

  // How many enemies a wave holds, and which kinds appear in it.
  // Wave 1 is chasers only; spinners join at wave 2, splitters at wave 3,
  // stingers at wave 4. Later waves mix all four.
  function waveComposition(wave) {
    const count = S.WAVE_BASE_COUNT + (wave - 1) * S.WAVE_COUNT_STEP;
    const kinds = ['chaser'];
    if (wave >= 2) kinds.push('spinner');
    if (wave >= 3) kinds.push('splitter');
    if (wave >= 4) kinds.push('stinger');
    const plan = [];
    for (let i = 0; i < count; i++) plan.push(kinds[i % kinds.length]);
    return { count, kinds: plan };
  }

  // Speed multiplier for a wave: +6% per wave after the first.
  function waveSpeed(wave) {
    return 1 + (wave - 1) * S.WAVE_SPEED_STEP;
  }

  // Combo multiplier for a kill chain of length n: x1, x2, ... up to x8.
  function comboMultiplier(chain) {
    if (chain <= 0) return 1;
    return Math.min(chain, S.COMBO_MAX);
  }

  // Points for killing one enemy of a kind with the current chain length.
  function killScore(kind, chain) {
    const def = S.ENEMY_KINDS[kind] || S.SHARD;
    return def.points * comboMultiplier(chain);
  }

  // Bonus for clearing a wave.
  function waveClearBonus(wave) {
    return wave * S.WAVE_CLEAR_BONUS_PER_WAVE;
  }

  // Whether a kill chain is still alive: the gap since the last kill must
  // be inside the combo window.
  function comboAlive(secondsSinceKill) {
    return secondsSinceKill <= S.COMBO_WINDOW;
  }

  // Where an enemy enters: a point just outside one edge of the arena.
  function spawnPoint(edge, rng, width, height) {
    const m = 30;
    if (edge === 0) return { x: -m, y: rng() * height };
    if (edge === 1) return { x: width + m, y: rng() * height };
    if (edge === 2) return { x: rng() * width, y: -m };
    return { x: rng() * width, y: height + m };
  }

  return {
    waveComposition,
    waveSpeed,
    comboMultiplier,
    killScore,
    waveClearBonus,
    comboAlive,
    spawnPoint,
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { novaLogic };
else if (typeof window !== 'undefined') window.novaLogic = novaLogic;
