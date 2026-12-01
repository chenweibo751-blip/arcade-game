// NOVA RUSH — the arena backdrop: a deep-space gradient, three soft
// nebula blobs, a faint grid, and two layers of parallax stars that drift
// slowly. Drawn first every frame; nothing here ever changes gameplay.
'use strict';

function NovaWorld(width, height, rng) {
  // Two star layers: far stars drift slowly, near stars faster.
  function makeStars(count, sizeMin, sizeMax, drift) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * width,
        y: rng() * height,
        r: sizeMin + rng() * (sizeMax - sizeMin),
        tw: rng() * Math.PI * 2,
        drift,
      });
    }
    return stars;
  }

  const far = makeStars(130, 0.6, 1.4, 6);
  const near = makeStars(70, 1.2, 2.4, 16);
  const nebulas = [
    { x: width * 0.18, y: height * 0.22, r: 320, c: '90, 60, 220' },
    { x: width * 0.82, y: height * 0.30, r: 280, c: '20, 120, 190' },
    { x: width * 0.60, y: height * 0.85, r: 340, c: '190, 40, 110' },
  ];

  function draw(ctx, t, shakeX, shakeY) {
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Vertical gradient.
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#0a0620');
    g.addColorStop(0.55, '#120a33');
    g.addColorStop(1, '#1c0b2e');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, width + 40, height + 40);

    // Nebula blobs.
    for (const n of nebulas) {
      const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      rg.addColorStop(0, `rgba(${n.c}, 0.20)`);
      rg.addColorStop(1, `rgba(${n.c}, 0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }

    // Faint grid.
    ctx.strokeStyle = 'rgba(120, 90, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 80) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += 80) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Stars, twinkling and drifting.
    drawStars(ctx, far, t, 0.35);
    drawStars(ctx, near, t, 0.7);

    // Arena border glow.
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, width - 12, height - 12);

    ctx.restore();
  }

  function drawStars(ctx, stars, t, alpha) {
    for (const s of stars) {
      const x = (((s.x - t * s.drift) % width) + width) % width;
      const a = alpha * (0.55 + 0.45 * Math.sin(t * 2 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dff2ff';
      ctx.beginPath();
      ctx.arc(x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return { draw };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaWorld };
