// NOVA RUSH — power-up drops: shield, rapid fire, spread shot, and the
// rare extra life. They drift down the arena, pulse, and wait to be picked up.
'use strict';

function NovaPowerups(settings) {
  const S = settings;
  const list = [];
  const KINDS = [
    { key: 'shield', label: 'S', color: '#7df9ff', name: 'SHIELD' },
    { key: 'rapid', label: 'R', color: '#ffe45e', name: 'RAPID FIRE' },
    { key: 'spread', label: 'W', color: '#ff9d2e', name: 'SPREAD SHOT' },
    { key: 'life', label: '+', color: '#ff5d73', name: '+1 LIFE' },
  ];

  function roll(rng) {
    if (rng() < S.POWERUP_EXTRA_LIFE_CHANCE) return 'life';
    const keys = ['shield', 'rapid', 'spread'];
    return keys[Math.floor(rng() * keys.length)];
  }

  function drop(x, y, rng) {
    const key = roll(rng);
    const def = KINDS.find((k) => k.key === key);
    list.push({
      key,
      label: def.label,
      color: def.color,
      name: def.name,
      x, y,
      vy: S.POWERUP_FALL_SPEED,
      bob: rng() * Math.PI * 2,
      life: 9,
    });
  }

  function update(dt) {
    for (const p of list) {
      p.y += p.vy * dt;
      p.bob += dt * 3;
      p.life -= dt;
      if (p.y > S.HEIGHT - 30) p.y = S.HEIGHT - 30;
    }
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].life <= 0) list.splice(i, 1);
    }
  }

  function clear() {
    list.length = 0;
  }

  function draw(ctx, t) {
    for (const p of list) {
      const bobY = Math.sin(p.bob) * 4;
      const blink = p.life < 3 ? (Math.floor(t * 6) % 2 === 0 ? 0.35 : 1) : 1;
      ctx.save();
      ctx.globalAlpha = blink;
      ctx.translate(p.x, p.y + bobY);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(10, 10, 30, 0.9)';
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = p.color;
      ctx.font = 'bold 18px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label, 0, 1);
      ctx.restore();
    }
  }

  return { list, KINDS, drop, update, clear, draw };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaPowerups };
