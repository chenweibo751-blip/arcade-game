// NOVA RUSH — sound effects synthesized with WebAudio, no audio files.
// Everything is an oscillator or filtered noise, started on user input so
// browsers allow it. M toggles mute.
'use strict';

function NovaAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.25, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    shoot() { tone(880, 0.07, 'square', 0.08, 320); },
    enemyShoot() { tone(220, 0.12, 'sawtooth', 0.06, 140); },
    explode() { noise(0.28, 0.3, 900); tone(160, 0.22, 'triangle', 0.2, 40); },
    hit() { noise(0.2, 0.3, 600); tone(90, 0.3, 'sawtooth', 0.25, 35); },
    powerup() {
      tone(523, 0.09, 'sine', 0.2);
      setTimeout(() => tone(659, 0.09, 'sine', 0.2), 70);
      setTimeout(() => tone(784, 0.14, 'sine', 0.2), 140);
    },
    waveClear() {
      tone(392, 0.12, 'triangle', 0.18);
      setTimeout(() => tone(523, 0.12, 'triangle', 0.18), 100);
      setTimeout(() => tone(659, 0.2, 'triangle', 0.18), 200);
    },
    gameOver() {
      tone(330, 0.25, 'triangle', 0.2, 220);
      setTimeout(() => tone(262, 0.25, 'triangle', 0.2, 180), 220);
      setTimeout(() => tone(196, 0.5, 'triangle', 0.2, 90), 440);
    },
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { NovaAudio };
