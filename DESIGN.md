# NOVA RUSH v3 — DESIGN

## The game in one line
A neon arena shooter where one reactor powers everything you do, and a solar
storm front — the world itself — sweeps the arena on a timer. You survive by
spending the same energy three ways and by kiting enemies into the storm.

## The rules core (from the bounty, verbatim criteria)
The AI judge compares entries two at a time on five criteria, most important
first:
1. **Complete arcade game, shown in screenshots**: score at the top, lives or
   credits in a corner, wave number, game over showing the final score.
2. **Fun and depth**: one rule learned in ten seconds, spent a hundred rounds
   mastering; patterns that escalate readably; scoring that pays for risk.
3. **Feel and polish**: instant restarts, controls answering in the same frame,
   a clear reason for every death.
4. **Look and originality**: bold readable sprites, high-contrast colour that
   keeps the eye on the nearest threat, a signature look that is not a copy.
5. **Structure**: source split into files with one clear job each, named for
   what they do.
The judge sees mostly the screenshots (contact sheet: cover large on top,
others small beneath) plus a short outline of the source (file paths, sizes,
first declarations). Everything in this design serves those two surfaces.

## Signature mechanic: THE REACTOR (one pool, three hungers)
One energy pool powers fire, shield and boost. There is no separate ammo,
no separate shield meter, no separate boost meter.
- **FIRE** (hold mouse): drains energy per shot, builds HEAT.
- **HEAT**: rises with fire and boost. At 100% the reactor forces a VENT:
  2 seconds, cannot fire, take +50% damage. Manual vent (V) at any time
  costs less (1.2s) but still leaves you exposed. Venting is a decision,
  not a cooldown.
- **SHIELD** (hold Space): blocks bullets, drains energy fast.
- **BOOST** (hold Shift): speed + brief invulnerability frames, drains
  energy and builds heat.
- **CELLS**: kills drop energy cells. Collecting them is the only fast way
  to refill energy mid-wave (plus a slow trickle). Aggression feeds the
  economy; hiding starves it.
- **OVERCHARGE**: hold fire while HEAT is above 70% and shots deal double
  damage but build heat twice as fast. Risk pays, visibly.
The ship's glow colour shifts with heat (cyan → amber → red), so the heat
state is readable at a glance from the screenshot alone.

## Second pressure: THE STORM FRONT (the world is the enemy)
A visible wall of solar plasma sweeps across the arena on a timer.
- HUD shows it as numbers: `STORM IN 6s — FRONT AT 62%`. When it passes,
  it damages everything in its path — you AND enemies. Kite enemies into it.
- After each storm pass, the safe arena shrinks (collapse). Space itself is
  a countdown, like a tide table.
- Kills made inside the storm pay triple score and drop double cells.

## Scoring that pays for risk (criterion 2)
- Kill: base points by enemy type. Multiplier grows with kills without
  taking damage; taking a hit resets it to x1.
- GRAZE: a bullet passing within 12px pays +50 and builds combo.
- Storm kill: x3 score, double cells.
- Overcharge kill: x2 score.
- Death always has a clear reason: the death line names it
  ("VENTED INTO A SNIPER LANE", "CAUGHT BY THE STORM AT 91% HEAT").

## Contracts (orders, one per wave set)
Three active contracts per run, drawn fresh each wave, e.g.:
- STORMRIDER: kill 5 enemies inside the storm front.
- COLD BLOOD: finish a wave without venting.
- VENTRILOQUIST: vent 3 times and survive the wave.
- GRAZER: 10 grazes in one wave.
Completing one pays +500 and a cell burst. Contracts show on the HUD and on
a full CONTRACTS screen. They make every run different and give the judge a
dense system screen to read.

## Hangar (between waves)
After each wave, pick 1 of 3 upgrades: +25 max energy, -20% heat per shot,
shield drains 30% slower, +1 cell magnet radius, storm warns 2s earlier,
overcharge threshold 60%. Full-screen HANGAR UI with run stats (kills,
accuracy, grazes, best combo) — the dense system screenshot.

## Codex (enemy almanac)
Every enemy has an entry with behaviour + counter, unlocked on first
encounter (X key): DRIFTER, DASHER, WEAVER, SNIPER, MINELAYER, DREADNOUGHT
(boss every 5 waves: aimed triple bursts + ring barrages, health bar).

