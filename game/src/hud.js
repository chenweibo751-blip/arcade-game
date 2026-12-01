// NOVA RUSH — everything drawn on top of the game: the HUD bar (lives in
// the left corner, score at the top centre, wave at the right), the combo
// meter, and the start / pause / game-over screens.
'use strict';

function NovaHud(settings) {
  const S = settings;
  const C = S.COLORS;

  function drawTopBar(ctx, state) {
    // Translucent bar so the HUD reads over any background.
    ctx.save();
    ctx.fillStyle = 'rgba(6, 4, 20, 0.72)';
    ctx.fillRect(0, 0, S.WIDTH, 56);
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.30)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 56.5);
    ctx.lineTo(S.WIDTH, 56.5);
    ctx.stroke();

    // Lives, left corner: hearts, lost ones dimmed.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.fillStyle = C.hudText;
    ctx.fillText('LIVES', 20, 29);
    for (let i = 0; i < S.PLAYER_MAX_LIVES; i++) {
      const x = 96 + i * 30;
      const alive = i < state.lives;
      ctx.fillStyle = alive ? '#ff5d73' : 'rgba(255, 93, 115, 0.22)';
      drawHeart(ctx, x, 28, alive ? 10 : 9);
    }
    if (state.shield) {
      ctx.fillStyle = '#7df9ff';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.fillText('SHIELD', 196, 29);
    }

    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = C.hudDim;
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText('S C O R E', S.WIDTH / 2, 16);
    ctx.fillStyle = C.score;
    ctx.font = 'bold 30px "Segoe UI", monospace';
    ctx.fillText(String(state.score).padStart(6, '0'), S.WIDTH / 2, 40);

    // Wave, right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = C.hudDim;
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText('W A V E', S.WIDTH - 20, 16);
    ctx.fillStyle = C.wave;
    ctx.font = 'bold 30px "Segoe UI", monospace';
    ctx.fillText(String(state.wave).padStart(2, '0'), S.WIDTH - 20, 40);

    // Wave progress: enemies left, under the wave number.
    if (state.waveTotal > 0) {
      const left = state.waveRemaining;
      ctx.textAlign = 'right';
      ctx.fillStyle = C.hudDim;
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(left + ' HOSTILES LEFT', S.WIDTH - 20, 66);
    }
    ctx.restore();
  }

  function drawHeart(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.9);
    ctx.bezierCurveTo(-s * 1.4, 0, -s * 0.7, -s, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.7, -s, s * 1.4, 0, 0, s * 0.9);
    ctx.fill();
    ctx.restore();
  }

  function drawCombo(ctx, state, t) {
    if (state.chain < 2) return;
    const mult = Math.min(state.chain, S.COMBO_MAX);
    const frac = Math.max(0, state.comboTimer / S.COMBO_WINDOW);
    const cx = S.WIDTH / 2;
    const cy = 78;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = C.combo;
    ctx.shadowBlur = 16;
    ctx.fillStyle = C.combo;
    ctx.font = 'bold 24px "Segoe UI", sans-serif';
    ctx.fillText('COMBO x' + mult, cx, cy);
    ctx.shadowBlur = 0;
    // Timer bar under the combo label.
    ctx.fillStyle = 'rgba(255, 157, 46, 0.25)';
    ctx.fillRect(cx - 60, cy + 8, 120, 5);
    ctx.fillStyle = C.combo;
    ctx.fillRect(cx - 60, cy + 8, 120 * frac, 5);
    ctx.restore();
  }

  function drawBanner(ctx, text, sub, t) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 54px "Segoe UI", sans-serif';
    ctx.fillText(text, S.WIDTH / 2, S.HEIGHT / 2 - 30);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.fillStyle = C.hudDim;
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText(sub, S.WIDTH / 2, S.HEIGHT / 2 + 8);
    }
    ctx.restore();
  }

  function drawStart(ctx, best) {
    ctx.save();
    // Dim the arena so the title pops.
    ctx.fillStyle = 'rgba(6, 4, 20, 0.62)';
    ctx.fillRect(0, 0, S.WIDTH, S.HEIGHT);

    ctx.textAlign = 'center';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 96px "Segoe UI", sans-serif';
    ctx.fillText('NOVA RUSH', S.WIDTH / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff9d2e';
    ctx.font = 'bold 26px "Segoe UI", sans-serif';
    ctx.fillText('— A NEON ARCADE SHOOTER —', S.WIDTH / 2, 296);

    ctx.fillStyle = C.hudText;
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — fire', S.WIDTH / 2, 380);
    ctx.fillText('Chain kills to raise your combo. Grab S / R / W power-ups. Survive the waves.', S.WIDTH / 2, 414);
    ctx.fillStyle = C.hudDim;
    ctx.font = '17px "Segoe UI", sans-serif';
    ctx.fillText('P — pause      M — mute', S.WIDTH / 2, 452);

    ctx.fillStyle = '#ffe45e';
    ctx.font = 'bold 30px "Segoe UI", sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', S.WIDTH / 2, 540);

    if (best > 0) {
      ctx.fillStyle = C.hudDim;
      ctx.font = '18px "Segoe UI", sans-serif';
      ctx.fillText('BEST SCORE  ' + String(best).padStart(6, '0'), S.WIDTH / 2, 592);
    }
    ctx.restore();
  }

  function drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 4, 20, 0.66)';
    ctx.fillRect(0, 0, S.WIDTH, S.HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 64px "Segoe UI", sans-serif';
    ctx.fillText('PAUSED', S.WIDTH / 2, S.HEIGHT / 2 - 10);
    ctx.fillStyle = C.hudDim;
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText('Press P to resume', S.WIDTH / 2, S.HEIGHT / 2 + 34);
    ctx.restore();
  }

  function drawGameOver(ctx, results, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 3, 18, 0.78)';
    ctx.fillRect(0, 0, S.WIDTH, S.HEIGHT);

    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff5d73';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#ff8fa3';
    ctx.font = 'bold 72px "Segoe UI", sans-serif';
    ctx.fillText('GAME OVER', S.WIDTH / 2, 210);
    ctx.shadowBlur = 0;

    ctx.fillStyle = C.hudDim;
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText('F I N A L   S C O R E', S.WIDTH / 2, 292);
    ctx.fillStyle = C.score;
    ctx.font = 'bold 84px "Segoe UI", monospace';
    ctx.fillText(String(results.score).padStart(6, '0'), S.WIDTH / 2, 380);

    ctx.fillStyle = C.hudText;
    ctx.font = '22px "Segoe UI", sans-serif';
    ctx.fillText(
      'WAVE ' + results.wave + '      KILLS ' + results.kills + '      BEST COMBO x' + results.bestCombo,
      S.WIDTH / 2, 448,
    );
    ctx.fillStyle = C.hudDim;
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText('BEST SCORE  ' + String(best).padStart(6, '0'), S.WIDTH / 2, 492);

    ctx.fillStyle = '#ffe45e';
    ctx.font = 'bold 26px "Segoe UI", sans-serif';
    ctx.fillText('PRESS R TO FLY AGAIN', S.WIDTH / 2, 580);
    ctx.restore();
  }

  return {
    drawTopBar,
    drawCombo,
    drawBanner,
    drawStart,
    drawPaused,
    drawGameOver,
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaHud };
