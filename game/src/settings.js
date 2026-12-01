// NOVA RUSH — tuning constants. One place for every number the game uses,
// so the balance can be read at a glance without hunting through the code.
'use strict';

const NOVA_SETTINGS = {
  // Canvas the game draws on. Screenshots are 1280x800 (the gate caps the
  // long side at 1280), so the game itself runs at exactly that size.
  WIDTH: 1280,
  HEIGHT: 800,

  // Player ship.
  PLAYER_RADIUS: 16,
  PLAYER_SPEED: 340,
  PLAYER_FIRE_INTERVAL: 0.16,
  PLAYER_MAX_LIVES: 3,
  PLAYER_INVULN_SECONDS: 2.0,
  PLAYER_THRUST: 2600,

  // Bullets.
  BULLET_SPEED: 720,
  BULLET_RADIUS: 4,
  BULLET_LIFE: 1.1,
  ENEMY_BULLET_SPEED: 240,
  ENEMY_BULLET_RADIUS: 5,

  // Enemies: points, health, speed and size per kind.
  ENEMY_KINDS: {
    chaser:   { points: 10, hp: 1, speed: 95,  radius: 16, color: '#ff5d73' },
    spinner:  { points: 20, hp: 1, speed: 165, radius: 14, color: '#ffb020' },
    splitter: { points: 30, hp: 2, speed: 70,  radius: 22, color: '#b06bff' },
    stinger:  { points: 50, hp: 2, speed: 80,  radius: 17, color: '#39d5ff' },
  },
  // Small shards a splitter breaks into.
  SHARD: { points: 5, hp: 1, speed: 210, radius: 9, color: '#c99aff' },

  // Waves.
  WAVE_BASE_COUNT: 6,
  WAVE_COUNT_STEP: 3,
  WAVE_SPEED_STEP: 0.06,
  WAVE_CLEAR_BONUS_PER_WAVE: 50,
  WAVE_BANNER_SECONDS: 2.2,

  // Combo: kills chained inside this window raise the multiplier.
  COMBO_WINDOW: 3.5,
  COMBO_MAX: 8,

  // Power-ups.
  POWERUP_DROP_CHANCE: 0.12,
  POWERUP_EXTRA_LIFE_CHANCE: 0.02,
  POWERUP_FALL_SPEED: 70,
  RAPID_SECONDS: 8,
  SPREAD_SECONDS: 10,

  // Feel.
  SHAKE_DECAY: 26,
  SHAKE_ON_HIT: 14,
  SHAKE_ON_KILL: 3,
  PARTICLE_COUNT_KILL: 26,
  PARTICLE_COUNT_HIT: 40,

  // Palette.
  COLORS: {
    bgTop: '#0a0620',
    bgMid: '#120a33',
    bgBottom: '#1c0b2e',
    grid: 'rgba(120, 90, 255, 0.10)',
    hudText: '#eaf6ff',
    hudDim: '#8fa8c8',
    score: '#ffe45e',
    combo: '#ff9d2e',
    wave: '#7df9ff',
    danger: '#ff5d73',
  },
};

if (typeof module !== 'undefined' && module.exports) module.exports = { NOVA_SETTINGS };
