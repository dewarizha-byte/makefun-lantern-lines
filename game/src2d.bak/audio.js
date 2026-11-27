// audio.js — WebAudio, all synthesised: the engine drone tracks throttle,
// wind scales with airspeed, chimes for rings, thumps for landings. No files.

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.muted = false;
    this._engGain = null;
    this._engOsc = null;
    this._engOsc2 = null;
    this._windGain = null;
    this._windSrc = null;
  }

  ensure() {
    if (this.ctx || !this.enabled) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { this.enabled = false; return; }
    const c = this.ctx;

    // engine: two detuned saws through a lowpass, gain follows throttle
    this._engGain = c.createGain();
    this._engGain.gain.value = 0;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 420;
    this._engOsc = c.createOscillator(); this._engOsc.type = 'sawtooth'; this._engOsc.frequency.value = 55;
    this._engOsc2 = c.createOscillator(); this._engOsc2.type = 'sawtooth'; this._engOsc2.frequency.value = 57;
    this._engOsc.connect(lp); this._engOsc2.connect(lp);
    lp.connect(this._engGain); this._engGain.connect(c.destination);
    this._engOsc.start(); this._engOsc2.start();

    // wind: looped noise buffer through a bandpass, gain follows speed
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._windSrc = c.createBufferSource();
    this._windSrc.buffer = buf; this._windSrc.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
    this._windGain = c.createGain(); this._windGain.gain.value = 0;
    this._windSrc.connect(bp); bp.connect(this._windGain); this._windGain.connect(c.destination);
    this._windSrc.start();
  }

  resume() { this.ensure(); if (this.ctx?.state === 'suspended') this.ctx.resume(); }

  setMuted(m) { this.muted = m; }

  frame(throttle, speed, dt) {
    if (!this.ctx || this.muted) {
      if (this._engGain) this._engGain.gain.value = 0;
      if (this._windGain) this._windGain.gain.value = 0;
      return;
    }
    const t = this.ctx.currentTime;
    const rpm = 42 + throttle * 50;
    this._engOsc.frequency.setTargetAtTime(rpm, t, 0.1);
    this._engOsc2.frequency.setTargetAtTime(rpm * 1.02 + 1.5, t, 0.1);
    this._engGain.gain.setTargetAtTime(0.05 + throttle * 0.09, t, 0.15);
    this._windGain.gain.setTargetAtTime(Math.min(0.06, (speed / 110) * 0.06), t, 0.2);
  }

  blip(freq = 880, dur = 0.15, type = 'sine', vol = 0.2) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  chime() { this.blip(1175, 0.25, 'sine', 0.18); setTimeout(() => this.blip(1568, 0.3, 'sine', 0.15), 90); }
  thud() { this.blip(90, 0.2, 'triangle', 0.3); }
  crashSound() {
    this.blip(60, 0.6, 'sawtooth', 0.35);
    this.blip(48, 0.8, 'triangle', 0.3);
  }
  deliveryBells() { [784, 988, 1319].forEach((f, i) => setTimeout(() => this.blip(f, 0.35, 'sine', 0.16), i * 130)); }
}
