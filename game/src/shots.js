// NOVA RUSH — deterministic screenshot hooks. The screenshot script calls
// one of these to put the real game into a fixed state, then captures the
// canvas: menu, a busy boss-wave firefight, and the game-over screen. Every
// placement draws from a seeded stream, so the same call always stages the
// same frame.
window.__shot = {
  menu(g) {
    g.state = 'menu';
    g.enemies = [];
    g.boss = null;
    g.bullets = createBulletStore();
    g.particles = createParticles();
    g.powerups = createPowerups();
    g.player = createPlayer();
    g.score = 0;
    g.lives = 3;
    g.wave = 0;
    g.combo = 0;
    g.banner = null;
  },

  combat(g) {
    const rand = mulberry32(1337);
    g.state = 'playing';
    g.score = 18230;
    g.lives = 3;
    g.wave = 5;
    g.kills = 87;
    g.combo = 8;
    g.comboTimer = 2.8;
    g.maxCombo = 8;
    g.banner = null;
    g.player = createPlayer();
    g.player.x = 640;
    g.player.y = 560;
    g.player.angle = -Math.PI / 2;
    g.enemies = [];
    g.bullets = createBulletStore();
    g.particles = createParticles();
    g.powerups = createPowerups();
    g.spawnQueue = [];
    // The dreadnought, mid-fight, plus a mixed escort.
    g.boss = createBoss(5, rand);
    g.boss.state = 'fight';
    g.boss.x = 640;
    g.boss.y = 150;
    const kinds = ['chaser', 'spinner', 'splitter', 'spiker', 'dasher', 'weaver', 'chaser', 'spinner', 'dasher', 'weaver'];
    for (const kind of kinds) {
      const e = createEnemy(kind, 120 + rand() * 1040, 220 + rand() * 320, 5, rand);
      g.enemies.push(e);
    }
    // Player bolts mid-flight.
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (rand() - 0.5) * 0.9;
      spawnMine(g.bullets, 420 + rand() * 440, 300 + rand() * 260, a, CFG.BULLET_SPEED);
    }
    // Enemy orbs closing in.
    for (let i = 0; i < 12; i++) {
      const a = rand() * Math.PI * 2;
      spawnFoe(g.bullets, 200 + rand() * 880, 180 + rand() * 320, a, 260);
    }
    // Explosions and floating scores.
    burst(g.particles, 420, 300, '#ff5d5d', 26, 320);
    burst(g.particles, 860, 380, '#ffb02e', 22, 280);
    ring(g.particles, 420, 300, '#ff5d5d', 110);
    ring(g.particles, 860, 380, '#ffb02e', 90);
    floatText(g.particles, 420, 270, '+500', CFG.COLORS.gold, 22);
    floatText(g.particles, 860, 350, '+160', CFG.COLORS.gold, 20);
    floatText(g.particles, 640, 480, 'COMBO x8', CFG.COLORS.magenta, 26);
    // Two drops drifting down.
    dropPowerup(g.powerups.list, 520, 420, 'spread');
    dropPowerup(g.powerups.list, 760, 470, 'bomb');
  },

  over(g) {
    g.state = 'over';
    g.score = 18230;
    g.lives = 0;
    g.wave = 5;
    g.kills = 87;
    g.maxCombo = 8;
    g.best = 18230;
    g.enemies = [];
    g.boss = null;
    g.bullets = createBulletStore();
    g.powerups = createPowerups();
    g.player = createPlayer();
    g.player.alive = false;
    burst(g.particles, 640, 560, CFG.COLORS.cyan, 30, 300);
    ring(g.particles, 640, 560, CFG.COLORS.cyan, 130);
  },
};