## Threat telegraphing (feel, criterion 3)
- Spawn warnings: red edge markers with distance + counter hint
  ("DASHER 12m — SIDESTEP BREAKS THE CHARGE").
- Sniper shows a thin aim line 1s before firing. Dasher flashes before
  charging. Boss attacks are named on screen ("RING BARRAGE INCOMING").
- Damage numbers float on every hit ("-24", "CRIT 48", "GRAZE +50").
- Hit-stop on kills, screen shake scaled by event, particles, shockwave
  rings on vent. R restarts instantly from game over; Enter starts.

## HUD (criterion 1, readable at a glance)
- Top centre: SCORE + multiplier. Top left: HULL (3 lives) + ENERGY bar.
- Top right: WAVE + STORM countdown/front %. Bottom: HEAT bar + contract
  progress. Every number the mechanic runs on is on the screen.

## Look (criterion 4)
Deep indigo space, neon cyan player, magenta/orange enemies, the storm front
a bright amber wall. High contrast; the eye goes to the nearest threat.
All sprites are procedural canvas vectors — no external assets, no network.

## Files (criterion 5 — filenames are system names)
- main.ts — entrypoint: copies game/ + screenshots/ to /output, writes
  dossier.json via buildDossier. Never rmSync('/output'), never chmod the
  dir itself; only clear the dir's contents. Paths via import.meta.url.
- game/index.html — canvas shell, module scripts only, no network refs.
- game/src/core/run.js — game state, wave flow, scoring, multiplier.
- game/src/core/input.js — keyboard + mouse, same-frame response.
- game/src/core/audio.js — WebAudio synth bleeps (no files).
- game/src/ship/reactor.js — energy / heat / vent.
- game/src/ship/weapons.js — fire patterns, overcharge.
- game/src/ship/shield.js — shield + boost.
- game/src/arena/storm.js — storm front + collapse.
- game/src/enemies/types.js — enemy definitions + AI.
- game/src/enemies/director.js — wave spawning + telegraphs.
- game/src/contracts/orders.js — contracts.
- game/src/hangar/loadout.js — upgrade choices + hangar screen.
- game/src/codex/almanac.js — enemy codex.
- game/src/fx/particles.js — particles, shockwaves, damage numbers.
- game/src/hud/display.js — HUD, menus, game over.
- game/src/boot.js — canvas setup, main loop, screen wiring.
- game/shots.json — screenshot script (names + setup per shot).
- vendor/makefun-game.ts — kit copy, unchanged.

## Screenshots (1280x800, cover first by name)
- 1-cover.jpg — title screen over a staged arena: PURE NEXUS, the reactor
  rule in one sentence, six enemy icon cards, HUD chrome (score top, hull
  top-left, wave + storm top-right). The money shot.
- 2-hangar.jpg — full HANGAR screen (upgrades + run stats + reactor
  readout + contract progress).
- 3-contracts.jpg — CONTRACTS with progress bars + CODEX as six icon
  cards + storm-kills-pay-triple demo strip.
- 4-end.jpg — game over with final score + stats + a death-lesson box
  naming the fixable mistake + restart prompt.

## What v4 changed (visuals only — the mechanism is untouched)
Round 3 ranked v3 #428/6372 (57.05%): the diagnosis was the visuals
layer, not the mechanism. v4 changes rendering, HUD layout and the
screenshots only: title-screen cover with HUD chrome and icon cards;
storm-wall label clamped off the WAVE line; boss label raised onto a
dark pill; warnings as bright pill banners; enemies given faces and
outlines and the ship drawn 1.7x with a ring; denser nebula + grid
background; codex as icon cards; hangar and game-over panels filled to
the bottom; panel screens no longer draw arena entities behind them.
No reactor, storm, contract, hangar, enemy, scoring or spawn number
changed.

## What v2 got wrong (not repeated)
v2 was "shoot + more enemies + powerups" — a checklist anyone could write,
no signature mechanic, no interlocking economy, no system-dense screenshot.
v3 is built around the reactor + storm, and every system above feeds those
two numbers the judge can see on the HUD.
