// NOVA RUSH — the player starship: thrust movement with a little glide,
// mouse aiming, firing, and the invulnerability blink after a hit.
'use strict';

function NovaPlayer(settings, input, audio) {
  const S = settings;
  const state = {
    x: S.WIDTH / 2,
    y: S.HEIGHT / 2 + 120,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    lives: S.PLAYER_MAX_LIVES,
    invuln: 0,
    fireTimer: 0,
    rapidTimer: 0,
    spreadTimer: 0,
    shield: false,
    thrust: 0,
  };

  function reset() {
    state.x = S.WIDTH / 2;
    state.y = S.HEIGHT / 2 + 120;
    state.vx = 0;
    state.vy = 0;
    state.angle = -Math.PI / 2;
    state.lives = S.PLAYER_MAX_LIVES;
    state.invuln = 0;
    state.fireTimer = 0;
    state.rapidTimer = 0;
    state.spreadTimer = 0;
    state.shield = false;
    state.thrust = 0;
  }

  function update(dt, spawnBullet) {
    const ax = input.axis();
    state.vx += ax.x * S.PLAYER_THRUST * dt;
    state.vy += ax.y * S.PLAYER_THRUST * dt;
    // Drag keeps the glide short and the ship responsive.
    state.vx *= Math.pow(0.12, dt);
    state.vy *= Math.pow(0.12, dt);
    const sp = Math.hypot(state.vx, state.vy);
    if (sp > S.PLAYER_SPEED) {
      state.vx = (state.vx / sp) * S.PLAYER_SPEED;
      state.vy = (state.vy / sp) * S.PLAYER_SPEED;
    }
    state.x += state.vx * dt;
    state.y += state.vy * dt;
    const m = S.PLAYER_RADIUS + 4;
    state.x = Math.max(m, Math.min(S.WIDTH - m, state.x));
    state.y = Math.max(m + 56, Math.min(S.HEIGHT - m, state.y));
    state.thrust = Math.hypot(ax.x, ax.y);

    // Aim at the mouse.
    state.angle = Math.atan2(input.mouse.y - state.y, input.mouse.x - state.x);

    if (state.invuln > 0) state.invuln -= dt;
    if (state.rapidTimer > 0) state.rapidTimer -= dt;
    if (state.spreadTimer > 0) state.spreadTimer -= dt;

    state.fireTimer -= dt;
    if (input.firing() && state.fireTimer <= 0) {
      const interval = state.rapidTimer > 0 ? S.PLAYER_FIRE_INTERVAL * 0.45 : S.PLAYER_FIRE_INTERVAL;
      state.fireTimer = interval;
      fire(spawnBullet);
    }
  }

  function fire(spawnBullet) {
    const spread = state.spreadTimer > 0;
    const angles = spread ? [-0.16, 0, 0.16] : [0];
    for (const off of angles) {
      const a = state.angle + off;
      spawnBullet(
        state.x + Math.cos(a) * (S.PLAYER_RADIUS + 6),
        state.y + Math.sin(a) * (S.PLAYER_RADIUS + 6),
        Math.cos(a) * S.BULLET_SPEED,
        Math.sin(a) * S.BULLET_SPEED,
      );
    }
    audio.shoot();
  }

  // Returns true when a life was actually lost (a shield absorbs it first).
  function takeHit() {
    if (state.invuln > 0) return false;
    if (state.shield) {
      state.shield = false;
      state.invuln = 1.2;
      return false;
    }
    state.lives -= 1;
    state.invuln = S.PLAYER_INVULN_SECONDS;
    return true;
  }

  function draw(ctx, t) {
    if (state.invuln > 0 && Math.floor(t * 14) % 2 === 0) return; // blink
    ctx.save();
    ctx.translate(state.x, state.y);
    ctx.rotate(state.angle);

    // Engine flame when thrusting.
    if (state.thrust > 0.1) {
      const fl = 14 + Math.random() * 10;
      const fg = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
      fg.addColorStop(0, 'rgba(255, 200, 90, 0.9)');
      fg.addColorStop(1, 'rgba(255, 90, 60, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(-14 - fl, 0);
      ctx.lineTo(-12, 6);
      ctx.closePath();
      ctx.fill();
    }

    // Hull: a swept dart with a glowing edge.
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#d8f6ff';
    ctx.strokeStyle = '#37e0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -12);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Cockpit.
    ctx.fillStyle = '#ff5d73';
    ctx.beginPath();
    ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Shield ring.
    if (state.shield) {
      ctx.strokeStyle = 'rgba(125, 249, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, S.PLAYER_RADIUS + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  return { state, reset, update, takeHit, draw };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaPlayer };
