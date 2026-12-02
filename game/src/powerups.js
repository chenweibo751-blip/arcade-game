// NOVA RUSH — power-up drops. A kill may drop a chip that drifts down
// and spins; flying through it applies the effect at once. The bomb
// detonates on pickup: it clears every enemy bullet and wounds all enemies.
function createPowerups() {
  return { list: [] };
}

function dropPowerup(list, x, y, kind) {
  list.push({ x, y, kind, vy: 42, rot: 0, life: 12 });
}

function updatePowerups(list, dt) {
  for (const p of list) {
    p.y += p.vy * dt;
    p.rot += dt * 2;
    p.life -= dt;
  }
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].life <= 0 || list[i].y > CFG.H + 30) list.splice(i, 1);
  }
}

function drawPowerups(ctx, list, t) {
  for (const p of list) {
    const def = CFG.POWERUPS[p.kind];
    const blink = p.life < 3 ? (Math.floor(t * 8) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = blink;
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 16;
    ctx.rotate(Math.sin(p.rot) * 0.25);
    ctx.fillStyle = '#0a0a1e';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(-14, -14, 28, 28);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = def.color;
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.label, 0, 1);
    ctx.restore();
  }
}

// Apply a pickup to the player. Returns 'bomb' when the pickup was a bomb
// (the caller detonates it); otherwise null.
function applyPowerup(player, kind, game) {
  if (kind === 'shield') {
    player.shield = 1;
  } else if (kind === 'rapid') {
    player.rapid = CFG.POWERUPS.rapid.secs;
  } else if (kind === 'spread') {
    player.spread = CFG.POWERUPS.spread.secs;
  } else if (kind === 'life') {
    game.lives = Math.min(CFG.MAX_LIVES, game.lives + 1);
  } else if (kind === 'bomb') {
    return 'bomb';
  }
  return null;
}
