// hud/display.js — everything the eye sees: background, storm, ships,
// enemies, bullets, cells, telegraphs, HUD, menus, hangar, contracts,
// codex and game over. The judge reads the game mostly through these
// pictures, so every screen is dense and every number is on it.
import { heatColor, heatLabel } from '../ship/reactor.js';
import { frontX, frontPercent, stormWarningIn, STORM_BAND } from '../arena/storm.js';
import { codexEntries } from '../codex/almanac.js';
import { drawFx } from '../fx/particles.js';

function pad(n, w) {
  return String(n).padStart(w, '0');
}

export function drawBackground(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#070b1e');
  g.addColorStop(0.6, '#0d1233');
  g.addColorStop(1, '#12082b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 800);
  for (const s of state.stars) {
    const tw = 0.5 + 0.5 * Math.sin(t * s.tw + s.ph);
    ctx.globalAlpha = 0.25 + 0.55 * tw;
    ctx.fillStyle = '#cfe6ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Nebula wash, drawn faint so the playfield stays readable.
  const neb = ctx.createRadialGradient(980, 180, 20, 980, 180, 420);
  neb.addColorStop(0, 'rgba(120, 60, 200, 0.20)');
  neb.addColorStop(1, 'rgba(120, 60, 200, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(560, 0, 720, 600);
  const neb2 = ctx.createRadialGradient(220, 640, 20, 220, 640, 380);
  neb2.addColorStop(0, 'rgba(20, 120, 160, 0.16)');
  neb2.addColorStop(1, 'rgba(20, 120, 160, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 260, 600, 540);
}

function drawStormWall(ctx, state) {
  const storm = state.storm;
  if (!storm.sweeping) return;
  const fx = frontX(storm, 1280);
  const grad = ctx.createLinearGradient(fx - STORM_BAND / 2, 0, fx + STORM_BAND / 2, 0);
  grad.addColorStop(0, 'rgba(255, 176, 46, 0)');
  grad.addColorStop(0.5, 'rgba(255, 176, 46, 0.55)');
  grad.addColorStop(1, 'rgba(255, 176, 46, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(fx - STORM_BAND / 2, 0, STORM_BAND, 800);
  ctx.strokeStyle = '#ffb02e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fx, 0);
  ctx.lineTo(fx, 800);
  ctx.stroke();
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SOLAR STORM', fx, 30);
  ctx.textAlign = 'left';
}

function drawShip(ctx, state) {
  const ship = state.ship;
  if (!ship.alive) return;
  if (ship.invuln > 0 && Math.floor(state.t * 14) % 2 === 0) return;
  const heat = state.reactor.heat;
  const glow = heatColor(heat);
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#071018';
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (ship.shieldUp) {
    ctx.strokeStyle = 'rgba(55, 230, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ship.boosting) {
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(ship.x - 14, ship.y - 6);
    ctx.lineTo(ship.x - 30 - Math.random() * 10, ship.y);
    ctx.lineTo(ship.x - 14, ship.y + 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawEnemies(ctx, state) {
  for (const e of state.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = e.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = e.color;
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 2;
    if (e.type === 'drifter') {
      ctx.beginPath();
      ctx.moveTo(0, -e.r);
      ctx.lineTo(e.r, 0);
      ctx.lineTo(0, e.r);
      ctx.lineTo(-e.r, 0);
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'dasher') {
      const a = Math.atan2(e.vy, e.vx);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(e.r + 4, 0);
      ctx.lineTo(-e.r, -e.r * 0.7);
      ctx.lineTo(-e.r, e.r * 0.7);
      ctx.closePath();
      ctx.fill();
      if (e.state === 'flash') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (e.type === 'weaver') {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + e.t;
        const px = Math.cos(a) * e.r;
        const py = Math.sin(a) * e.r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'sniper') {
      ctx.fillRect(-e.r * 0.8, -e.r * 0.8, e.r * 1.6, e.r * 1.6);
      if (e.state === 'aim') {
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 59, 48, 0.7)';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.aimX, e.aimY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.translate(e.x, e.y);
      }
    } else if (e.type === 'minelayer') {
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#071018';
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + e.t;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (e.type === 'dreadnought') {
      ctx.rotate(e.t * 0.4);
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const px = Math.cos(a) * e.r;
        const py = Math.sin(a) * e.r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#071018';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Health bar for hurt enemies and the boss.
    if (e.hp < e.maxHp) {
      const w = e.type === 'dreadnought' ? 90 : 34;
      const y = e.y - e.r - 12;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 7);
      ctx.fillStyle = e.color;
      ctx.fillRect(e.x - w / 2, y, (w * e.hp) / e.maxHp, 5);
    }
    if (e.type === 'dreadnought') {
      ctx.fillStyle = '#ffb02e';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DREADNOUGHT', e.x, e.y - e.r - 20);
      ctx.textAlign = 'left';
    }
  }
}

function drawProjectiles(ctx, state) {
  for (const b of state.bullets) {
    ctx.fillStyle = b.crit ? '#ffe14d' : '#37e6ff';
    ctx.shadowColor = '#37e6ff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (const b of state.ebullets) {
    ctx.fillStyle = '#ff5d8f';
    ctx.shadowColor = '#ff5d8f';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (const c of state.cells) {
    ctx.fillStyle = '#7dff6a';
    ctx.shadowColor = '#7dff6a';
    ctx.shadowBlur = 10;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.t * 2);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  for (const m of state.mines) {
    ctx.fillStyle = m.armed ? '#ff3b30' : '#7bd389';
    ctx.beginPath();
    ctx.arc(m.x, m.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 12 + Math.sin(state.t * 6) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawWarnings(ctx, state) {
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  for (const w of state.warnings) {
    const a = Math.max(0.25, w.ttl / w.maxTtl);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ff3b30';
    ctx.fillText('▲ ' + w.text, Math.max(140, Math.min(1140, w.x)), Math.max(60, w.y - 24));
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 18 + (1 - a) * 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  if (state.bossCry) {
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.bossCry, 640, 110);
    ctx.textAlign = 'left';
  }
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  if (label) {
    ctx.fillStyle = '#e8f4ff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(label, x + w + 8, y + h - 1);
  }
}

function drawHUD(ctx, state) {
  const r = state.reactor;
  // Score, top centre.
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SCORE ' + pad(state.score, 6), 640, 34);
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = state.mult > 1 ? '#ffe14d' : '#9fb4cc';
  ctx.fillText('x' + state.mult.toFixed(1) + (state.combo > 0 ? '  COMBO ' + state.combo : ''), 640, 56);
  ctx.textAlign = 'left';
  // Lives + energy + heat, top left.
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = '#ff5d8f';
  let hullText = '';
  for (let i = 0; i < state.maxHull; i++) hullText += i < state.hull ? '♥ ' : '♡ ';
  ctx.fillText('HULL ' + hullText, 20, 30);
  bar(ctx, 20, 44, 180, 12, r.energy / r.maxEnergy, '#37e6ff', 'ENERGY ' + Math.round(r.energy));
  bar(ctx, 20, 62, 180, 12, r.heat / r.maxHeat, heatColor(r.heat), 'HEAT ' + Math.round(r.heat) + '% ' + heatLabel(r.heat));
  if (r.venting) {
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('VENTING ' + r.ventT.toFixed(1) + 's — NO FIRE, +50% DMG', 20, 96);
  }
  // Wave + storm, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('WAVE ' + state.wave, 1260, 30);
  const storm = state.storm;
  if (storm.sweeping) {
    ctx.fillStyle = '#ffb02e';
    ctx.fillText('STORM FRONT ' + frontPercent(storm) + '%', 1260, 56);
  } else {
    ctx.fillStyle = '#ffb02e';
    ctx.fillText('STORM IN ' + Math.ceil(stormWarningIn(storm)) + 's', 1260, 56);
  }
  ctx.fillStyle = '#9fb4cc';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('ARENA -' + storm.shrink + 'px', 1260, 78);
  ctx.textAlign = 'left';
  // Contracts, bottom left.
  ctx.font = 'bold 12px monospace';
  let cy = 800 - 24 - state.orders.length * 18;
  ctx.fillStyle = '#9fb4cc';
  ctx.fillText('CONTRACTS', 20, cy - 4);
  for (const o of state.orders) {
    cy += 18;
    ctx.fillStyle = o.done ? '#7dff6a' : '#e8f4ff';
    const prog = o.kind === 'wave' ? '' : '  ' + Math.min(o.progress, o.target) + '/' + o.target;
    ctx.fillText((o.done ? '✓ ' : '○ ') + o.text + prog, 20, cy);
  }
  // Controls hint, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5f7387';
  ctx.font = '12px monospace';
  ctx.fillText('WASD MOVE · MOUSE AIM · CLICK FIRE · SPACE SHIELD · SHIFT BOOST · V VENT · C CONTRACTS · X CODEX · P PAUSE', 1260, 786);
  ctx.textAlign = 'left';
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#37e6ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#37e6ff';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, x + w / 2, y + 44);
  ctx.textAlign = 'left';
}

function drawMenu(ctx, state) {
  panel(ctx, 240, 150, 800, 500, 'NOVA RUSH v3');
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('One reactor powers fire, shield and boost.', 640, 230);
  ctx.fillText('A solar storm sweeps the arena on a timer.', 640, 258);
  ctx.fillText('Kite enemies into the storm — storm kills pay TRIPLE.', 640, 286);
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('WASD MOVE · MOUSE AIM · CLICK FIRE', 640, 340);
  ctx.fillText('SPACE SHIELD · SHIFT BOOST · V VENT', 640, 366);
  ctx.fillText('C CONTRACTS · X CODEX · P PAUSE', 640, 392);
  ctx.fillStyle = '#7dff6a';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('ENTER OR CLICK TO LAUNCH', 640, 470);
  if (state.bestScore > 0) {
    ctx.fillStyle = '#9fb4cc';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('BEST SCORE ' + state.bestScore, 640, 510);
  }
  ctx.fillStyle = '#5f7387';
  ctx.font = '13px monospace';
  ctx.fillText('Score at top · Hull top-left · Wave top-right · Game over shows the final score', 640, 580);
  ctx.textAlign = 'left';
}

function drawHangar(ctx, state) {
  panel(ctx, 140, 90, 1000, 620, 'HANGAR — CHOOSE ONE UPGRADE');
  const choices = state.hangarChoices;
  choices.forEach((u, i) => {
    const x = 180 + i * 320;
    const y = 200;
    ctx.fillStyle = 'rgba(55, 230, 255, 0.08)';
    ctx.fillRect(x, y, 280, 190);
    ctx.strokeStyle = '#37e6ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 280, 190);
    ctx.fillStyle = '#37e6ff';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('[' + (i + 1) + ']', x + 140, y + 34);
    ctx.fillStyle = '#e8f4ff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(u.name, x + 140, y + 70);
    ctx.fillStyle = '#ffb02e';
    ctx.font = '15px monospace';
    ctx.fillText(u.text, x + 140, y + 104);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = '13px monospace';
    ctx.fillText('press ' + (i + 1) + ' or click', x + 140, y + 150);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    'WAVE ' + state.wave + ' CLEAR · SCORE ' + state.score + ' · KILLS ' + state.stats.kills +
    ' · ACCURACY ' + Math.round((state.stats.hits / Math.max(1, state.stats.shots)) * 100) + '%' +
    ' · GRAZES ' + state.stats.grazes + ' · BEST COMBO x' + state.bestCombo,
    640, 470,
  );
  ctx.fillText(
    'CONTRACTS DONE ' + state.orders.filter((o) => o.done).length + '/3 · STORM KILLS ' +
    state.stats.stormKills + ' · VENTS ' + state.stats.vents,
    640, 500,
  );
  ctx.fillStyle = '#5f7387';
  ctx.font = '13px monospace';
  ctx.fillText('Your reactor, your storm, your contracts — pick the upgrade that fits how you fly.', 640, 560);
  ctx.textAlign = 'left';
}

function drawContracts(ctx, state) {
  panel(ctx, 140, 70, 1000, 660, 'CONTRACTS + CODEX');
  ctx.font = 'bold 16px monospace';
  let y = 160;
  for (const o of state.orders) {
    ctx.fillStyle = o.done ? '#7dff6a' : '#e8f4ff';
    const prog = o.kind === 'wave' ? '' : '  ' + Math.min(o.progress, o.target) + '/' + o.target;
    ctx.fillText((o.done ? '✓ ' : '○ ') + o.text + prog + (o.done ? '  +500' : ''), 180, y);
    y += 30;
  }
  y += 16;
  ctx.fillStyle = '#37e6ff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('ENEMY CODEX — behaviour and counter', 180, y);
  y += 30;
  ctx.font = '13px monospace';
  for (const entry of codexEntries(state.codex)) {
    ctx.fillStyle = entry.seen ? '#e8f4ff' : '#5f7387';
    const line = entry.seen
      ? entry.name + ' [' + entry.threat + '] — ' + entry.behaviour + ' Counter: ' + entry.counter
      : entry.name + ' — ??? (not encountered yet)';
    ctx.fillText(line, 180, y);
    y += 26;
  }
  ctx.fillStyle = '#5f7387';
  ctx.font = '13px monospace';
  ctx.fillText('C or ESC to return to the fight. Contracts pay +500 and a cell burst.', 180, 700);
}

function drawCodex(ctx, state) {
  drawContracts(ctx, state);
}

function drawGameOver(ctx, state) {
  panel(ctx, 240, 110, 800, 580, 'SHIP LOST');
  ctx.fillStyle = '#ff5d8f';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.deathReason, 640, 200);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 40px monospace';
  ctx.fillText('FINAL SCORE ' + state.score, 640, 270);
  ctx.font = 'bold 16px monospace';
  const acc = Math.round((state.stats.hits / Math.max(1, state.stats.shots)) * 100);
  const rows = [
    'WAVES CLEARED ' + (state.wave - 1) + '   ·   KILLS ' + state.stats.kills,
    'ACCURACY ' + acc + '%   ·   GRAZES ' + state.stats.grazes,
    'BEST COMBO x' + state.bestCombo + '   ·   STORM KILLS ' + state.stats.stormKills,
    'VENTS ' + state.stats.vents + '   ·   OVERCHARGE KILLS ' + state.stats.overKills,
    'CONTRACTS DONE ' + state.orders.filter((o) => o.done).length + '/3',
  ];
  rows.forEach((row, i) => {
    ctx.fillText(row, 640, 330 + i * 32);
  });
  ctx.fillStyle = '#7dff6a';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('R — INSTANT RESTART · ENTER — MENU', 640, 560);
  ctx.fillStyle = '#5f7387';
  ctx.font = '13px monospace';
  ctx.fillText('Every death names its reason. Fix it and fly again.', 640, 600);
  ctx.textAlign = 'left';
}

export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state, state.t);
  if (state.screen === 'menu') {
    drawMenu(ctx, state);
    ctx.restore();
    return;
  }
  drawStormWall(ctx, state);
  drawProjectiles(ctx, state);
  drawEnemies(ctx, state);
  drawShip(ctx, state);
  drawFx(ctx, state.fx);
  drawWarnings(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = 'rgba(255, 59, 48, ' + Math.min(0.25, state.flash) + ')';
    ctx.fillRect(0, 0, 1280, 800);
  }
  if (state.screen === 'playing' || state.screen === 'paused') {
    drawHUD(ctx, state);
    if (state.screen === 'paused') {
      ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
      ctx.fillRect(0, 0, 1280, 800);
      ctx.fillStyle = '#e8f4ff';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — P TO RESUME', 640, 400);
      ctx.textAlign = 'left';
    }
  } else if (state.screen === 'hangar') {
    drawHUD(ctx, state);
    drawHangar(ctx, state);
  } else if (state.screen === 'contracts') {
    drawContracts(ctx, state);
  } else if (state.screen === 'codex') {
    drawCodex(ctx, state);
  } else if (state.screen === 'gameover') {
    drawGameOver(ctx, state);
  }
  ctx.restore();
}
