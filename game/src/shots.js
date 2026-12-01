// NOVA RUSH — deterministic screenshot states for window.__shot().
// Each one puts the game in a fixed, readable state and freezes it, so a
// screenshot taken from it is the same every time. Used by the screenshot
// script only; the game itself never calls these during play.
'use strict';

function NovaShots(game, settings) {
  const S = settings;
  const st = game.state;
  const p = game.player.state;

  function freeze(time) {
    st.frozen = true;
    st.time = time;
    st.shake = 0;
    st.bannerTimer = 0;
  }

  function clearField() {
    game.enemies.clear();
    game.bullets.clear();
    game.particles.clear();
    game.powerups.clear();
  }

  function placeEnemies() {
    // A busy mid-fight arena: every kind on screen at once.
    const spots = [
      ['chaser', 300, 220], ['chaser', 980, 200], ['chaser', 820, 620],
      ['chaser', 420, 640], ['chaser', 1120, 430], ['chaser', 180, 470],
      ['chaser', 330, 700], ['chaser', 1060, 700],
      ['spinner', 700, 260], ['spinner', 480, 300], ['spinner', 940, 480],
      ['splitter', 620, 330], ['splitter', 1080, 300],
      ['stinger', 240, 300], ['stinger', 1020, 620],
    ];
    for (const [kind, x, y] of spots) {
      game.enemies.spawn(kind, x, y, 4);
    }
    game.enemies.spawnShard(560, 420, 4);
    game.enemies.spawnShard(760, 420, 4);
    for (const e of game.enemies.list) {
      e.born = 2; // fully inside the arena, clamped
      e.vx = 0;
      e.vy = 0;
      if (e.kind === 'spinner') e.angle = 0.6;
      if (e.kind === 'splitter') e.angle = 0.3;
      if (e.kind === 'stinger') e.angle = Math.PI * 0.85;
    }
  }

  function placeBullets() {
    // A fan of player fire heading up-right, and two enemy shots inbound.
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.14;
      game.bullets.spawnPlayer(
        p.x + Math.cos(a) * 40 + i * 26,
        p.y + Math.sin(a) * 40 - i * 8,
        Math.cos(a) * S.BULLET_SPEED,
        Math.sin(a) * S.BULLET_SPEED,
      );
    }
    game.bullets.spawnEnemy(300, 320, 120, 130);
    game.bullets.spawnEnemy(980, 580, -140, -90);
  }

  const shots = {
    start() {
      clearField();
      game.player.reset();
      st.mode = 'menu';
      st.score = 0;
      st.wave = 0;
      st.chain = 0;
      freeze(8.0);
    },

    play() {
      clearField();
      game.player.reset();
      p.x = 640;
      p.y = 560;
      p.vx = 0;
      p.vy = 0;
      p.angle = -0.7;
      p.lives = 2;
      p.invuln = 0;
      st.mode = 'playing';
      st.score = 12480;
      st.wave = 4;
      st.waveRemaining = 9;
      st.waveTotal = 18;
      st.chain = 6;
      st.comboTimer = S.COMBO_WINDOW;
      st.kills = 57;
      st.bestCombo = 6;
      placeEnemies();
      placeBullets();
      game.particles.burst(700, 260, '#ffb020', 22, 240);
      game.particles.burst(620, 330, '#b06bff', 22, 240);
      game.particles.popup(700, 230, '+160', '#ffe45e', true);
      game.particles.popup(480, 270, '+40', '#ffe45e', false);
      game.powerups.list.push({
        key: 'rapid', label: 'R', color: '#ffe45e', name: 'RAPID FIRE',
        x: 900, y: 300, vy: S.POWERUP_FALL_SPEED, bob: 0.4, life: 9,
      });
      freeze(12.5);
    },

    end() {
      clearField();
      game.player.reset();
      p.x = 640;
      p.y = 480;
      p.lives = 0;
      st.score = 24860;
      st.wave = 7;
      st.kills = 143;
      st.bestCombo = 8;
      st.chain = 0;
      game.gameOver();
      st.waveRemaining = 0;
      st.waveTotal = 0;
      freeze(20.0);
    },
  };

  return shots;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaShots };
