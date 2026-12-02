// NOVA RUSH — synthesized sound effects. Everything is WebAudio oscillators
// and filtered noise, so the game ships no audio files. The context is
// created lazily on the first sound (after a user gesture) and every call
// is guarded: with no audio device the game simply stays silent.
const Sound = {
  ctx: null,
  muted: false,

  ensure() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  },

  tone(freqA, freqB, dur, type, gain) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqA, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), ctx.currentTime + dur);
      g.gain.setValueAtTime(gain, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) {
      /* silent */
    }
  },

  noise(dur, gain, cutoff) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      src.connect(filter).connect(g).connect(ctx.destination);
      src.start();
    } catch (e) {
      /* silent */
    }
  },

  shoot() {
    this.tone(920, 420, 0.07, 'square', 0.05);
  },
  boom(big) {
    this.noise(big ? 0.6 : 0.3, big ? 0.5 : 0.3, big ? 900 : 1400);
    this.tone(big ? 120 : 180, 40, big ? 0.5 : 0.25, 'sine', 0.35);
  },
  hurt() {
    this.tone(170, 55, 0.28, 'sawtooth', 0.3);
    this.noise(0.2, 0.2, 700);
  },
  power() {
    this.tone(523, 523, 0.09, 'sine', 0.18);
    setTimeout(() => this.tone(659, 659, 0.09, 'sine', 0.18), 70);
    setTimeout(() => this.tone(784, 784, 0.14, 'sine', 0.18), 140);
  },
  horn() {
    this.tone(220, 220, 0.16, 'square', 0.12);
    setTimeout(() => this.tone(330, 330, 0.22, 'square', 0.12), 150);
  },
  gameOver() {
    const notes = [392, 311, 262, 196];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, f * 0.94, 0.3, 'triangle', 0.22), i * 190));
  },
  setMuted(m) {
    this.muted = m;
  },
};
