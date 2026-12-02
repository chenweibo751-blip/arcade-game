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
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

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
const canvas = await page.$('#game');
// Hide the page-level hint div for capture only (see header note): it
// bleeds into the canvas element screenshot and renders cut mid-glyph.
await page.evaluate(() => { document.querySelector('.hint').style.display = 'none'; });
const snap = (name) => canvas.screenshot({ path: path.join(SHOTS_DIR, name), type: 'jpeg', quality: 88 });

// ---- 1-cover: live combat, storm sweeping in, high heat, combo running ----
await page.evaluate(() => {
  const n = window.__nova;
  n.launch();
  n.setWave(3);
  n.setHeat(82);
  n.setCombo(8);
  n.setScore(18230);
  n.spawn('drifter', 980, 220);
  n.spawn('drifter', 1050, 420);
  n.spawn('dasher', 900, 560);
  n.spawn('weaver', 1080, 300);
  n.spawn('sniper', 1120, 620);
  n.spawn('minelayer', 860, 180);
  n.spawn('dreadnought', 1020, 430);
  n.stormNow();
});
await page.mouse.move(980, 300);
await page.mouse.down();
await page.waitForTimeout(2600);
await page.mouse.move(1050, 430);
await page.waitForTimeout(700);
await page.mouse.up();
// Re-stage the heat so the cover shows the overcharge state (firing to
// 100% forces a vent mid-shoot, which drains the bar before the snap).
await page.evaluate(() => window.__nova.setHeat(82));
await page.waitForTimeout(250);
await snap('1-cover.jpg');
console.log('1-cover done, screen =', await page.evaluate(() => window.__nova.state.screen));

// ---- 2-hangar: wave cleared, three upgrades, run stats ----
await page.evaluate(() => {
  const n = window.__nova;
  const s = n.state;
  s.score = 8450;
  s.stats.kills = 12;
  s.stats.shots = 150;
  s.stats.hits = 110;
  s.stats.grazes = 4;
  s.bestCombo = 9;
  s.stats.stormKills = 3;
  s.stats.vents = 1;
  n.openHangar();
});
await page.waitForTimeout(400);
await snap('2-hangar.jpg');
console.log('2-hangar done');

// ---- 3-contracts: contracts plus the full codex ----
await page.evaluate(() => {
  const n = window.__nova;
  const s = n.state;
  s.screen = 'playing';
  for (const t of ['drifter', 'dasher', 'weaver', 'sniper', 'minelayer', 'dreadnought']) {
    n.spawn(t, 200, 200);
  }
  n.openContracts();
});
await page.waitForTimeout(400);
await snap('3-contracts.jpg');
console.log('3-contracts done');

// ---- 4-end: game over with the death reason and full stats ----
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
