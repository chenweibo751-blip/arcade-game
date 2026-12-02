// fx/particles.js — particles, shockwave rings and floating damage numbers.
// Every hit shows its number at once; every kill stops the frame for a beat.
// State plus update plus draw (draw takes a canvas context).
export function createFx() {
  return { particles: [], rings: [], floats: [] };
}

export function burst(fx, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    fx.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

export function ring(fx, x, y, color, maxR) {
  fx.rings.push({ x, y, r: 8, maxR, life: 0.45, maxLife: 0.45, color });
}

export function floatText(fx, x, y, text, color, size) {
  fx.floats.push({ x, y, text, life: 0.9, maxLife: 0.9, color, size: size || 16 });
}

export function updateFx(fx, dt) {
  for (const p of fx.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const r of fx.rings) {
    r.r += (r.maxR / r.maxLife) * dt;
    r.life -= dt;
  }
  fx.rings = fx.rings.filter((r) => r.life > 0);
  for (const f of fx.floats) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  fx.floats = fx.floats.filter((f) => f.life > 0);
}

export function drawFx(ctx, fx) {
  for (const p of fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const r of fx.rings) {
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const f of fx.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = 'bold ' + f.size + 'px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
