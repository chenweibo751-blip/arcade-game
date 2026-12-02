// NOVA RUSH — tuning and palette. One place for every number the game uses,
// so balance changes never touch the gameplay files.
const CFG = {
  W: 1280,
  H: 800,

  PLAYER_R: 14,
  PLAYER_SPEED: 360,
  PLAYER_ACCEL: 2800,
  PLAYER_DRAG: 0.88,
  FIRE_INTERVAL: 0.14,
  FIRE_INTERVAL_RAPID: 0.07,
  BULLET_SPEED: 760,
  BULLET_R: 4,
  BULLET_DAMAGE: 1,

  COMBO_WINDOW: 3.5,
  COMBO_MAX_MULT: 8,
  COMBO_STEP: 4,

  DROP_CHANCE: 0.12,
  LIFE_DROP_CHANCE: 0.02,
  MAX_LIVES: 5,
  INVINCIBLE_TIME: 2.0,
  WAVE_CLEAR_BONUS_PER_WAVE: 50,
  SPAWN_INTERVAL: 0.32,
  BETWEEN_WAVES: 2.6,

  // Enemy base stats. Speed is multiplied by waveSpeedMul(wave).
  ENEMY: {
    chaser: { r: 16, hp: 1, speed: 96, score: 10, color: '#ff5d5d' },
    spinner: { r: 15, hp: 1, speed: 150, score: 20, color: '#ffb02e' },
    splitter: { r: 21, hp: 2, speed: 72, score: 30, color: '#7dff5e' },
    spiker: { r: 16, hp: 2, speed: 82, score: 50, color: '#c26bff' },
    dasher: { r: 13, hp: 1, speed: 130, score: 25, color: '#ff2fd6' },
    weaver: { r: 15, hp: 1, speed: 135, score: 35, color: '#29f6ff' },
    mini: { r: 9, hp: 1, speed: 180, score: 5, color: '#7dff5e' },
    boss: { r: 66, hp: 120, speed: 46, score: 500, color: '#ff3b5c' },
  },

  POWERUPS: {
    shield: { color: '#52ffa8', label: 'S', secs: 0 },
    rapid: { color: '#ffb02e', label: 'R', secs: 8 },
    spread: { color: '#c26bff', label: 'W', secs: 10 },
    bomb: { color: '#ff3b5c', label: 'B', secs: 0 },
    life: { color: '#ff7ab8', label: '+1', secs: 0 },
  },

  COLORS: {
    bgTop: '#070a24',
    bgBottom: '#02020c',
    grid: 'rgba(80, 120, 255, 0.05)',
    cyan: '#29f6ff',
    magenta: '#ff2fd6',
    gold: '#ffd23f',
    green: '#52ffa8',
    red: '#ff3b5c',
    violet: '#8b5cff',
    white: '#f2f6ff',
    dim: '#8b93b8',
  },
};
