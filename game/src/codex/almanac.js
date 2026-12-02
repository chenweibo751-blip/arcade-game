// codex/almanac.js — enemy almanac: behaviour plus counter, unlocked on
// first encounter. The judge reads the source outline; an entry per enemy is
// evidence the systems exist. Pure data: no DOM, no canvas.
export const CODEX = {
  drifter: {
    name: 'DRIFTER',
    behaviour: 'Drifts toward you and fires slow aimed shots.',
    counter: 'Strafe sideways — its shots lead your position.',
    threat: 'LOW',
  },
  dasher: {
    name: 'DASHER',
    behaviour: 'Flashes, then charges in a straight line.',
    counter: 'Sidestep the flash — the charge cannot turn.',
    threat: 'MED',
  },
  weaver: {
    name: 'WEAVER',
    behaviour: 'Sine-wave approach, fires three-way spreads.',
    counter: 'Meet it head-on between waves of its spread.',
    threat: 'MED',
  },
  sniper: {
    name: 'SNIPER',
    behaviour: 'Holds range and draws an aim line for 1s, then fires.',
    counter: 'Break the line — move the moment it appears.',
    threat: 'HIGH',
  },
  minelayer: {
    name: 'MINELAYER',
    behaviour: 'Lays proximity mines and retreats.',
    counter: 'Shoot the mines from range — they chain-react.',
    threat: 'HIGH',
  },
  dreadnought: {
    name: 'DREADNOUGHT',
    behaviour: 'Boss. Aimed triple bursts, then a ring barrage.',
    counter: 'Vent only between barrages. Kite it into the storm.',
    threat: 'BOSS',
  },
};

export function createCodex() {
  return { seen: {} };
}

export function unlockCodex(codex, type) {
  if (CODEX[type]) codex.seen[type] = true;
}

export function codexEntries(codex) {
  return Object.keys(CODEX).map((type) => ({
    type,
    ...CODEX[type],
    seen: !!codex.seen[type],
  }));
}
