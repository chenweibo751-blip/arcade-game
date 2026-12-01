// NOVA RUSH — particles and floating score text: the juice that makes a
// kill feel like one. Short-lived, capped, and drawn additively.
'use strict';

function NovaParticles() {
  const sparks = [];
  const popups = [];

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.7) * (speed || 260);
      sparks.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.45 + Math.random() * 0.35,
        max: 0.8,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
    if (sparks.length > 400) sparks.splice(0, sparks.length - 400);
  }

  function popup(x, y, text, color, big) {
    popups.push({ x, y, text, color, life: 0.9, big: !!big });
    if (popups.length > 40) popups.shift();
  }

  function update(dt) {
    for (const p of sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.1, dt);
      p.vy *= Math.pow(0.1, dt);
      p.life -= dt;
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      if (sparks[i].life <= 0) sparks.splice(i, 1);
    }
    for (const p of popups) {
      p.y -= 46 * dt;
      p.life -= dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      if (popups[i].life <= 0) popups.splice(i, 1);
    }
  }

  function clear() {
    sparks.length = 0;
    popups.length = 0;
  }

  function draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sparks) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    for (const p of popups) {
      ctx.globalAlpha = Math.min(1, p.life / 0.5);
      ctx.font = p.big ? 'bold 26px "Segoe UI", sans-serif' : 'bold 17px "Segoe UI", sans-serif';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }

  return { burst, popup, update, clear, draw, sparks, popups };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaParticles };
