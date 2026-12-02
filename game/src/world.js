// NOVA RUSH — the arena backdrop: a deep-space gradient, three parallax
// star layers that drift with the camera shake, and slow-breathing nebula
// clouds. Purely visual; it never affects gameplay.
function createWorld(rand) {
  const stars = [];
  const layers = [
    { z: 0.15, count: 70, size: 1 },
    { z: 0.4, count: 55, size: 1.6 },
    { z: 0.8, count: 34, size: 2.4 },
  ];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      stars.push({
        x: rand() * CFG.W,
        y: rand() * CFG.H,
        z: layer.z,
        size: layer.size,
        phase: rand() * Math.PI * 2,
        speed: 0.4 + rand() * 1.2,
      });
    }
  }
  const nebulae = [];
  const hues = [
    [139, 92, 255],
    [41, 246, 255],
    [255, 47, 214],
    [255, 176, 46],
  ];
  for (let i = 0; i < 5; i++) {
    const c = hues[i % hues.length];
    nebulae.push({
      x: rand() * CFG.W,
      y: rand() * CFG.H,
      r: 180 + rand() * 260,
      color: c,
      phase: rand() * Math.PI * 2,
    });
  }
  return { stars, nebulae, scroll: 0 };
}

function drawWorld(ctx, world, t, shakeX, shakeY) {
  const grad = ctx.createLinearGradient(0, 0, 0, CFG.H);
  grad.addColorStop(0, CFG.COLORS.bgTop);
  grad.addColorStop(1, CFG.COLORS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // Nebula clouds, breathing slowly.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const n of world.nebulae) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.25 + n.phase);
    const alpha = 0.05 + 0.045 * pulse;
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `rgba(${n.color[0]}, ${n.color[1]}, ${n.color[2]}, ${alpha})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  ctx.restore();

  // Parallax stars: they slide a little against the shake, far layers less.
  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
    const x = (((s.x - shakeX * s.z * 22) % CFG.W) + CFG.W) % CFG.W;
    const y = (((s.y - shakeY * s.z * 22) % CFG.H) + CFG.H) % CFG.H;
    ctx.globalAlpha = tw * (0.35 + s.z * 0.6);
    ctx.fillStyle = '#dfeaff';
    ctx.fillRect(x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}
