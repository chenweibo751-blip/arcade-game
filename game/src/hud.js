// NOVA RUSH — all HUD and screens, drawn on the canvas: the top bar
// (score center, lives left, wave right), the combo meter, power-up timers,
// the boss health bar, and the menu / pause / game-over screens.
function drawTopBar(ctx, g) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Score, top center.
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = CFG.COLORS.gold;
  ctx.shadowColor = CFG.COLORS.gold;
  ctx.shadowBlur = 12;
  ctx.fillText(String(g.score).padStart(6, '0'), CFG.W / 2, 44);
  ctx.shadowBlur = 0;
  // Lives, top left: little ships.
  ctx.textAlign = 'left';
  for (let i = 0; i < g.lives; i++) {
    const x = 30 + i * 30;
    const y = 30;
    ctx.fillStyle = CFG.COLORS.cyan;
    ctx.beginPath();
    ctx.moveTo(x + 10, y - 8);
    ctx.lineTo(x - 7, y + 7);
    ctx.lineTo(x + 10, y + 2);
    ctx.closePath();
    ctx.fill();
  }
  // Wave, top right.
  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.fillText('WAVE ' + Math.max(1, g.wave), CFG.W - 28, 42);
  // Combo meter under the score.
  if (g.combo >= 2) {
    const mult = comboMult(g.combo);
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = mult >= 6 ? '#ff7a1a' : CFG.COLORS.magenta;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.fillText('COMBO x' + mult + '  (' + g.combo + ')', CFG.W / 2, 74);
    ctx.shadowBlur = 0;
    const w = 150 * (g.comboTimer / CFG.COMBO_WINDOW);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(CFG.W / 2 - 75, 82, 150, 5);
    ctx.fillStyle = mult >= 6 ? '#ff7a1a' : CFG.COLORS.magenta;
    ctx.fillRect(CFG.W / 2 - 75, 82, Math.max(0, w), 5);
  }
  // Boss health bar.
  if (g.boss) {
    const bw = 420;
    const bx = CFG.W / 2 - bw / 2;
    const by = 96;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(bx, by, bw, 10);
    ctx.fillStyle = CFG.COLORS.red;
    ctx.fillRect(bx, by, bw * Math.max(0, g.boss.hp / g.boss.maxHp), 10);
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb3c2';
    ctx.fillText('DREADNOUGHT', CFG.W / 2, by + 28);
  }
  // Power-up timers, bottom left.
  let py = CFG.H - 24;
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.textAlign = 'left';
  if (g.player.spread > 0) {
    ctx.fillStyle = CFG.COLORS.violet;
    ctx.fillText('SPREAD ' + Math.ceil(g.player.spread) + 's', 24, py);
    py -= 22;
  }
  if (g.player.rapid > 0) {
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.fillText('RAPID ' + Math.ceil(g.player.rapid) + 's', 24, py);
    py -= 22;
  }
  if (g.player.shield > 0) {
    ctx.fillStyle = CFG.COLORS.green;
    ctx.fillText('SHIELD', 24, py);
  }
  ctx.restore();
}

function drawBanner(ctx, banner) {
  if (!banner) return;
  const a = banner.t < 0.4 ? banner.t / 0.4 : banner.t > 1.8 ? Math.max(0, (2.4 - banner.t) / 0.6) : 1;
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.shadowColor = CFG.COLORS.cyan;
  ctx.shadowBlur = 24;
  ctx.fillText(banner.text, CFG.W / 2, CFG.H / 2 - 20);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.dim;
  ctx.fillText(banner.sub, CFG.W / 2, CFG.H / 2 + 22);
  ctx.restore();
}

function drawMenu(ctx, g, t) {
  ctx.save();
  ctx.textAlign = 'center';
  const bob = Math.sin(t * 1.4) * 8;
  ctx.font = 'bold 92px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.cyan;
  ctx.shadowColor = CFG.COLORS.cyan;
  ctx.shadowBlur = 34;
  ctx.fillText('NOVA RUSH', CFG.W / 2, 250 + bob);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.magenta;
  ctx.shadowColor = CFG.COLORS.magenta;
  ctx.shadowBlur = 14;
  ctx.fillText('— NEON ARCADE SHOOTER —', CFG.W / 2, 296 + bob);
  ctx.shadowBlur = 0;
  ctx.font = '20px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — fire', CFG.W / 2, 420);
  ctx.fillText('P — pause      M — mute      Chain kills for combos up to x8', CFG.W / 2, 452);
  ctx.fillText('Grab S / R / W / B drops. A dreadnought hunts you every 5th wave.', CFG.W / 2, 484);
  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.fillText('CLICK OR PRESS ENTER TO START', CFG.W / 2, 560);
  }
  if (g.best > 0) {
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillStyle = CFG.COLORS.dim;
    ctx.fillText('BEST  ' + g.best, CFG.W / 2, 620);
  }
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 2, 12, 0.72)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.fillText('PAUSED', CFG.W / 2, CFG.H / 2);
  ctx.font = '22px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.dim;
  ctx.fillText('Press P or Esc to resume', CFG.W / 2, CFG.H / 2 + 44);
  ctx.restore();
}

function drawGameOver(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 2, 8, 0.6)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.red;
  ctx.shadowColor = CFG.COLORS.red;
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', CFG.W / 2, 260);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 30px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.dim;
  ctx.fillText('FINAL SCORE', CFG.W / 2, 330);
  ctx.font = 'bold 84px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.gold;
  ctx.shadowColor = CFG.COLORS.gold;
  ctx.shadowBlur = 20;
  ctx.fillText(String(g.score), CFG.W / 2, 420);
  ctx.shadowBlur = 0;
  ctx.font = '22px "Courier New", monospace';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.fillText(
    'WAVE ' + g.wave + '    KILLS ' + g.kills + '    MAX COMBO x' + comboMult(g.maxCombo) + '    BEST ' + g.best,
    CFG.W / 2,
    480
  );
  if (Math.floor(g.time * 1.6) % 2 === 0) {
    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', CFG.W / 2, 560);
  }
  ctx.restore();
}
