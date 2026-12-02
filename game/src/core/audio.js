// core/audio.js — tiny WebAudio synth. No files, no network.
// Every sound is a few oscillators; the context starts on first gesture.
let ctx = null;
let enabled = true;

export function setAudioEnabled(on) {
  enabled = on;
}

function ac() {
  if (!enabled) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch (e) {
    return null;
  }
}

function tone(freq, dur, type, gain, slideTo) {
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.05, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch (e) {
    // Sound is garnish; a failure never breaks the game.
  }
}

export const sfx = {
  shoot() {
    tone(720, 0.07, 'square', 0.03, 320);
  },
  hit() {
    tone(180, 0.08, 'sawtooth', 0.05, 90);
  },
  explode() {
    tone(120, 0.3, 'sawtooth', 0.08, 40);
    tone(60, 0.4, 'triangle', 0.07, 30);
  },
  pickup() {
    tone(880, 0.09, 'sine', 0.05, 1320);
  },
  vent() {
    tone(300, 0.35, 'sawtooth', 0.05, 60);
  },
  storm() {
    tone(90, 0.6, 'sawtooth', 0.07, 180);
  },
  warn() {
    tone(440, 0.12, 'square', 0.04, 440);
    tone(440, 0.12, 'square', 0.04, 440);
  },
  ui() {
    tone(520, 0.06, 'sine', 0.04, 780);
  },
  over() {
    tone(220, 0.8, 'sawtooth', 0.07, 55);
  },
};
