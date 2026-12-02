// NOVA RUSH — game state, main loop, collisions, waves and scoring.
// This file owns the run; the gameplay files own their own pieces.
const G = {
  state: 'menu',
  time: 0,
  overAt: 0,
  score: 0,
  best: 0,
  lives: 3,
  wave: 0,
  kills: 0,
  combo: 0,
  comboTimer: 0,
  maxCombo: 0,
  shake: 0,
  hitStop: 0,
  flash: 0,
  flashColor: '#ff3b5c',
  banner: null,
  waveState: 'idle',
  spawnQueue: [],
  spawnTimer: 0,
  betweenTimer: 0,
  player: null,
  enemies: [],
  boss: null,
  bullets: null,
  particles: null,
  powerups: null,
  world: null,
  rand: null,
  canvas: null,
  ctx: null,
};

function resetRun(seed) {
  G.rand = mulberry32(seed || (Date.now() % 2147483647));
  G.world = createWorld(G.rand);
  G.player = createPlayer();
  G.bullets = createBulletStore();
  G.particles = createParticles();
  G.powerups = createPowerups();
  G.enemies = [];
  G.boss = null;
  G.spawnQueue = [];
  G.score = 0;
  G.lives = 3;
  G.wave = 0;
  G.kills = 0;
  G.combo = 0;
  G.comboTimer = 0;
  G.maxCombo = 0;
  G.shake = 0;
  G.hitStop = 0;
  G.flash = 0;
  G.banner = null;
  G.waveState = 'idle';
  G.betweenTimer = 0;
}

function startGame() {
  resetRun();
  G.state = 'playing';
  startWave(1);
}

function startWave(n) {
  G.wave = n;
  const boss = isBossWave(n);
  G.banner = {
    text: boss ? 'WARNING — DREADNOUGHT' : 'WAVE ' + n,
    sub: boss ? 'Boss wave — take it down' : '',
    t: 0,
  };
  G.waveState = 'spawning';
  G.spawnQueue = composeWave(n, G.rand);
  G.spawnTimer = 0.2;
  if (boss) Sound.horn();
}

function spawnNext() {
  const kind = G.spawnQueue.shift();
  if (!kind) return;
  if (kind === 'boss') {
    G.boss = createBoss(G.wave, G.rand);
    return;
  }
  const pt = spawnPoint(G.rand, CFG.W, CFG.H, 40);
  G.enemies.push(createEnemy(kind, pt.x, pt.y, G.wave, G.rand));
}

function killEnemy(e) {
  const pts = killScore(e.kind, G.combo);
  G.score += pts;
  G.combo++;
  G.comboTimer = CFG.COMBO_WINDOW;
  if (G.combo > G.maxCombo) G.maxCombo = G.combo;
  G.kills++;
  floatText(G.particles, e.x, e.y - 10, '+' + pts, CFG.COLORS.gold, 18);
  burst(G.particles, e.x, e.y, e.color, 18, 260);
  ring(G.particles, e.x, e.y, e.color, 70);
  G.shake = Math.min(12, G.shake + 3);
  Sound.boom(false);
  const drop = rollDrop(Math.random);
  if (drop) dropPowerup(G.powerups.list, e.x, e.y, drop);
  if (e.kind === 'splitter') {
    for (const off of [-14, 14]) {
      G.enemies.push(createEnemy('mini', e.x + off, e.y, G.wave, G.rand));
    }
  }
}

function killBoss() {
  const pts = killScore('boss', G.combo);
  G.score += pts;
  G.combo++;
  G.comboTimer = CFG.COMBO_WINDOW;
  if (G.combo > G.maxCombo) G.maxCombo = G.combo;
  G.kills++;
  floatText(G.particles, G.boss.x, G.boss.y - 70, '+' + pts, CFG.COLORS.gold, 30);
  burst(G.particles, G.boss.x, G.boss.y, G.boss.color, 60, 420);
  burst(G.particles, G.boss.x, G.boss.y, CFG.COLORS.gold, 40, 320);
  ring(G.particles, G.boss.x, G.boss.y, G.boss.color, 220);
  G.shake = 18;
  G.flash = 0.25;
  G.flashColor = '#ffffff';
  Sound.boom(true);
  G.boss = null;
}

function hitPlayer() {
  if (G.player.shield > 0) {
    G.player.shield = 0;
    burst(G.particles, G.player.x, G.player.y, CFG.COLORS.green, 20, 240);
    floatText(G.particles, G.player.x, G.player.y - 24, 'SHIELD DOWN', CFG.COLORS.green, 16);
    Sound.hurt();
    return;
  }
  G.lives--;
  G.combo = 0;
  G.comboTimer = 0;
  G.shake = 14;
  G.flash = 0.3;
  G.flashColor = '#ff3b5c';
  G.hitStop = 0.09;
  burst(G.particles, G.player.x, G.player.y, CFG.COLORS.cyan, 30, 320);
  ring(G.particles, G.player.x, G.player.y, CFG.COLORS.cyan, 120);
  Sound.hurt();
  G.player.inv = CFG.INVINCIBLE_TIME;
  if (G.lives <= 0) gameOver();
}

