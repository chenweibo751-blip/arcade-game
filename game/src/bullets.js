// NOVA RUSH — bullets. Player shots are fast cyan bolts with a trail;
// enemy shots are slow magenta orbs. One store holds both lists.
function createBulletStore() {
  return { mine: [], foe: [] };
}

function spawnMine(store, x, y, angle, speed) {
  store.mine.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: CFG.BULLET_R,
    life: 1.6,
  });
}

function spawnFoe(store, x, y, angle, speed) {
  store.foe.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: 6,
    life: 6,
  });
}

function updateBullets(store, dt) {
  for (const b of store.mine) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  for (const b of store.foe) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  store.mine = store.mine.filter((b) => b.life > 0 && b.x > -40 && b.x < CFG.W + 40 && b.y > -40 && b.y < CFG.H + 40);
  store.foe = store.foe.filter((b) => b.life > 0 && b.x > -60 && b.x < CFG.W + 60 && b.y > -60 && b.y < CFG.H + 60);
}

function drawBullets(ctx, store) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of store.mine) {
    ctx.strokeStyle = 'rgba(41, 246, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.fillStyle = '#d8fbff';
    ctx.shadowColor = CFG.COLORS.cyan;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of store.foe) {
    ctx.fillStyle = '#ff5d8f';
    ctx.shadowColor = CFG.COLORS.magenta;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd7e8';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
