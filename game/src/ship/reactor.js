// ship/reactor.js — the one pool that powers everything.
// Energy pays for fire, shield and boost. Fire builds heat. At 100% heat the
// reactor forces a vent: no fire, +50% damage taken. Venting early is a
// choice, not a cooldown. Pure logic: no DOM, no canvas.
export const FIRE_ENERGY = 0.9;
export const FIRE_HEAT = 2.4;
export const BOOST_DRAIN = 26;
export const BOOST_HEAT = 14;
export const SHIELD_DRAIN = 30;
export const TRICKLE = 2.2;
export const CELL_VALUE = 18;
export const VENT_FORCED_SECONDS = 2.0;
export const VENT_MANUAL_SECONDS = 1.2;

export function createReactor() {
  return {
    energy: 100,
    maxEnergy: 100,
    heat: 0,
    maxHeat: 100,
    venting: false,
    ventT: 0,
    ventTotal: 0,
  };
}

// Can the ship fire right now? Needs energy, no vent in progress, heat below max.
export function canFire(reactor) {
  return !reactor.venting && reactor.energy >= FIRE_ENERGY && reactor.heat < reactor.maxHeat;
}

// Spend the cost of one shot. Returns false when the shot cannot be paid.
export function payShot(reactor, heatScale) {
  if (!canFire(reactor)) return false;
  reactor.energy = Math.max(0, reactor.energy - FIRE_ENERGY);
  reactor.heat = Math.min(reactor.maxHeat, reactor.heat + FIRE_HEAT * heatScale);
  if (reactor.heat >= reactor.maxHeat) startVent(reactor, false);
  return true;
}

// Overcharge: shots deal double damage while heat is above the threshold,
// but build heat twice as fast. Risk pays, visibly.
export function isOvercharged(reactor, threshold) {
  return !reactor.venting && reactor.heat >= threshold;
}

export function startVent(reactor, manual) {
  if (reactor.venting) return false;
  reactor.venting = true;
  reactor.ventTotal = manual ? VENT_MANUAL_SECONDS : VENT_FORCED_SECONDS;
  reactor.ventT = reactor.ventTotal;
  return true;
}

export function updateReactor(reactor, dt) {
  reactor.energy = Math.min(reactor.maxEnergy, reactor.energy + TRICKLE * dt);
  if (reactor.venting) {
    reactor.ventT -= dt;
    reactor.heat = Math.max(0, reactor.heat - (reactor.maxHeat / reactor.ventTotal) * dt);
    if (reactor.ventT <= 0) {
      reactor.venting = false;
      reactor.ventT = 0;
      reactor.heat = 0;
    }
  } else if (reactor.heat > 0) {
    reactor.heat = Math.max(0, reactor.heat - 3.5 * dt);
  }
}

// Damage taken while venting is +50%: a clear reason for every death.
export function damageScale(reactor) {
  return reactor.venting ? 1.5 : 1.0;
}

// Heat colour: cyan -> amber -> red. The ship's glow shows the state.
export function heatColor(heat) {
  const h = Math.max(0, Math.min(100, heat)) / 100;
  if (h < 0.5) return '#37e6ff';
  if (h < 0.8) return '#ffb02e';
  return '#ff3b30';
}

export function heatLabel(heat) {
  if (heat < 50) return 'NOMINAL';
  if (heat < 80) return 'HOT';
  if (heat < 100) return 'CRITICAL';
  return 'VENTING';
}