function gameOver() {
  G.state = 'over';
  G.overAt = G.time;
  G.player.alive = false;
  if (G.score > G.best) {
    G.best = G.score;
    try {
      localStorage.setItem('nova-rush-best', String(G.best));
    } catch (e) {
      /* storage unavailable */
    }
  }
  Sound.gameOver();
}

function detonateBomb() {
  for (const b of G.bullets.foe) {
    burst(G.particles, b.x, b.y, CFG.COLORS.magenta, 3, 120);
  }
  G.bullets.foe = [];
  for (const e of [...G.enemies]) {
    e.hp -= 50;
    if (e.hp <= 0) {
      const i = G.enemies.indexOf(e);
      if (i >= 0) G.enemies.splice(i, 1);
      killEnemy(e);
    } else {
      e.flash = 0.12;
    }
  }
  if (G.boss) {
    G.boss.hp -= 50;
    G.boss.flash = 0.12;
    if (G.boss.hp <= 0) killBoss();
  }
  ring(G.particles, G.player.x, G.player.y, CFG.COLORS.gold, 500);
  G.flash = 0.2;
  G.flashColor = '#ffffff';
  G.shake = 18;
  Sound.boom(true);
}

function updatePlaying(dt) {
  if (G.banner) {
    G.banner.t += dt;
    if (G.banner.t > 2.4) G.banner = null;
  }
  G.shake = Math.max(0, G.shake - dt * 30);
  G.flash = Math.max(0, G.flash - dt);

  updatePlayer(G.player, dt, Input);
  tryFire(G.player, G.bullets, dt, Input);

  if (G.waveState === 'spawning') {
    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0) {
      if (G.spawnQueue.length > 0) {
        spawnNext();
        G.spawnTimer = CFG.SPAWN_INTERVAL;
      } else {
        G.waveState = 'fighting';
      }
    }
  }

  for (const e of G.enemies) updateEnemy(e, dt, G.player, G.bullets, G.time);
  if (G.boss) updateBoss(G.boss, dt, G.player, G.bullets, G.time);
  updateBullets(G.bullets, dt);
  updateParticles(G.particles, dt);
  updatePowerups(G.powerups.list, dt);

  if (G.combo > 0) {
    G.comboTimer -= dt;
    if (G.comboTimer <= 0) G.combo = 0;
  }

  // Player bullets vs enemies and boss.
  for (let bi = G.bullets.mine.length - 1; bi >= 0; bi--) {
    const b = G.bullets.mine[bi];
    let consumed = false;
    for (let ei = G.enemies.length - 1; ei >= 0; ei--) {
      const e = G.enemies[ei];
      if (circleHit(b.x, b.y, b.r, e.x, e.y, e.r)) {
        e.hp -= CFG.BULLET_DAMAGE;
        e.flash = 0.12;
        burst(G.particles, b.x, b.y, e.color, 4, 140);
        G.bullets.mine.splice(bi, 1);
        consumed = true;
        if (e.hp <= 0) {
          G.enemies.splice(ei, 1);
          killEnemy(e);
        }
        break;
      }
    }
    if (consumed) continue;
    if (G.boss && circleHit(b.x, b.y, b.r, G.boss.x, G.boss.y, G.boss.r)) {
      G.boss.hp -= CFG.BULLET_DAMAGE;
      G.boss.flash = 0.12;
      burst(G.particles, b.x, b.y, G.boss.color, 4, 140);
      G.bullets.mine.splice(bi, 1);
      if (G.boss.hp <= 0) killBoss();
    }
  }

  // Enemy bullets vs player.
  if (G.player.inv <= 0 && G.player.alive) {
    for (let i = G.bullets.foe.length - 1; i >= 0; i--) {
      const b = G.bullets.foe[i];
      if (circleHit(b.x, b.y, b.r, G.player.x, G.player.y, G.player.r)) {
        G.bullets.foe.splice(i, 1);
        hitPlayer();
        break;
      }
    }
  }

  // Enemies vs player (kamikaze: the enemy dies too).
  if (G.player.inv <= 0 && G.player.alive) {
    for (let i = G.enemies.length - 1; i >= 0; i--) {
      const e = G.enemies[i];
      if (circleHit(e.x, e.y, e.r, G.player.x, G.player.y, G.player.r)) {
        burst(G.particles, e.x, e.y, e.color, 16, 260);
        G.enemies.splice(i, 1);
        hitPlayer();
        break;
      }
    }
  }

  // Power-ups vs player.
  for (let i = G.powerups.list.length - 1; i >= 0; i--) {
    const p = G.powerups.list[i];
    if (circleHit(p.x, p.y, 20, G.player.x, G.player.y, G.player.r)) {
      G.powerups.list.splice(i, 1);
      const effect = applyPowerup(G.player, p.kind, G);
      if (effect === 'bomb') {
        detonateBomb();
      } else {
        Sound.power();
        const label = { shield: 'SHIELD', rapid: 'RAPID FIRE', spread: 'SPREAD SHOT', life: '+1 LIFE' }[p.kind];
        floatText(G.particles, G.player.x, G.player.y - 28, label, CFG.POWERUPS[p.kind].color, 20);
      }
    }
  }

  // Wave cleared: queue empty, field empty, no boss.
  if (G.waveState === 'fighting' && G.enemies.length === 0 && !G.boss) {
    const bonus = waveBonus(G.wave);
    G.score += bonus;
    floatText(G.particles, CFG.W / 2, CFG.H / 2 - 60, 'WAVE BONUS +' + bonus, CFG.COLORS.gold, 26);
    G.waveState = 'between';
    G.betweenTimer = CFG.BETWEEN_WAVES;
  }
  if (G.waveState === 'between') {
    G.betweenTimer -= dt;
    if (G.betweenTimer <= 0) startWave(G.wave + 1);
  }
}

