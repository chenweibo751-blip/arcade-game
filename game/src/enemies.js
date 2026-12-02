// NOVA RUSH — enemies. Six regular kinds with distinct movement and attack
// patterns, plus a dreadnought boss on every fifth wave. Every kind is a
// neon polygon with a glow; a hit flashes it white for 0.12s.
function createEnemy(kind, x, y, wave, rand) {
  const base = CFG.ENEMY[kind];
  const mul = waveSpeedMul(wave);
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    r: base.r,
    hp: base.hp,
    maxHp: base.hp,
    speed: base.speed * mul,
    score: base.score,
    color: base.color,
    angle: rand() * Math.PI * 2,
    spin: (rand() - 0.5) * 2.4,
    fireCd: 1 + rand() * 1.4,
    flash: 0,
    t: 0,
    phase: rand() * Math.PI * 2,
    anchorX: x,
    anchorY: y,
    orbitR: 70 + rand() * 60,
    dashCd: 1.4 + rand() * 1.2,
    dashT: 0,
    dashX: 0,
    dashY: 0,
  };
}

function updateEnemy(e, dt, player, foeStore, t) {
  e.t += dt;
  e.flash = Math.max(0, e.flash - dt);
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = dx / d;
  const ny = dy / d;

  if (e.kind === 'chaser' || e.kind === 'mini') {
    e.vx += nx * e.speed * 2.4 * dt;
    e.vy += ny * e.speed * 2.4 * dt;
    const sp = Math.hypot(e.vx, e.vy);
    if (sp > e.speed) {
      e.vx = (e.vx / sp) * e.speed;
      e.vy = (e.vy / sp) * e.speed;
    }
    e.angle = Math.atan2(e.vy, e.vx);
  } else if (e.kind === 'spinner') {
    e.anchorX += nx * 34 * dt;
    e.anchorY += ny * 34 * dt;
    e.angle += e.spin * dt * 2.2;
    e.x = e.anchorX + Math.cos(e.angle) * e.orbitR;
    e.y = e.anchorY + Math.sin(e.angle) * e.orbitR;
    e.vx = 0;
    e.vy = 0;
  } else if (e.kind === 'splitter') {
    e.vx += nx * e.speed * 1.6 * dt;
    e.vy += ny * e.speed * 1.6 * dt;
    const sp = Math.hypot(e.vx, e.vy);
    if (sp > e.speed) {
      e.vx = (e.vx / sp) * e.speed;
      e.vy = (e.vy / sp) * e.speed;
    }
    e.angle += e.spin * dt;
  } else if (e.kind === 'spiker') {
    // Hold ~260px and strafe, firing aimed shots.
    const want = d < 220 ? -1 : d > 300 ? 1 : 0;
    e.vx += (nx * want * e.speed + -ny * 0.7 * e.speed) * dt * 2;
    e.vy += (ny * want * e.speed + nx * 0.7 * e.speed) * dt * 2;
    const sp = Math.hypot(e.vx, e.vy);
    if (sp > e.speed) {
      e.vx = (e.vx / sp) * e.speed;
      e.vy = (e.vy / sp) * e.speed;
    }
    e.angle = Math.atan2(dy, dx);
    e.fireCd -= dt;
    if (e.fireCd <= 0 && d < 620) {
      spawnFoe(foeStore, e.x, e.y, Math.atan2(dy, dx), 300);
      e.fireCd = 1.6 + Math.random() * 0.8;
    }
  } else if (e.kind === 'dasher') {
    e.dashCd -= dt;
    if (e.dashT > 0) {
      e.dashT -= dt;
      e.vx = e.dashX * 520;
      e.vy = e.dashY * 520;
    } else if (e.dashCd <= 0) {
      // Telegraph: freeze and flash, then lunge next update.
      e.flash = 0.35;
      e.dashX = nx;
      e.dashY = ny;
      e.dashT = 0.35;
      e.dashCd = 2.0 + Math.random() * 0.8;
      e.vx = 0;
      e.vy = 0;
    } else {
      e.vx += nx * e.speed * dt;
      e.vy += ny * e.speed * dt;
      const sp = Math.hypot(e.vx, e.vy);
      if (sp > e.speed * 0.6) {
        e.vx = (e.vx / sp) * e.speed * 0.6;
        e.vy = (e.vy / sp) * e.speed * 0.6;
      }
    }
    e.angle = Math.atan2(e.vy, e.vx);
  } else if (e.kind === 'weaver') {
    e.vx = Math.sin(e.t * 3 + e.phase) * 170;
    e.vy = 62;
    e.angle = Math.atan2(e.vy, e.vx);
  }
  if (e.kind !== 'spinner') {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  }
  // Soft bounce off the arena walls.
  if (e.x < e.r) {
    e.x = e.r;
    e.vx = Math.abs(e.vx);
  }
  if (e.x > CFG.W - e.r) {
    e.x = CFG.W - e.r;
    e.vx = -Math.abs(e.vx);
  }
  if (e.y < e.r) {
    e.y = e.r;
    e.vy = Math.abs(e.vy);
  }
  if (e.y > CFG.H - e.r) {
    e.y = CFG.H - e.r;
    e.vy = -Math.abs(e.vy);
  }
}

