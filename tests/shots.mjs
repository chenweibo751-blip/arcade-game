// tests/shots.mjs — captures the 4 submission screenshots at exactly
// 1280x800 JPEG. Run: node tests/shots.mjs
// NOTE: the element screenshot of #game comes out 1284x804 (the canvas has
// a 2px border, 1280+4 x 800+4). After this script, run
//   python3 tests/crop-shots.py
// which crops the 2px border off each shot so the files are exactly
// 1280x800. The page also puts a one-line .hint div under the canvas; in a
// 1280x800 viewport the wrap (canvas 804 + hint) is taller than the
// viewport, so the hint's top half bleeds into the canvas element
// screenshot and comes out cut mid-glyph at the bottom edge. The script
// hides .hint for capture only (the game itself is untouched); the
// in-canvas controls hint at the bottom of the HUD stays visible.
// Output: screenshots/1-cover.jpg, 2-hangar.jpg, 3-contracts.jpg, 4-end.jpg
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME_DIR = path.join(ROOT, 'game');
const SHOTS_DIR = path.join(ROOT, 'screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(GAME_DIR, url === '/' ? 'index.html' : url);
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console.error: ' + m.text());
});

await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForFunction(() => window.__nova !== undefined, null, { timeout: 10000 });
// v5: wait for the hand-painted sprites (or their failure) so the shots
// show the real art, never the vector fallback.
await page.waitForFunction(() => window.__spritesReady === true, null, { timeout: 15000 });
const canvas = await page.$('#game');
// Hide the page-level hint div for capture only (see header note): it
// bleeds into the canvas element screenshot and renders cut mid-glyph.
await page.evaluate(() => { document.querySelector('.hint').style.display = 'none'; });
const snap = (name) => canvas.screenshot({ path: path.join(SHOTS_DIR, name), type: 'jpeg', quality: 88 });

// ---- 1-cover: title screen over a staged arena backdrop ----
// The menu is the initial screen: no launch. Stage enemies around the
// title panel, the ship below it, and the storm wall at the right edge so
// the cover reads as a game, not a poster.
await page.evaluate(() => {
  const n = window.__nova;
  const s = n.state;
  s.wave = 1;
  s.bestScore = 48230;
  n.spawn('drifter', 110, 180);
  n.spawn('dasher', 1090, 260);
  n.spawn('weaver', 120, 560);
  n.spawn('sniper', 1090, 620);
  n.spawn('minelayer', 330, 90);
  n.spawn('dreadnought', 1140, 690);
  n.spawn('drifter', 90, 380);
  n.spawn('weaver', 1100, 120);
  s.ship.x = 640;
  s.ship.y = 705;
  s.ship.angle = -Math.PI / 2;
  s.storm.sweeping = true;
  s.storm.front = 0.94;
  // A fan of shots below the panel, a few enemy bullets on the margins
  // and cells in the corners — all where the panel cannot cover them.
  for (let k = 0; k < 6; k++) {
    s.bullets.push({ x: 700 + k * 80, y: 700 + (k % 2) * 14, vx: 0, vy: 0, r: 4, dmg: 12, crit: k === 2 });
  }
  for (const [ex, ey] of [[150, 300], [1150, 250], [150, 700]]) {
    s.ebullets.push({ x: ex, y: ey, vx: 0, vy: 0, dmg: 10, r: 5, grazed: false });
  }
  for (const [cx, cy] of [[180, 700], [950, 745], [540, 745]]) {
    s.cells.push({ x: cx, y: cy, vx: 0, vy: 0, value: 10, t: 0 });
  }
});
await page.waitForTimeout(600);
await snap('1-cover.jpg');
console.log('1-cover done, screen =', await page.evaluate(() => window.__nova.state.screen));

// ---- 2-hangar: wave cleared, three upgrades, run stats, reactor readout ----
await page.evaluate(() => {
  const n = window.__nova;
  const s = n.state;
  n.launch();
  n.setWave(3);
  n.setScore(8450);
  n.setHeat(79);
  n.setEnergy(96);
  s.stats.kills = 12;
  s.stats.shots = 150;
  s.stats.hits = 110;
  s.stats.grazes = 4;
  s.bestCombo = 9;
  s.stats.stormKills = 3;
  s.stats.vents = 1;
  // Storm wall staged at the right edge (launch() resets the storm).
  s.storm.sweeping = true;
  s.storm.front = 0.93;
  // Park the ship in the bottom-right corner so its glow ring does not
  // show through the middle upgrade card.
  s.ship.x = 1210;
  s.ship.y = 720;
  n.openHangar();
});
await page.waitForTimeout(400);
await snap('2-hangar.jpg');
console.log('2-hangar done');

// ---- 3-contracts: contracts with progress bars plus the codex cards ----
await page.evaluate(() => {
  const n = window.__nova;
  const s = n.state;
  s.screen = 'playing';
  for (const t of ['drifter', 'dasher', 'weaver', 'sniper', 'minelayer', 'dreadnought']) {
    n.spawn(t, 200, 200);
  }
  // Half-filled bars, one contract done, so the bars read at a glance.
  s.orders.forEach((o, i) => {
    if (o.kind !== 'wave') {
      o.progress = i === 0 ? o.target : Math.floor(o.target / 2);
      if (i === 0) o.done = true;
    }
  });
  n.openContracts();
});
await page.waitForTimeout(400);
await snap('3-contracts.jpg');
console.log('3-contracts done');

// ---- 4-end: game over with the death reason, lesson box and full stats ----
await page.evaluate(() => {
  const n = window.__nova;
  const s = n.state;
  s.screen = 'playing';
  s.score = 48230;
  s.wave = 6;
  s.stats.kills = 47;
  s.stats.shots = 380;
  s.stats.hits = 290;
  s.stats.grazes = 12;
  s.bestCombo = 14;
  s.stats.stormKills = 9;
  s.stats.vents = 3;
  s.stats.overKills = 5;
  n.endRun('VENTED INTO A SNIPER LANE');
});
await page.waitForTimeout(400);
await snap('4-end.jpg');
console.log('4-end done, screen =', await page.evaluate(() => window.__nova.state.screen));

await browser.close();
server.close();
if (errors.length > 0) {
  console.error('JS ERRORS:', errors.join('\n'));
  process.exit(1);
}
for (const f of ['1-cover.jpg', '2-hangar.jpg', '3-contracts.jpg', '4-end.jpg']) {
  const p = path.join(SHOTS_DIR, f);
  console.log(f, fs.statSync(p).size, 'bytes');
}
console.log('SHOTS OK');
