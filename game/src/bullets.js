// NOVA RUSH — bullets: the player's shots and the stingers' return fire.
// Plain arrays, moved and culled every frame.
'use strict';

function NovaBullets(settings) {
  const S = settings;
  const playerShots = [];
  const enemyShots = [];

  function spawnPlayer(x, y, vx, vy) {
    playerShots.push({ x, y, vx, vy, life: S.BULLET_LIFE });
  }

  function spawnEnemy(x, y, vx, vy) {
    enemyShots.push({ x, y, vx, vy, life: 4 });
  }

  function update(dt) {
    for (const b of playerShots) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    for (let i = playerShots.length - 1; i >= 0; i--) {
      const b = playerShots[i];
      if (b.life <= 0 || b.x < -20 || b.x > S.WIDTH + 20 || b.y < -20 || b.y > S.HEIGHT + 20) {
        playerShots.splice(i, 1);
      }
    }
    for (const b of enemyShots) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    for (let i = enemyShots.length - 1; i >= 0; i--) {
      const b = enemyShots[i];
      if (b.life <= 0 || b.x < -20 || b.x > S.WIDTH + 20 || b.y < -20 || b.y > S.HEIGHT + 20) {
        enemyShots.splice(i, 1);
      }
    }
  }

  function clear() {
    playerShots.length = 0;
    enemyShots.length = 0;
  }

  function draw(ctx) {
    for (const b of playerShots) {
      ctx.save();
      ctx.shadowColor = '#7df9ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#c8f6ff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, S.BULLET_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const b of enemyShots) {
      ctx.save();
      ctx.shadowColor = '#ff5d73';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ff8fa3';
      ctx.beginPath();
      ctx.arc(b.x, b.y, S.ENEMY_BULLET_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  return { playerShots, enemyShots, spawnPlayer, spawnEnemy, update, clear, draw };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaBullets };
