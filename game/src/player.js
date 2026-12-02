// NOVA RUSH — the player's starfighter NOVA-1: thrust movement with drag,
// mouse aiming, a flickering engine trail, and timed power-ups.
function createPlayer() {
  return {
    x: CFG.W / 2,
    y: CFG.H - 160,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    r: CFG.PLAYER_R,
    fireCd: 0,
    muzzle: 0,
    shield: 0,
    rapid: 0,
    spread: 0,
    inv: 0,
    alive: true,
    trail: [],
  };
}

function updatePlayer(p, dt, input) {
  const ax = input.axisX();
  const ay = input.axisY();
  const len = Math.hypot(ax, ay) || 1;
  p.vx += (ax / len) * CFG.PLAYER_ACCEL * dt;
  p.vy += (ay / len) * CFG.PLAYER_ACCEL * dt;
  p.vx *= Math.pow(CFG.PLAYER_DRAG, dt * 60);
  p.vy *= Math.pow(CFG.PLAYER_DRAG, dt * 60);
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > CFG.PLAYER_SPEED) {
    p.vx = (p.vx / speed) * CFG.PLAYER_SPEED;
    p.vy = (p.vy / speed) * CFG.PLAYER_SPEED;
  }
  p.x = clamp(p.x + p.vx * dt, p.r, CFG.W - p.r);
  p.y = clamp(p.y + p.vy * dt, p.r, CFG.H - p.r);
  p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);

  p.fireCd -= dt;
  p.muzzle = Math.max(0, p.muzzle - dt);
  if (p.rapid > 0) p.rapid -= dt;
  if (p.spread > 0) p.spread -= dt;
  if (p.inv > 0) p.inv -= dt;

  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > 14) p.trail.shift();
}

// Fire one volley: 1 shot, or 3 / 5 with spread. Returns true when a
// volley left the ship (for the muzzle flash and sound).
function tryFire(p, store, dt, input) {
  if (!input.firing()) return false;
  if (p.fireCd > 0) return false;
  const interval = p.rapid > 0 ? CFG.FIRE_INTERVAL_RAPID : CFG.FIRE_INTERVAL;
  p.fireCd = interval;
  p.muzzle = 0.06;
  const nx = Math.cos(p.angle);
  const ny = Math.sin(p.angle);
  const noseX = p.x + nx * (p.r + 6);
  const noseY = p.y + ny * (p.r + 6);
  const spread = p.spread > 0 ? 2 : 0;
  const angles = spread === 2 ? [-0.22, -0.11, 0, 0.11, 0.22] : spread === 1 ? [-0.13, 0, 0.13] : [0];
  for (const off of angles) {
    const a = p.angle + off;
    spawnMine(store, noseX, noseY, a, CFG.BULLET_SPEED);
  }
  Sound.shoot();
  return true;
}

function drawPlayer(ctx, p, t) {
  if (!p.alive) return;
  // Invincibility blink: skip the hull every other 0.1s.
  if (p.inv > 0 && Math.floor(t * 10) % 2 === 0) return;

  // Engine trail.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < p.trail.length; i++) {
    const s = p.trail[i];
    const f = i / p.trail.length;
    ctx.globalAlpha = f * 0.5;
    ctx.fillStyle = i % 2 ? CFG.COLORS.cyan : CFG.COLORS.magenta;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2 + f * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.shadowColor = CFG.COLORS.cyan;
  ctx.shadowBlur = 18;
  // Dart hull.
  ctx.fillStyle = '#0e2a4a';
  ctx.strokeStyle = CFG.COLORS.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit.
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#bff6ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Muzzle flash.
  if (p.muzzle > 0) {
    ctx.fillStyle = `rgba(255, 240, 170, ${p.muzzle / 0.06})`;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(34, -5);
    ctx.lineTo(34, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Shield ring.
  if (p.shield > 0) {
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = CFG.COLORS.green;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = CFG.COLORS.green;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 9 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
