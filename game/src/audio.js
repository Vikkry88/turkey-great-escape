// audio.js — synthesized Thanksgiving sounds, no audio files.
// WebAudio oscillators and noise only: gobbles, wing flaps, corn chirps,
// the farmer's shout, oven sizzle and the escape fanfare. Created lazily on
// the first user gesture so browsers never block it.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._sizzleNodes = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  _tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _noise(dur, vol, filterFreq, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  // The turkey's signature: three quick descending gobble bursts.
  gobble() {
    this._tone(340, 0.09, 'sawtooth', 0.22, 180);
    this._tone(300, 0.09, 'sawtooth', 0.2, 160, 0.1);
    this._tone(260, 0.14, 'sawtooth', 0.22, 130, 0.2);
  }

  flap() { this._noise(0.16, 0.25, 900); }

  // Bright two-note chirp when a corn cob is eaten.
  pickup(golden = false) {
    this._tone(golden ? 880 : 660, 0.1, 'sine', 0.25, null);
    this._tone(golden ? 1320 : 990, 0.16, 'sine', 0.25, null, 0.07);
  }

  // A dull thud plus a low buzz when the turkey smacks into something.
  hit() {
    this._tone(140, 0.22, 'square', 0.3, 60);
    this._noise(0.18, 0.3, 500);
  }

  // The farmer spots the turkey: a sharp shout and a rising alarm.
  spotted() {
    this._tone(220, 0.16, 'sawtooth', 0.25, 440);
    this._tone(440, 0.2, 'sawtooth', 0.2, 660, 0.14);
  }

  // Caught: a descending slide whistle of defeat.
  caught() {
    this._tone(520, 0.5, 'sawtooth', 0.25, 110);
    this._noise(0.3, 0.2, 400, 0.1);
  }

  // Escaped: a little major-key fanfare.
  escaped() {
    [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.22, 'triangle', 0.28, null, i * 0.12));
  }

  // Looping oven sizzle while the kitchen stage is on screen.
  startSizzle() {
    if (!this.ctx || this._sizzleNodes || this.muted) return;
    const len = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 5200;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    this._sizzleNodes = { src, gain };
  }

  stopSizzle() {
    if (!this._sizzleNodes) return;
    try { this._sizzleNodes.src.stop(); } catch { /* already stopped */ }
    this._sizzleNodes = null;
  }
}
