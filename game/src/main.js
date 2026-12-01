// NOVA RUSH — the game itself: state machine, wave flow, collisions,
// scoring and the render loop. Everything else is a helper it drives.
'use strict';

function NovaGame(canvas) {
  const S = NOVA_SETTINGS;
  const ctx = canvas.getContext('2d');
  const logic = novaLogic(S);
  const rng = novaMulberry32(20261202);
  const input = NovaInput(canvas);
  const audio = NovaAudio();
  const world = NovaWorld(S.WIDTH, S.HEIGHT, novaMulberry32(1337));
  const player = NovaPlayer(S, input, audio);
  const enemies = NovaEnemies(S, logic);
  const bullets = NovaBullets(S);
  const particles = NovaParticles();
  const powerups = NovaPowerups(S);
  const hud = NovaHud(S);

  const BEST_KEY = 'nova-rush-best';
  let best = 0;
  try {
    best = parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch (e) {
    best = 0;
  }

  const state = {
    mode: 'menu', // menu | playing | paused | over
    score: 0,
    wave: 0,
    waveRemaining: 0,
    waveTotal: 0,
    chain: 0,
    comboTimer: 0,
    kills: 0,
    bestCombo: 0,
    banner: '',
    bannerSub: '',
    bannerTimer: 0,
    spawnQueue: [],
    spawnTimer: 0,
    shake: 0,
    time: 0,
    results: null,
    frozen: false,
  };

  function saveBest() {
    if (state.score > best) {
      best = state.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch (e) {
        /* storage unavailable: best score is session-only */
      }
    }
  }

  function startGame() {
    input.clearEdges();
    player.reset();
    enemies.clear();
    bullets.clear();
    particles.clear();
    powerups.clear();
    state.score = 0;
    state.wave = 0;
    state.chain = 0;
    state.comboTimer = 0;
    state.kills = 0;
    state.bestCombo = 0;
    state.results = null;
    state.shake = 0;
    state.mode = 'playing';
    nextWave();
  }

  function nextWave() {
    state.wave += 1;
    const plan = logic.waveComposition(state.wave);
    state.spawnQueue = plan.kinds.slice();
    state.waveTotal = plan.count;
    state.waveRemaining = plan.count;
    state.spawnTimer = 0.4;
    state.banner = 'WAVE ' + state.wave;
    state.bannerSub = plan.count + ' hostiles incoming';
    state.bannerTimer = S.WAVE_BANNER_SECONDS;
    audio.waveClear();
  }

  function gameOver() {
    state.mode = 'over';
    state.results = {
      score: state.score,
      wave: state.wave,
      kills: state.kills,
      bestCombo: state.bestCombo,
    };
    saveBest();
    audio.gameOver();
    particles.burst(player.state.x, player.state.y, '#7df9ff', 60, 320);
    state.shake = S.SHAKE_ON_HIT;
  }

  function addScore(points, x, y, big) {
    state.score += points;
    particles.popup(x, y, '+' + points, '#ffe45e', big);
  }

  function killEnemy(e) {
    state.chain += 1;
    state.comboTimer = S.COMBO_WINDOW;
    if (state.chain > state.bestCombo) state.bestCombo = state.chain;
    const points = logic.killScore(e.kind, state.chain);
    addScore(points, e.x, e.y, state.chain >= 4);
    state.kills += 1;
    state.waveRemaining -= 1;
    particles.burst(e.x, e.y, e.color, S.PARTICLE_COUNT_KILL, 260);
    state.shake = Math.max(state.shake, S.SHAKE_ON_KILL);
    audio.explode();
    if (e.kind === 'splitter') {
      enemies.spawnShard(e.x - 14, e.y, state.wave);
      enemies.spawnShard(e.x + 14, e.y, state.wave);
      state.waveRemaining += 2;
      state.waveTotal += 2;
    }
    if (Math.random() < S.POWERUP_DROP_CHANCE) {
      powerups.drop(e.x, e.y, Math.random);
    }
  }

  function update(dt) {
    state.time += dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.chain = 0;
    }
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    state.shake = Math.max(0, state.shake - S.SHAKE_DECAY * dt);

    // Spawn the wave a few at a time so the arena fills gradually.
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        state.spawnTimer = 0.28;
        const kind = state.spawnQueue.shift();
        const edge = Math.floor(rng() * 4);
        const p = logic.spawnPoint(edge, rng, S.WIDTH, S.HEIGHT);
        enemies.spawn(kind, p.x, p.y, state.wave);
      }
    }

    player.update(dt, (x, y, vx, vy) => bullets.spawnPlayer(x, y, vx, vy));
    enemies.update(dt, player, (x, y, vx, vy) => bullets.spawnEnemy(x, y, vx, vy), audio);
    bullets.update(dt);
    particles.update(dt);
    powerups.update(dt);

    collideBullets();
    collidePlayer();
    collidePowerups();

    // Wave cleared: bonus, then the next wave.
    if (state.spawnQueue.length === 0 && enemies.list.length === 0 && state.mode === 'playing') {
      const bonus = logic.waveClearBonus(state.wave);
      addScore(bonus, S.WIDTH / 2, S.HEIGHT / 2 - 60, true);
      particles.popup(S.WIDTH / 2, S.HEIGHT / 2 - 90, 'WAVE CLEAR  +' + bonus, '#7df9ff', true);
      nextWave();
    }
  }

  function collideBullets() {
    for (let i = bullets.playerShots.length - 1; i >= 0; i--) {
      const b = bullets.playerShots[i];
      let consumed = false;
      for (const e of enemies.list.slice()) {
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const rr = e.radius + S.BULLET_RADIUS;
        if (dx * dx + dy * dy < rr * rr) {
          bullets.playerShots.splice(i, 1);
          consumed = true;
          if (enemies.damage(e, 1)) {
            enemies.remove(e);
            killEnemy(e);
          }
          break;
        }
      }
      if (consumed) break;
    }
  }

  function collidePlayer() {
    const p = player.state;
    if (p.invuln > 0) return;
    for (const e of enemies.list.slice()) {
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const rr = e.radius + S.PLAYER_RADIUS - 4;
      if (dx * dx + dy * dy < rr * rr) {
        enemies.remove(e);
        particles.burst(e.x, e.y, e.color, S.PARTICLE_COUNT_HIT, 300);
        if (player.takeHit()) {
          state.chain = 0;
          state.comboTimer = 0;
          state.shake = S.SHAKE_ON_HIT;
          audio.hit();
          if (p.lives <= 0) gameOver();
        } else {
          audio.hit();
          state.shake = S.SHAKE_ON_HIT * 0.6;
        }
        return;
      }
    }
    for (let i = bullets.enemyShots.length - 1; i >= 0; i--) {
      const b = bullets.enemyShots[i];
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const rr = S.PLAYER_RADIUS + S.ENEMY_BULLET_RADIUS - 2;
      if (dx * dx + dy * dy < rr * rr) {
        bullets.enemyShots.splice(i, 1);
        if (player.takeHit()) {
          state.chain = 0;
          state.comboTimer = 0;
          state.shake = S.SHAKE_ON_HIT;
          audio.hit();
          if (p.lives <= 0) gameOver();
        } else {
          audio.hit();
        }
        return;
      }
    }
  }

  function collidePowerups() {
    const p = player.state;
    for (let i = powerups.list.length - 1; i >= 0; i--) {
      const u = powerups.list[i];
      const dx = p.x - u.x;
      const dy = p.y - u.y;
      if (dx * dx + dy * dy < (S.PLAYER_RADIUS + 18) * (S.PLAYER_RADIUS + 18)) {
        powerups.list.splice(i, 1);
        applyPowerup(u);
      }
    }
  }

  function applyPowerup(u) {
    const p = player.state;
    audio.powerup();
    particles.popup(p.x, p.y - 30, u.name, u.color, true);
    if (u.key === 'shield') p.shield = true;
    else if (u.key === 'rapid') p.rapidTimer = S.RAPID_SECONDS;
    else if (u.key === 'spread') p.spreadTimer = S.SPREAD_SECONDS;
    else if (u.key === 'life') p.lives = Math.min(S.PLAYER_MAX_LIVES, p.lives + 1);
  }

  function render() {
    const shX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    world.draw(ctx, state.time, shX, shY);

    ctx.save();
    ctx.translate(shX, shY);
    powerups.draw(ctx, state.time);
    enemies.draw(ctx);
    bullets.draw(ctx);
    if (state.mode !== 'menu' && state.mode !== 'over') player.draw(ctx, state.time);
    particles.draw(ctx);
    ctx.restore();

    if (state.mode === 'menu') {
      hud.drawStart(ctx, best);
      return;
    }
    hud.drawTopBar(ctx, {
      lives: player.state.lives,
      score: state.score,
      wave: state.wave,
      waveRemaining: state.waveRemaining,
      waveTotal: state.waveTotal,
      shield: player.state.shield,
    });
    hud.drawCombo(ctx, state, state.time);
    if (state.bannerTimer > 0 && state.mode === 'playing') {
      hud.drawBanner(ctx, state.banner, state.bannerSub, state.time);
    }
    if (state.mode === 'paused') hud.drawPaused(ctx);
    if (state.mode === 'over' && state.results) hud.drawGameOver(ctx, state.results, best);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
    frame.last = now;
    if (state.frozen) {
      render();
      return;
    }

    // Global keys.
    if (input.justPressed('m')) {
      const muted = audio.toggleMute();
      particles.popup(S.WIDTH / 2, 90, muted ? 'MUTED' : 'SOUND ON', '#8fa8c8', false);
    }
    if (state.mode === 'menu') {
      if (input.justPressed('enter') || input.mouse.down) {
        audio.unlock();
        startGame();
      }
    } else if (state.mode === 'playing') {
      if (input.justPressed('p') || input.justPressed('escape')) {
        state.mode = 'paused';
      } else {
        update(dt);
      }
    } else if (state.mode === 'paused') {
      if (input.justPressed('p') || input.justPressed('escape')) {
        state.mode = 'playing';
      }
    } else if (state.mode === 'over') {
      if (input.justPressed('r') || input.justPressed('enter')) {
        startGame();
      }
    }
    render();
  }

  // The screenshot hook: put the game in one fixed, readable state and
  // freeze it, so a screenshot is the same every time it is taken.
  function shot(name) {
    const shots = window.__novaShots;
    if (shots && shots[name]) shots[name]();
  }

  return {
    state,
    player,
    enemies,
    bullets,
    particles,
    powerups,
    startGame,
    nextWave,
    killEnemy,
    addScore,
    gameOver,
    update,
    render,
    frame,
    shot,
    getBest() { return best; },
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaGame };
