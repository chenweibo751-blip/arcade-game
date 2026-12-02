// NOVA RUSH — particles: explosion sparks, expanding shockwave rings and
// floating score text. All additive, all short-lived, all cheap.
function createParticles() {
  return { sparks: [], rings: [], texts: [] };
}

function burst(p, x, y, color, n, power) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.35 + Math.random() * 0.65) * power;
    p.sparks.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.45 + Math.random() * 0.5,
      maxLife: 0.95,
      size: 1.5 + Math.random() * 3,
      color,
    });
  }
}

function ring(p, x, y, color, maxR) {
  p.rings.push({ x, y, color, r: 6, maxR: maxR || 90, life: 0.45, maxLife: 0.45 });
}

function floatText(p, x, y, str, color, size) {
  p.texts.push({ x, y, str, color, size: size || 18, life: 1.0, maxLife: 1.0 });
}

function updateParticles(p, dt) {
  for (const s of p.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.96;
    s.vy *= 0.96;
    s.life -= dt;
  }
  for (const r of p.rings) {
    r.r += (r.maxR / r.maxLife) * dt * 2.4;
    r.life -= dt;
  }
  for (const t of p.texts) {
    t.y -= 46 * dt;
    t.life -= dt;
  }
  p.sparks = p.sparks.filter((s) => s.life > 0);
  p.rings = p.rings.filter((r) => r.life > 0);
  p.texts = p.texts.filter((t) => t.life > 0);
}

function drawParticles(ctx, p) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of p.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of p.rings) {
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.9;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  for (const t of p.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.font = `bold ${t.size}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = t.color;
    ctx.shadowColor = t.color;
    ctx.shadowBlur = 8;
    ctx.fillText(t.str, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}
