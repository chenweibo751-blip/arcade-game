// NOVA RUSH — the four enemy kinds, their movement, and the wave plan.
// Each kind is one clear shape and one behaviour, readable at a glance.
'use strict';

function NovaEnemies(settings, logic) {
  const S = settings;
  const list = [];

  function spawn(kind, x, y, wave) {
    const def = S.ENEMY_KINDS[kind];
    const speedMul = logic.waveSpeed(wave);
    const angle = Math.random() * Math.PI * 2;
    list.push({
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: def.hp,
      radius: def.radius,
      color: def.color,
      speed: def.speed * speedMul,
      angle,
      spin: (Math.random() - 0.5) * 3,
      shootTimer: 1.2 + Math.random() * 1.4,
      flash: 0,
      born: 0,
    });
  }

  function spawnShard(x, y, wave) {
    const def = S.SHARD;
    list.push({
      kind: 'shard',
      x,
      y,
      vx: 0,
      vy: 0,
      hp: def.hp,
      radius: def.radius,
      color: def.color,
      speed: def.speed * logic.waveSpeed(wave),
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 6,
      shootTimer: 0,
      flash: 0,
      born: 0,
    });
  }

  // Build one wave from the logic plan, entering from random edges.
  function spawnWave(wave, rng) {
    const plan = logic.waveComposition(wave);
    for (let i = 0; i < plan.count; i++) {
      const edge = Math.floor(rng() * 4);
      const p = logic.spawnPoint(edge, rng, S.WIDTH, S.HEIGHT);
      spawn(plan.kinds[i], p.x, p.y, wave);
    }
    return plan.count;
  }

  function update(dt, player, spawnEnemyBullet, audio) {
    for (const e of list) {
      e.born += dt;
      if (e.flash > 0) e.flash -= dt;
      const dx = player.state.x - e.x;
      const dy = player.state.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      if (e.kind === 'chaser' || e.kind === 'shard') {
        // Straight at the player, with a little wobble.
        e.vx += (nx * e.speed - e.vx) * Math.min(1, dt * 2.2);
        e.vy += (ny * e.speed - e.vy) * Math.min(1, dt * 2.2);
      } else if (e.kind === 'spinner') {
        // Circles the player, closing in slowly.
        const tx = nx * 0.55 + -ny * 0.85;
        const ty = ny * 0.55 + nx * 0.85;
        e.vx += (tx * e.speed - e.vx) * Math.min(1, dt * 2.5);
        e.vy += (ty * e.speed - e.vy) * Math.min(1, dt * 2.5);
        e.angle += e.spin * dt;
      } else if (e.kind === 'splitter') {
        // Lumbers forward, slowly turning toward the player.
        e.vx += (nx * e.speed - e.vx) * Math.min(1, dt * 1.4);
        e.vy += (ny * e.speed - e.vy) * Math.min(1, dt * 1.4);
        e.angle += dt * 0.8;
      } else if (e.kind === 'stinger') {
        // Keeps its distance and fires aimed shots.
        const want = 260;
        const push = dist < want ? -1 : 0.4;
        e.vx += (nx * e.speed * push - e.vx) * Math.min(1, dt * 2);
        e.vy += (ny * e.speed * push - e.vy) * Math.min(1, dt * 2);
        e.angle = Math.atan2(dy, dx);
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && dist < 560 && e.born > 0.6) {
          e.shootTimer = 2.0 + Math.random() * 0.8;
          spawnEnemyBullet(e.x, e.y, nx * S.ENEMY_BULLET_SPEED, ny * S.ENEMY_BULLET_SPEED);
          audio.enemyShoot();
        }
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      // Stay inside the arena once they have entered it.
      if (e.born > 1.5) {
        const m = e.radius;
        e.x = Math.max(m, Math.min(S.WIDTH - m, e.x));
        e.y = Math.max(m + 56, Math.min(S.HEIGHT - m, e.y));
      }
    }
  }

  function damage(e, amount) {
    e.hp -= amount;
    e.flash = 0.12;
    return e.hp <= 0;
  }

  function remove(e) {
    const i = list.indexOf(e);
    if (i >= 0) list.splice(i, 1);
  }

  function clear() {
    list.length = 0;
  }

  function draw(ctx) {
    for (const e of list) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.shadowColor = e.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.5;
      if (e.kind === 'chaser') {
        // Arrowhead.
        ctx.rotate(Math.atan2(e.vy, e.vx));
        ctx.beginPath();
        ctx.moveTo(e.radius, 0);
        ctx.lineTo(-e.radius * 0.8, -e.radius * 0.8);
        ctx.lineTo(-e.radius * 0.3, 0);
        ctx.lineTo(-e.radius * 0.8, e.radius * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.kind === 'spinner') {
        // Hexagon, spinning.
        ctx.rotate(e.angle);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = Math.cos(a) * e.radius;
          const py = Math.sin(a) * e.radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1a0b00';
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'splitter') {
        // Square with a pulsing core.
        ctx.rotate(e.angle);
        ctx.fillRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2);
        ctx.strokeRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        const inner = e.radius * 0.4;
        ctx.fillRect(-inner, -inner, inner * 2, inner * 2);
      } else if (e.kind === 'stinger') {
        // Diamond with a bright eye.
        ctx.rotate(e.angle);
        ctx.beginPath();
        ctx.moveTo(e.radius * 1.2, 0);
        ctx.lineTo(0, -e.radius * 0.7);
        ctx.lineTo(-e.radius * 1.2, 0);
        ctx.lineTo(0, e.radius * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(e.radius * 0.4, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Shard: small triangle.
        ctx.rotate(e.angle);
        ctx.beginPath();
        ctx.moveTo(e.radius, 0);
        ctx.lineTo(-e.radius, -e.radius * 0.8);
        ctx.lineTo(-e.radius, e.radius * 0.8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  return { list, spawn, spawnShard, spawnWave, update, damage, remove, clear, draw };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaEnemies };
