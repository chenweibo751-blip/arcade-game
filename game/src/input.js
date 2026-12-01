// NOVA RUSH — keyboard and mouse state. The game reads this, never the
// DOM events directly, so movement, aiming and firing stay testable.
'use strict';

function NovaInput(canvas) {
  const keys = {};
  const mouse = { x: 0, y: 0, down: false };

  function keyOf(e) {
    return (e.key || '').toLowerCase();
  }

  window.addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if (!keys[k]) edges.add(k);
    keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
    mouse.down = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) mouse.down = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function axis() {
    let x = 0;
    let y = 0;
    if (keys['a'] || keys['arrowleft']) x -= 1;
    if (keys['d'] || keys['arrowright']) x += 1;
    if (keys['w'] || keys['arrowup']) y -= 1;
    if (keys['s'] || keys['arrowdown']) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  function pressed(key) {
    return !!keys[key.toLowerCase()];
  }

  // One-shot edge triggers, queued on keydown so a quick press is never
  // missed when it lands between two animation frames.
  const edges = new Set();
  function justPressed(key) {
    const k = key.toLowerCase();
    const hit = edges.has(k);
    edges.delete(k);
    return hit;
  }

  function clearEdges() {
    edges.clear();
  }

  return {
    keys,
    mouse,
    axis,
    pressed,
    justPressed,
    clearEdges,
    firing() { return mouse.down || pressed(' '); },
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaInput };
