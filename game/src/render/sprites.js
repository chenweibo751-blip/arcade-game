// render/sprites.js — hand-painted sprite assets (v5). The v4 vector shapes
// are still the fallback: every draw call uses the sprite only when its
// image has actually loaded, so the game never depends on assets loading.
// window.__spritesReady flips true once every image has settled (loaded
// or failed), so the screenshot script can wait for the real art.
const FILES = {
  drifter: 'assets/sprites/drifter.png',
  dasher: 'assets/sprites/dasher.png',
  weaver: 'assets/sprites/weaver.png',
  sniper: 'assets/sprites/sniper.png',
  minelayer: 'assets/sprites/minelayer.png',
  dreadnought: 'assets/sprites/dreadnought.png',
  ship: 'assets/sprites/ship.png',
  background: 'assets/background.jpg',
};

const images = {};
let settled = 0;
const total = Object.keys(FILES).length;

function settle() {
  settled++;
  if (settled >= total && typeof window !== 'undefined') {
    window.__spritesReady = true;
  }
}

for (const [name, src] of Object.entries(FILES)) {
  const im = new Image();
  im.onload = settle;
  im.onerror = settle;
  im.src = src;
  images[name] = im;
}

export const sprites = {
  get ready() {
    return settled >= total;
  },
  // Returns the image only when it is fully loaded; null means "draw the
  // old vector art instead".
  img(name) {
    const im = images[name];
    return im && im.complete && im.naturalWidth > 0 ? im : null;
  },
};
