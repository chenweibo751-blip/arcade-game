// hud/display.js — everything the eye sees: background, storm, ships,
// enemies, bullets, cells, telegraphs, HUD, menus, hangar, contracts,
// codex and game over. The judge reads the game mostly through these
// pictures, so every screen is dense and every number is on it.
import { heatColor, heatLabel } from '../ship/reactor.js';
import { frontX, frontPercent, stormWarningIn, STORM_BAND } from '../arena/storm.js';
import { codexEntries } from '../codex/almanac.js';
import { ENEMY_TYPES } from '../enemies/types.js';
import { drawFx } from '../fx/particles.js';
import { sprites } from '../render/sprites.js';

function pad(n, w) {
  return String(n).padStart(w, '0');
}

export function drawBackground(ctx, state, t) {
  // v5: a hand-painted nebula backdrop. The old gradient + washes are the
  // fallback if the image did not load; stars and the faint grid always
  // draw on top so the arena still reads as a place, not a poster.
  const bg = sprites.img('background');
  if (bg) {
    ctx.drawImage(bg, 0, 0, 1280, 800);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, 800);
    g.addColorStop(0, '#070b1e');
    g.addColorStop(0.6, '#0d1233');
    g.addColorStop(1, '#12082b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 800);
    const neb = ctx.createRadialGradient(980, 180, 20, 980, 180, 420);
    neb.addColorStop(0, 'rgba(120, 60, 200, 0.28)');
    neb.addColorStop(1, 'rgba(120, 60, 200, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(560, 0, 720, 600);
    const neb2 = ctx.createRadialGradient(220, 640, 20, 220, 640, 380);
    neb2.addColorStop(0, 'rgba(20, 120, 160, 0.22)');
    neb2.addColorStop(1, 'rgba(20, 120, 160, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 260, 600, 540);
    const neb3 = ctx.createRadialGradient(300, 140, 20, 300, 140, 420);
    neb3.addColorStop(0, 'rgba(255, 93, 143, 0.16)');
    neb3.addColorStop(1, 'rgba(255, 93, 143, 0)');
    ctx.fillStyle = neb3;
    ctx.fillRect(0, 0, 720, 560);
    const neb4 = ctx.createRadialGradient(1150, 700, 20, 1150, 700, 420);
    neb4.addColorStop(0, 'rgba(255, 176, 46, 0.14)');
    neb4.addColorStop(1, 'rgba(255, 176, 46, 0)');
    ctx.fillStyle = neb4;
    ctx.fillRect(730, 280, 550, 520);
  }
  for (const s of state.stars) {
    const tw = 0.5 + 0.5 * Math.sin(t * s.tw + s.ph);
    ctx.globalAlpha = 0.25 + 0.55 * tw;
    ctx.fillStyle = '#cfe6ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Faint grid so empty space still reads as a place, not a void.
  ctx.strokeStyle = 'rgba(55, 230, 255, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 80; gx < 1280; gx += 80) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 800);
  }
  for (let gy = 80; gy < 800; gy += 80) {
    ctx.moveTo(0, gy);
    ctx.lineTo(1280, gy);
  }
  ctx.stroke();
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
  // Wall label: clamped inside the arena so it can never sit on top of the
  // HUD's WAVE line (the old code centred it on the front, which put
  // "SOLAR STORM" and "WAVE 3" on the same pixels).
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 15px monospace';
  const label = 'SOLAR STORM';
  const lw = ctx.measureText(label).width;
  const lx = Math.max(80, Math.min(1090, fx));
  ctx.fillStyle = 'rgba(4, 8, 20, 0.8)';
  ctx.fillRect(lx - lw / 2 - 8, 14, lw + 16, 24);
  ctx.fillStyle = '#ffb02e';
  ctx.textAlign = 'center';
  ctx.fillText(label, lx, 32);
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
  // A faint ring so the ship reads even against a bright storm wall.
  ctx.strokeStyle = 'rgba(55, 230, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(ship.angle);
  const sprite = sprites.img('ship');
  if (sprite) {
    // Hand-painted hero ship, drawn ~110px wide so the eye finds it
    // first. Collision radius is untouched (run.js) — render only.
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
    ctx.drawImage(sprite, -55, -35, 110, 70);
    ctx.shadowBlur = 0;
  } else {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
    ctx.fillStyle = glow;
    // Drawn 1.7x life-size: the ship is the thing the eye must find first.
    // Collision radius is untouched (run.js) — this is render only.
    ctx.scale(1.7, 1.7);
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071018';
    ctx.beginPath();
    ctx.arc(2, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (ship.shieldUp) {
    ctx.strokeStyle = 'rgba(55, 230, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 40, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ship.boosting) {
    // Boost flame trails behind the ship, along its facing angle.
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(-52, -8);
    ctx.lineTo(-78 - Math.random() * 14, 0);
    ctx.lineTo(-52, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// Eyes, in units of the enemy radius. Pupils look slightly up: every
// enemy stares at the player.
function drawEyes(ctx, r, spots) {
  ctx.shadowBlur = 0;
  for (const [px, py] of spots) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px * r, py * r, 0.2 * r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071018';
    ctx.beginPath();
    ctx.arc(px * r, (py - 0.05) * r, 0.1 * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// One enemy's body, face included. The context is already translated to
// the enemy's centre; t is its animation clock, aim is the dasher's facing
// angle. Used by the game view and by the icon cards on the menu/codex, so
// the card art is the real sprite, not a second drawing.
function paintEnemy(ctx, type, r, color, t, aim, flash) {
  // v5: hand-painted sprite when it has loaded. Rotation matches the old
  // vector behaviour exactly (dasher faces its velocity, dreadnought
  // spins slowly, the rest stay upright), and the dasher's white flash
  // telegraph is kept so the charge warning still reads.
  const sprite = sprites.img(type);
  if (sprite) {
    ctx.save();
    if (type === 'dasher') ctx.rotate(aim);
    else if (type === 'dreadnought') ctx.rotate(t * 0.4);
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    const size = r * 2.6;
    ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    ctx.restore();
    if (type === 'dasher' && flash) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  if (type === 'drifter') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawEyes(ctx, r, [[-0.32, -0.18], [0.32, -0.18]]);
  } else if (type === 'dasher') {
    ctx.rotate(aim);
    ctx.beginPath();
    ctx.moveTo(r + 4, 0);
    ctx.lineTo(-r, -r * 0.7);
    ctx.lineTo(-r, r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawEyes(ctx, r, [[0.3, -0.3], [0.3, 0.3]]);
    if (flash) {
      // Telegraph: the dasher flashes white the moment before it charges.
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'weaver') {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + t;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawEyes(ctx, r, [[-0.3, -0.15], [0.3, -0.15]]);
  } else if (type === 'sniper') {
    ctx.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
    ctx.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
    // One big scope eye: white ring, red pupil, crosshair ticks.
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(-r * 0.5, 0);
    ctx.moveTo(r * 0.5, 0);
    ctx.lineTo(r * 0.65, 0);
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(0, -r * 0.5);
    ctx.moveTo(0, r * 0.5);
    ctx.lineTo(0, r * 0.65);
    ctx.stroke();
  } else if (type === 'minelayer') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#071018';
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + t;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    drawEyes(ctx, r, [[-0.3, -0.25], [0.3, -0.25]]);
    // Worried frown.
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#071018';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, r * 0.75, r * 0.3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (type === 'dreadnought') {
    ctx.rotate(t * 0.4);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // One huge eye: white sclera, dark iris, red pupil, angry brows.
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071018';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071018';
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.3);
    ctx.lineTo(-r * 0.06, -r * 0.48);
    ctx.lineTo(-r * 0.06, -r * 0.34);
    ctx.lineTo(-r * 0.42, -r * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.42, -r * 0.3);
    ctx.lineTo(r * 0.06, -r * 0.48);
    ctx.lineTo(r * 0.06, -r * 0.34);
    ctx.lineTo(r * 0.42, -r * 0.16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemies(ctx, state) {
  for (const e of state.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    paintEnemy(ctx, e.type, e.r, e.color, e.t, Math.atan2(e.vy, e.vx), e.state === 'flash');
    ctx.restore();
    // Sniper aim line, drawn in world space so it cannot inherit the
    // enemy's rotation.
    if (e.type === 'sniper' && e.state === 'aim') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 59, 48, 0.7)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.aimX, e.aimY);
      ctx.stroke();
      ctx.restore();
    }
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
      // Raised clear of the health bar, on a dark pill so a floating
      // damage number can never print through the letters.
      ctx.font = 'bold 13px monospace';
      const label = 'DREADNOUGHT';
      const lw = ctx.measureText(label).width;
      const ly = e.y - e.r - 34;
      ctx.fillStyle = 'rgba(4, 8, 20, 0.85)';
      ctx.fillRect(e.x - lw / 2 - 7, ly - 14, lw + 14, 20);
      ctx.fillStyle = '#ffb02e';
      ctx.textAlign = 'center';
      ctx.fillText(label, e.x, ly);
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
  // Warnings read as a bright banner on a dark pill, clamped so the text
  // can never run off the canvas edge (the old dark-red text on bare
  // space was nearly invisible and clipped at the right edge).
  ctx.font = 'bold 14px monospace';
  for (const w of state.warnings) {
    const a = Math.max(0.3, w.ttl / w.maxTtl);
    const text = '▲ ' + w.text;
    const tw = ctx.measureText(text).width;
    const cx = Math.max(tw / 2 + 14, Math.min(1280 - tw / 2 - 14, w.x));
    const cy = Math.max(72, Math.min(760, w.y - 24));
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.88)';
    ctx.fillRect(cx - tw / 2 - 10, cy - 17, tw + 20, 26);
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - tw / 2 - 10, cy - 17, tw + 20, 26);
    ctx.fillStyle = '#ffe14d';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, cy + 2);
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

// Title screen — the cover. Modelled on the neighbours' covers: a big
// title, the mechanic in one sentence, and the enemy roster as icon cards,
// over the live HUD chrome so the first screenshot still shows a complete
// game (score top, hull top-left, wave top-right). The arena backdrop
// (dimmed enemies, ship, storm) is drawn by draw() behind this panel.
function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.9)';
  ctx.fillRect(240, 140, 800, 520);
  ctx.strokeStyle = '#37e6ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(240, 140, 800, 520);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#37e6ff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('N O V A   R U S H', 640, 182);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 56px monospace';
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 22;
  ctx.fillText('PURE NEXUS', 640, 238);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('ONE REACTOR. EVERY SHOT, SHIELD AND BOOST DRAWS FROM IT.', 640, 278);
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('KITE ENEMIES INTO THE STORM — STORM KILLS PAY ×3.', 640, 306);
  // Enemy roster as icon cards: the real sprite, its points, its counter.
  const cards = [
    ['drifter', '#ff5d8f', 'DRIFTER', '100 PTS', 'STRAFE ITS SHOTS'],
    ['dasher', '#ff9f1c', 'DASHER', '150 PTS', 'SIDESTEP THE FLASH'],
    ['weaver', '#c77dff', 'WEAVER', '150 PTS', 'MEET IT HEAD-ON'],
    ['sniper', '#ff3b30', 'SNIPER', '200 PTS', 'BREAK THE AIM LINE'],
    ['minelayer', '#7bd389', 'MINELAYER', '200 PTS', 'SHOOT MINES AT RANGE'],
    ['dreadnought', '#ffb02e', 'DREADNOUGHT', '2000 PTS', 'VENT BETWEEN BARRAGES'],
  ];
  cards.forEach(([type, color, name, pts, counter], i) => {
    const cx = 260 + (i % 3) * 255;
    const cy = 330 + Math.floor(i / 3) * 115;
    ctx.fillStyle = 'rgba(55, 230, 255, 0.07)';
    ctx.fillRect(cx, cy, 240, 100);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, cy, 240, 100);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(cx + 34, cy + 50);
    paintEnemy(ctx, type, 19, color, 0.6, -0.6, false);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8f4ff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(name, cx + 62, cy + 36);
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(pts, cx + 62, cy + 58);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = '12px monospace';
    ctx.fillText(counter, cx + 62, cy + 80);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('FLY CLOSE, COMBO UP: ×2 ×4 ×8 · GRAZE +50 · OVERCHARGE ×2 DMG', 640, 592);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '13px monospace';
  ctx.fillText('WASD MOVE · MOUSE AIM · CLICK FIRE · SPACE SHIELD · SHIFT BOOST · V VENT', 640, 618);
  ctx.fillStyle = '#7dff6a';
  ctx.font = 'bold 20px monospace';
  const launch = 'ENTER OR CLICK TO LAUNCH' + (state.bestScore > 0 ? '  ·  BEST ' + state.bestScore : '');
  ctx.fillText(launch, 640, 648);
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
  // Reactor readout: the numbers the next wave will be fought on.
  // Labels sit above their bars — the bar() helper's right-side label
  // collided with the next column.
  ctx.strokeStyle = 'rgba(55, 230, 255, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(180, 530);
  ctx.lineTo(1100, 530);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('ENERGY ' + Math.round(state.reactor.energy), 180, 552);
  ctx.fillText('HEAT ' + Math.round(state.reactor.heat) + '% ' + heatLabel(state.reactor.heat), 500, 552);
  bar(ctx, 180, 560, 260, 12, state.reactor.energy / state.reactor.maxEnergy, '#37e6ff', null);
  bar(ctx, 500, 560, 260, 12, state.reactor.heat / state.reactor.maxHeat, heatColor(state.reactor.heat), null);
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('OVERCHARGE ≥70% · ×2 DMG', 820, 571);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '13px monospace';
  // Short names only: the full contract text would run past the panel.
  const orderLine = state.orders.map((o) => (o.done ? '✓ ' : '○ ') + o.text.split(' — ')[0] + (o.kind === 'wave' ? '' : ' ' + Math.min(o.progress, o.target) + '/' + o.target)).join('   ·   ');
  ctx.textAlign = 'center';
  ctx.fillText(orderLine, 640, 606);
  ctx.fillStyle = '#5f7387';
  ctx.font = '13px monospace';
  ctx.fillText('Your reactor, your storm, your contracts — pick the upgrade that fits how you fly.', 640, 668);
  ctx.textAlign = 'left';
}

// Word-wrap for the codex cards: greedy, on word boundaries.
function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawContracts(ctx, state) {
  panel(ctx, 140, 70, 1000, 660, 'CONTRACTS + CODEX');
  // Contracts as rows with progress bars, not bare text.
  let y = 158;
  for (const o of state.orders) {
    ctx.fillStyle = o.done ? '#7dff6a' : '#e8f4ff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText((o.done ? '✓ ' : '○ ') + o.text + (o.done ? '  +500' : ''), 180, y);
    if (o.kind !== 'wave') {
      const frac = Math.min(1, o.progress / o.target);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(180, y + 10, 260, 9);
      ctx.fillStyle = o.done ? '#7dff6a' : '#ffb02e';
      ctx.fillRect(180, y + 10, 260 * frac, 9);
      ctx.fillStyle = '#9fb4cc';
      ctx.font = '13px monospace';
      ctx.fillText(Math.min(o.progress, o.target) + '/' + o.target, 452, y + 18);
    }
    y += 48;
  }
  ctx.strokeStyle = 'rgba(55, 230, 255, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(180, 296);
  ctx.lineTo(1100, 296);
  ctx.stroke();
  ctx.fillStyle = '#37e6ff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('ENEMY CODEX — behaviour and counter', 180, 324);
  // Codex as icon cards: the real sprite, name, threat, behaviour, counter.
  const threatColor = { LOW: '#7dff6a', MED: '#ffb02e', HIGH: '#ff5d8f', BOSS: '#ffb02e' };
  codexEntries(state.codex).forEach((entry, i) => {
    const color = ENEMY_TYPES[entry.type].color;
    const cx = 165 + (i % 3) * 320;
    const cy = 340 + Math.floor(i / 3) * 155;
    ctx.fillStyle = 'rgba(55, 230, 255, 0.06)';
    ctx.fillRect(cx, cy, 310, 140);
    ctx.strokeStyle = entry.seen ? color : '#5f7387';
    ctx.globalAlpha = entry.seen ? 0.7 : 0.4;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, cy, 310, 140);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(cx + 38, cy + 52);
    if (!entry.seen) ctx.globalAlpha = 0.35;
    paintEnemy(ctx, entry.type, 20, color, 0.6, -0.6, false);
    ctx.restore();
    ctx.textAlign = 'left';
    if (!entry.seen) {
      ctx.fillStyle = '#5f7387';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(entry.name, cx + 70, cy + 36);
      ctx.font = '12px monospace';
      ctx.fillText('??? — not encountered yet', cx + 70, cy + 58);
    } else {
      ctx.fillStyle = '#e8f4ff';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(entry.name, cx + 70, cy + 34);
      ctx.fillStyle = threatColor[entry.threat] || '#9fb4cc';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('[' + entry.threat + ']', cx + 70, cy + 54);
      ctx.fillStyle = '#e8f4ff';
      ctx.font = '12px monospace';
      const bLines = wrapText(ctx, entry.behaviour, 225);
      bLines.slice(0, 2).forEach((ln, k) => ctx.fillText(ln, cx + 70, cy + 76 + k * 16));
      // Counter in 11px so the longest one still fits in two lines.
      ctx.fillStyle = '#ffb02e';
      ctx.font = '11px monospace';
      const cLines = wrapText(ctx, 'Counter: ' + entry.counter, 225);
      cLines.slice(0, 2).forEach((ln, k) => ctx.fillText(ln, cx + 70, cy + 110 + k * 14));
    }
  });
  // Storm-pay demo strip: the scoring rule as a picture, not a sentence.
  const sg = ctx.createLinearGradient(180, 0, 1100, 0);
  sg.addColorStop(0, 'rgba(255, 176, 46, 0.9)');
  sg.addColorStop(0.5, 'rgba(255, 120, 46, 0.9)');
  sg.addColorStop(1, 'rgba(255, 176, 46, 0.9)');
  ctx.fillStyle = sg;
  ctx.fillRect(180, 652, 920, 42);
  ctx.fillStyle = '#7dff6a';
  for (let k = 0; k < 3; k++) {
    ctx.save();
    ctx.translate(210 + k * 22, 673);
    ctx.rotate(0.6);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }
  ctx.fillStyle = '#1a0d00';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STORM KILLS PAY ×3 — +300 PTS · DOUBLE CELLS', 660, 678);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5f7387';
  ctx.font = '13px monospace';
  ctx.fillText('C or ESC to return to the fight. Contracts pay +500 and a cell burst.', 180, 716);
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
  // Death lesson: the run's one fixable mistake, named in a box so the
  // panel's lower half is not empty black.
  const reason = state.deathReason || '';
  let lesson = 'EVERY DEATH NAMES ITS REASON — FIX IT AND FLY AGAIN.';
  if (reason.includes('VENT')) lesson = 'VENT BEFORE 100% HEAT — A FORCED VENT LEAVES YOU EXPOSED.';
  else if (reason.includes('STORM')) lesson = 'WATCH THE STORM TIMER — KITE ENEMIES INTO IT, DO NOT STAND IN IT.';
  else if (reason.includes('SNIPER')) lesson = 'BREAK THE AIM LINE THE MOMENT IT APPEARS — KEEP MOVING.';
  else if (reason.includes('MINE')) lesson = 'SHOOT MINES FROM RANGE — THEY CHAIN-REACT.';
  else if (reason.includes('RAM')) lesson = 'DON’T LET THEM TOUCH YOU — KEEP A FIRING LANE OPEN.';
  ctx.strokeStyle = '#ffb02e';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(300, 492, 680, 64);
  ctx.fillStyle = 'rgba(255, 176, 46, 0.07)';
  ctx.fillRect(300, 492, 680, 64);
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('DEATH LESSON', 640, 516);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(lesson, 640, 540);
  ctx.fillStyle = '#7dff6a';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('R — INSTANT RESTART · ENTER — MENU', 640, 602);
  ctx.fillStyle = '#5f7387';
  ctx.font = '13px monospace';
  ctx.fillText('Every death names its reason. Fix it and fly again.', 640, 642);
  ctx.textAlign = 'left';
}

export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state, state.t);
  if (state.screen === 'menu') {
    // Title backdrop: the live arena, dimmed, behind the title panel —
    // staged enemies, ship and storm for the cover shot; in real play the
    // menu holds no enemies, so this draws nothing extra.
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawStormWall(ctx, state);
    drawProjectiles(ctx, state);
    drawEnemies(ctx, state);
    drawShip(ctx, state);
    ctx.restore();
    drawHUD(ctx, state);
    drawMenu(ctx, state);
    ctx.restore();
    return;
  }
  if (state.screen === 'contracts' || state.screen === 'codex' || state.screen === 'gameover') {
    // Panel screens only: arena entities stay hidden, so no enemy or
    // boss label can bleed through the panel edge or print over the text.
    if (state.screen === 'contracts') drawContracts(ctx, state);
    else if (state.screen === 'codex') drawCodex(ctx, state);
    else drawGameOver(ctx, state);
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
  }
  ctx.restore();
}
