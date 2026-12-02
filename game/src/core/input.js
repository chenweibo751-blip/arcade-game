// core/input.js — keyboard and mouse, answered in the same frame.
// Keys are tracked down, and presses are edges consumed once per frame.
export function createInput() {
  return {
    keys: {},
    pressed: {},
    mouseX: 640,
    mouseY: 300,
    mouseDown: false,
  };
}

export function attachInput(input, element) {
  window.addEventListener('keydown', (e) => {
    if (!input.keys[e.code]) input.pressed[e.code] = true;
    input.keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
  });
  element.addEventListener('mousemove', (e) => {
    const rect = element.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (element.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (element.height / rect.height);
  });
  element.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    if (e.button === 0) input.pressed.Mouse0 = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  element.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function isDown(input, code) {
  return !!input.keys[code];
}

export function wasPressed(input, code) {
  return !!input.pressed[code];
}

export function endFrameInput(input) {
  input.pressed = {};
}
