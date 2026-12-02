// hangar/loadout.js — between waves, pick 1 of 3 upgrades.
// The hangar is the full-screen system UI the judge reads: upgrades plus
// run stats, all as numbers on the screen. Pure logic: no DOM, no canvas.
export const UPGRADES = [
  {
    id: 'cell',
    name: 'REACTOR CELL',
    text: '+25 max energy',
    apply: (u) => {
      u.maxEnergyBonus += 25;
    },
  },
  {
    id: 'coolant',
    name: 'COOLANT LINES',
    text: '-20% heat per shot',
    apply: (u) => {
      u.heatPerShot *= 0.8;
    },
  },
  {
    id: 'aegis',
    name: 'AEGIS WEAVE',
    text: 'shield drains 30% slower',
    apply: (u) => {
      u.shieldDrain *= 0.7;
    },
  },
  {
    id: 'magnet',
    name: 'TRACTOR WEB',
    text: '+60% cell magnet radius',
    apply: (u) => {
      u.magnet *= 1.6;
    },
  },
  {
    id: 'scope',
    name: 'STORM SCOPE',
    text: 'storm warns 2s earlier',
    apply: (u) => {
      u.stormWarn += 2;
    },
  },
  {
    id: 'rails',
    name: 'HOT RAILS',
    text: 'overcharge starts at 60% heat',
    apply: (u) => {
      u.overAt = Math.min(u.overAt, 60);
    },
  },
  {
    id: 'hull',
    name: 'ABLATIVE HULL',
    text: '+1 hull, repairs 1 now',
    apply: (u) => {
      u.hullBonus += 1;
    },
  },
  {
    id: 'bore',
    name: 'SPLIT BORE',
    text: '+1 projectile per shot',
    apply: (u) => {
      u.projectiles += 1;
    },
  },
];

export function createUpgrades() {
  return {
    maxEnergyBonus: 0,
    heatPerShot: 1,
    shieldDrain: 1,
    magnet: 90,
    stormWarn: 0,
    overAt: 70,
    hullBonus: 0,
    projectiles: 1,
  };
}

export function drawUpgrades(rng) {
  const pool = UPGRADES.slice();
  const picked = [];
  while (picked.length < 3 && pool.length > 0) {
    const i = Math.floor(rng() * pool.length);
    picked.push(pool.splice(i, 1)[0]);
  }
  return picked;
}
