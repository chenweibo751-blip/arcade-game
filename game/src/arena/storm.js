// arena/storm.js — the world itself is the enemy.
// A wall of solar plasma sweeps the arena on a timer. It hurts everything in
// its path, you and enemies alike. After each pass the safe arena shrinks.
// The HUD shows it as numbers: seconds to arrival, front position percent.
// Pure logic: no DOM, no canvas.
export const STORM_PERIOD = 16;
export const STORM_BAND = 96;
export const STORM_PLAYER_DPS = 14;
export const STORM_ENEMY_DPS = 26;
export const SHRINK_PER_PASS = 42;

export function createStorm() {
  return {
    nextIn: 14,
    front: -0.15,
    dir: 1,
    sweeping: false,
    speed: 0.26,
    passes: 0,
    shrink: 0,
    warnExtra: 0,
  };
}

export function stormPeriod(storm) {
  return Math.max(9, STORM_PERIOD - storm.passes * 0.8);
}

// Advance the timer. Returns 'sweep-start' when a sweep begins,
// 'sweep-end' when it finishes, '' otherwise.
export function updateStorm(storm, dt) {
  if (storm.sweeping) {
    storm.front += storm.dir * storm.speed * dt;
    const done = storm.dir > 0 ? storm.front >= 1.15 : storm.front <= -0.15;
    if (done) {
      storm.sweeping = false;
      storm.passes += 1;
      storm.shrink += SHRINK_PER_PASS;
      storm.nextIn = stormPeriod(storm);
      storm.front = storm.dir > 0 ? -0.15 : 1.15;
      storm.dir *= -1;
      return 'sweep-end';
    }
    return '';
  }
  storm.nextIn -= dt;
  if (storm.nextIn <= 0) {
    storm.sweeping = true;
    storm.front = storm.dir > 0 ? -0.15 : 1.15;
    return 'sweep-start';
  }
  return '';
}

// Seconds until the front arrives, counting the early-warning bonus.
export function stormWarningIn(storm) {
  return Math.max(0, storm.nextIn - storm.warnExtra);
}

export function frontX(storm, width) {
  return storm.front * width;
}

// Is a point inside the storm band right now?
export function inStorm(x, storm, width) {
  if (!storm.sweeping) return false;
  const fx = frontX(storm, width);
  return Math.abs(x - fx) <= STORM_BAND / 2;
}

// Front position as a percent across the arena, for the HUD.
export function frontPercent(storm) {
  return Math.max(0, Math.min(100, Math.round(storm.front * 100)));
}

// Safe rectangle after the collapses: the arena itself shrinks.
export function safeRect(storm, width, height) {
  const m = storm.shrink;
  return { x: m, y: m, w: width - m * 2, h: height - m * 2 };
}

export function clampToSafe(x, y, r, storm, width, height) {
  const s = safeRect(storm, width, height);
  return {
    x: Math.max(s.x + r, Math.min(s.x + s.w - r, x)),
    y: Math.max(s.y + r, Math.min(s.y + s.h - r, y)),
  };
}
