// tests/smoke.mjs — headless playthrough of NOVA RUSH v3.
// Serves game/ locally, loads it in Chromium, plays, flips every screen,
// and fails on any JS error. Run: node tests/smoke.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const GAME_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(GAME_DIR, url === '/' ? 'index.html' : url);
  if (!file.startsWith(GAME_DIR)) {
    res.writeHead(403);
    res.end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('not found');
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

const screen = () => page.evaluate(() => window.__nova.state.screen);

await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForFunction(() => window.__nova !== undefined, null, { timeout: 10000 });
console.log('boot ok, screen =', await screen());
if ((await screen()) !== 'menu') throw new Error('expected menu screen');

// Launch with Enter, play: hold fire, move, boost, shield.
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
if ((await screen()) !== 'playing') throw new Error('expected playing after Enter');
await page.mouse.move(900, 300);
await page.mouse.down();
await page.keyboard.down('KeyD');
await page.waitForTimeout(2500);
await page.keyboard.up('KeyD');
await page.keyboard.down('KeyW');
await page.waitForTimeout(1000);
await page.keyboard.up('KeyW');
await page.mouse.up();
const stats = await page.evaluate(() => {
  const s = window.__nova.state;
  return { shots: s.stats.shots, enemies: s.enemies.length, bullets: s.bullets.length, screen: s.screen };
});
console.log('after 3.5s of play:', JSON.stringify(stats));
if (stats.shots < 5) throw new Error('expected shots fired, got ' + stats.shots);

// Vent key works.
await page.keyboard.press('KeyV');
await page.waitForTimeout(200);
const venting = await page.evaluate(() => window.__nova.state.reactor.venting);
console.log('venting after V:', venting);
if (!venting) throw new Error('V did not start a vent');
await page.waitForTimeout(1400);

// Pause and resume.
await page.keyboard.press('KeyP');
await page.waitForTimeout(150);
if ((await screen()) !== 'paused') throw new Error('expected paused');
await page.keyboard.press('KeyP');
await page.waitForTimeout(150);
if ((await screen()) !== 'playing') throw new Error('expected playing after resume');

// Hangar: open via hook, pick upgrade 1, back to playing on the next wave.
await page.evaluate(() => window.__nova.openHangar());
await page.waitForTimeout(150);
if ((await screen()) !== 'hangar') throw new Error('expected hangar');
await page.keyboard.press('Digit1');
await page.waitForTimeout(200);
if ((await screen()) !== 'playing') throw new Error('expected playing after hangar pick');
console.log('hangar pick ok, wave =', await page.evaluate(() => window.__nova.state.wave));

// Contracts screen and back.
await page.evaluate(() => window.__nova.openContracts());
await page.waitForTimeout(150);
if ((await screen()) !== 'contracts') throw new Error('expected contracts');
await page.keyboard.press('KeyC');
await page.waitForTimeout(150);
if ((await screen()) !== 'playing') throw new Error('expected playing after contracts');

// Codex screen and back.
await page.evaluate(() => window.__nova.openCodex());
await page.waitForTimeout(150);
if ((await screen()) !== 'codex') throw new Error('expected codex');
await page.keyboard.press('Escape');
await page.waitForTimeout(150);
if ((await screen()) !== 'playing') throw new Error('expected playing after codex');

// Game over, then instant restart.
await page.evaluate(() => window.__nova.endRun('SMOKE TEST — SNIPER FIRE'));
await page.waitForTimeout(150);
if ((await screen()) !== 'gameover') throw new Error('expected gameover');
const finalScore = await page.evaluate(() => window.__nova.state.score);
console.log('game over ok, final score =', finalScore);
await page.keyboard.press('KeyR');
await page.waitForTimeout(200);
if ((await screen()) !== 'playing') throw new Error('expected playing after R restart');

await browser.close();
server.close();

if (errors.length > 0) {
  console.error('JS ERRORS:', errors.join('\n'));
  process.exit(1);
}
console.log('SMOKE OK — zero JS errors, all screens reached');
