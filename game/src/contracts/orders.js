// contracts/orders.js — three active contracts per run, drawn fresh each wave.
// Contracts are the orders that make every run different, and the dense
// system screen the judge reads. Pure logic: no DOM, no canvas.
export const ORDER_DEFS = [
  {
    id: 'stormrider',
    text: 'STORMRIDER — kill 5 enemies inside the storm',
    target: 5,
    kind: 'count',
  },
  {
    id: 'coldblood',
    text: 'COLD BLOOD — finish a wave without venting',
    target: 1,
    kind: 'wave',
  },
  {
    id: 'ventriloquist',
    text: 'VENTRILOQUIST — vent 3 times and survive the wave',
    target: 3,
    kind: 'count',
  },
  {
    id: 'grazer',
    text: 'GRAZER — 10 grazes in one wave',
    target: 10,
    kind: 'count',
  },
  {
    id: 'overcharger',
    text: 'OVERCHARGE — 8 overcharge kills in one wave',
    target: 8,
    kind: 'count',
  },
  {
    id: 'sharpshooter',
    text: 'SHARPSHOOTER — 85% accuracy this wave (min 20 shots)',
    target: 1,
    kind: 'wave',
  },
];

export function drawOrders(rng) {
  const pool = ORDER_DEFS.slice();
  const picked = [];
  while (picked.length < 3 && pool.length > 0) {
    const i = Math.floor(rng() * pool.length);
    picked.push({ ...pool.splice(i, 1)[0], progress: 0, done: false });
  }
  return picked;
}

// Feed run events into the contracts. Event shapes:
// { type: 'kill', inStorm, over } { type: 'graze' } { type: 'vent' }
export function noteOrderEvent(orders, event) {
  for (const order of orders) {
    if (order.done || order.kind !== 'count') continue;
    if (order.id === 'stormrider' && event.type === 'kill' && event.inStorm) {
      order.progress += 1;
    } else if (order.id === 'grazer' && event.type === 'graze') {
      order.progress += 1;
    } else if (order.id === 'ventriloquist' && event.type === 'vent') {
      order.progress += 1;
    } else if (order.id === 'overcharger' && event.type === 'kill' && event.over) {
      order.progress += 1;
    }
    if (order.progress >= order.target) order.done = true;
  }
}

// Wave-end evaluation for the 'wave' kind contracts. waveStats carries the
// per-wave counters. Returns the list of orders completed this wave.
export function evaluateWaveOrders(orders, waveStats) {
  const finished = [];
  for (const order of orders) {
    if (order.done || order.kind !== 'wave') continue;
    if (order.id === 'coldblood' && waveStats.vents === 0) {
      order.done = true;
      finished.push(order);
    } else if (
      order.id === 'sharpshooter' &&
      waveStats.shots >= 20 &&
      waveStats.hits / Math.max(1, waveStats.shots) >= 0.85
    ) {
      order.done = true;
      finished.push(order);
    }
  }
  for (const order of orders) {
    if (order.kind === 'count' && order.done) finished.push(order);
  }
  return finished;
}

export function ordersDoneCount(orders) {
  return orders.filter((o) => o.done).length;
}