function drawEnemy(ctx, e, t) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = e.color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#0a0a1e';
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  const r = e.r;
  ctx.beginPath();
  if (e.kind === 'chaser' || e.kind === 'mini' || e.kind === 'dasher') {
    ctx.rotate(e.angle);
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.8, -r * 0.75);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.8, r * 0.75);
    ctx.closePath();
  } else if (e.kind === 'spinner') {
    ctx.rotate(e.angle);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (e.kind === 'splitter') {
    ctx.rotate(e.angle * 0.5);
    ctx.rect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
  } else if (e.kind === 'spiker') {
    ctx.rotate(e.angle);
    ctx.moveTo(r, 0);
    ctx.lineTo(0, -r * 0.7);
    ctx.lineTo(-r, 0);
    ctx.lineTo(0, r * 0.7);
    ctx.closePath();
  } else if (e.kind === 'weaver') {
    ctx.rotate(Math.sin(e.t * 2 + e.phase) * 0.5);
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r, 0, 0, r);
    ctx.quadraticCurveTo(-r, 0, 0, -r);
  }
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Core dot.
  ctx.fillStyle = e.color;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.5, r * 0.22), 0, Math.PI * 2);
  ctx.fill();
  // Hit flash.
  if (e.flash > 0) {
    ctx.globalAlpha = Math.min(1, e.flash / 0.12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- Boss: the DREADNOUGHT, one per boss wave -------------------------
function createBoss(wave, rand) {
  const hp = bossHp(wave);
  return {
    kind: 'boss',
    x: CFG.W / 2,
    y: -80,
    vx: 0,
    vy: 0,
    r: CFG.ENEMY.boss.r,
    hp,
    maxHp: hp,
    speed: CFG.ENEMY.boss.speed,
    score: CFG.ENEMY.boss.score,
    color: CFG.ENEMY.boss.color,
    angle: 0,
    flash: 0,
    t: 0,
    phase: rand() * Math.PI * 2,
    state: 'enter',
    fireCd: 2,
    radialCd: 3.4,
    burstLeft: 0,
    burstCd: 0,
  };
}

function updateBoss(b, dt, player, foeStore, t) {
  b.t += dt;
  b.flash = Math.max(0, b.flash - dt);
  if (b.state === 'enter') {
    b.y += 90 * dt;
    if (b.y >= 150) {
      b.y = 150;
      b.state = 'fight';
    }
    return;
  }
  // Strafe across the top on a slow sine.
  b.x = CFG.W / 2 + Math.sin(b.t * 0.45 + b.phase) * 380;
  b.y = 150 + Math.sin(b.t * 0.9) * 26;
  b.angle += dt * 0.4;

  // Aimed 3-round bursts.
  b.fireCd -= dt;
  if (b.fireCd <= 0) {
    b.burstLeft = 3;
    b.burstCd = 0;
    b.fireCd = 1.9;
  }
  if (b.burstLeft > 0) {
    b.burstCd -= dt;
    if (b.burstCd <= 0) {
      const a = Math.atan2(player.y - b.y, player.x - b.x);
      spawnFoe(foeStore, b.x, b.y + 30, a - 0.12, 320);
      spawnFoe(foeStore, b.x, b.y + 30, a, 320);
      spawnFoe(foeStore, b.x, b.y + 30, a + 0.12, 320);
      b.burstLeft--;
      b.burstCd = 0.22;
    }
  }
  // Radial ring every few seconds.
  b.radialCd -= dt;
  if (b.radialCd <= 0) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + b.angle;
      spawnFoe(foeStore, b.x, b.y, a, 200);
    }
    b.radialCd = 3.6;
  }
}

function drawBoss(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.shadowColor = b.color;
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#160818';
  ctx.strokeStyle = b.color;
  ctx.lineWidth = 3;
  // Rotating outer hex ring.
  ctx.save();
  ctx.rotate(b.angle);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * (b.r + 12);
    const py = Math.sin(a) * (b.r + 12);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  // Hull.
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * b.r;
    const py = Math.sin(a) * b.r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Core: pulsing eye.
  const pulse = 0.7 + 0.3 * Math.sin(t * 5);
  ctx.shadowBlur = 20;
  ctx.fillStyle = `rgba(255, 80, 110, ${pulse})`;
  ctx.beginPath();
  ctx.arc(0, 0, 16 + pulse * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd7e8';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  if (b.flash > 0) {
    ctx.globalAlpha = Math.min(1, b.flash / 0.12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