function update(dt) {
  G.time += dt;
  if (G.state === 'menu') {
    updateParticles(G.particles, dt);
  } else if (G.state === 'playing') {
    updatePlaying(dt);
  } else if (G.state === 'over') {
    updateParticles(G.particles, dt);
  }
}

function draw() {
  const ctx = G.ctx;
  const sx = (Math.random() * 2 - 1) * G.shake;
  const sy = (Math.random() * 2 - 1) * G.shake;
  ctx.save();
  ctx.translate(sx, sy);
  drawWorld(ctx, G.world, G.time, sx, sy);
  drawPowerups(ctx, G.powerups.list, G.time);
  for (const e of G.enemies) drawEnemy(ctx, e, G.time);
  if (G.boss) drawBoss(ctx, G.boss, G.time);
  drawBullets(ctx, G.bullets);
  drawPlayer(ctx, G.player, G.time);
  drawParticles(ctx, G.particles);
  ctx.restore();

  if (G.state === 'playing' || G.state === 'paused') {
    drawTopBar(ctx, G);
    drawBanner(ctx, G.banner);
  }
  if (G.state === 'menu') drawMenu(ctx, G, G.time);
  if (G.state === 'paused') drawPaused(ctx);
  if (G.state === 'over') drawGameOver(ctx, G);

  // Low-lives warning: pulsing red vignette.
  if (G.state === 'playing' && G.lives === 1) {
    const a = 0.12 + 0.1 * Math.sin(G.time * 5);
    const grad = ctx.createRadialGradient(CFG.W / 2, CFG.H / 2, CFG.H * 0.42, CFG.W / 2, CFG.H / 2, CFG.H * 0.75);
    grad.addColorStop(0, 'rgba(255, 59, 92, 0)');
    grad.addColorStop(1, `rgba(255, 59, 92, ${a})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CFG.W, CFG.H);
  }
  if (G.flash > 0) {
    ctx.fillStyle = G.flashColor;
    ctx.globalAlpha = (G.flash / 0.3) * 0.25;
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.globalAlpha = 1;
  }
}

let lastTs = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  if (G.hitStop > 0) {
    G.hitStop -= dt;
    draw();
    return;
  }
  if (G.state !== 'paused') update(dt);
  draw();
}

function init() {
  G.canvas = document.getElementById('game');
  G.ctx = G.canvas.getContext('2d');
  Input.init(G.canvas);
  try {
    G.best = parseInt(localStorage.getItem('nova-rush-best') || '0', 10) || 0;
  } catch (e) {
    G.best = 0;
  }
  resetRun(20261202);
  G.state = 'menu';
  window.__game = G;

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Enter') {
      if (G.state === 'menu') startGame();
      else if (G.state === 'over' && G.time - G.overAt > 0.6) startGame();
    }
    if (e.code === 'KeyR' && G.state === 'over' && G.time - G.overAt > 0.6) startGame();
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (G.state === 'playing') G.state = 'paused';
      else if (G.state === 'paused') G.state = 'playing';
    }
    if (e.code === 'KeyM') Sound.setMuted(!Sound.muted);
  });
  G.canvas.addEventListener('mousedown', () => {
    if (G.state === 'menu') startGame();
    else if (G.state === 'over' && G.time - G.overAt > 0.6) startGame();
  });
  requestAnimationFrame(loop);
}

init();
