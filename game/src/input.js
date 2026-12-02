// NOVA RUSH — keyboard + mouse input. Tracks held keys, the mouse position
// in canvas pixels, and the fire button. Arrow keys and Space never scroll
// the page while the game has focus.
const Input = {
  keys: {},
  mouseX: 640,
  mouseY: 300,
  mouseDown: false,
  spaceDown: false,

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space') {
        this.spaceDown = true;
        e.preventDefault();
      }
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'Space') this.spaceDown = false;
    });
    window.addEventListener('blur', () => {
      this.keys = {};
      this.mouseDown = false;
      this.spaceDown = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * CFG.W;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * CFG.H;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.mouseDown = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  // -1 / 0 / +1 on each axis from WASD or arrow keys.
  axisX() {
    const l = this.keys.KeyA || this.keys.ArrowLeft;
    const r = this.keys.KeyD || this.keys.ArrowRight;
    return (r ? 1 : 0) - (l ? 1 : 0);
  },
  axisY() {
    const u = this.keys.KeyW || this.keys.ArrowUp;
    const d = this.keys.KeyS || this.keys.ArrowDown;
    return (d ? 1 : 0) - (u ? 1 : 0);
  },
  firing() {
    return this.mouseDown || this.spaceDown;
  },
  pressed(code) {
    if (this.keys[code]) {
      this.keys[code] = false;
      return true;
    }
    return false;
  },
};
