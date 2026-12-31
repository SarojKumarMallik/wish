/**
 * Soft, festive Indian instrumental music synthesizer (Web Audio API).
 * Composed in Raag Bhupali (C, D, E, G, A) with:
 * - Warm tanpura drone (Sa - Pa - Sa)
 * - Gentle bansuri flute melody with soft breath & vibrato
 * - Delicate sitar/santoor-like plucked chimes
 * NO firecracker sounds.
 */
const SCALE = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
};

// Celebratory Raag Bhupali melodic phrases [note, durationSec]
const PHRASES = [
  [
    ['C4', 1.1], ['D4', 0.7], ['E4', 1.2], ['G4', 1.6],
    ['E4', 0.8], ['G4', 0.9], ['A4', 1.5], ['G4', 1.8],
  ],
  [
    ['E4', 0.9], ['G4', 0.8], ['A4', 1.2], ['C5', 1.8],
    ['A4', 0.8], ['G4', 0.9], ['E4', 1.3], ['D4', 1.6],
  ],
  [
    ['G4', 1.0], ['A4', 0.8], ['C5', 1.2], ['D5', 1.6],
    ['C5', 0.9], ['A4', 0.9], ['G4', 1.4], ['E4', 1.8],
  ],
  [
    ['E4', 1.0], ['D4', 0.8], ['C4', 1.4], ['E4', 1.0],
    ['D4', 0.9], ['G4', 1.4], ['E4', 1.1], ['C4', 2.2],
  ],
];

export class IndianMusicEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.droneNodes = [];
    this.timer = null;
    this.playing = false;
    this.phraseIdx = 0;
    this.noteIdx = 0;
  }

  ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;

    // Gentle convolution reverb for temple/hall warmth
    this.reverb = this.createReverb(2.6, 2.2);
    const wet = this.ctx.createGain();
    wet.gain.value = 0.36;
    const dry = this.ctx.createGain();
    dry.gain.value = 0.78;

    this.master.connect(dry);
    this.master.connect(this.reverb);
    this.reverb.connect(wet);
    dry.connect(this.ctx.destination);
    wet.connect(this.ctx.destination);
  }

  createReverb(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = impulse;
    return conv;
  }

  startDrone() {
    if (this.droneNodes.length) return;
    const now = this.ctx.currentTime;
    const freqs = [130.81, 196.0, 261.63]; // Sa (C3), Pa (G3), Sa (C4)
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = idx === 0 ? 340 : 620;

      // Slow breathing shimmer on drone
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.12 + idx * 0.05;
      lfoGain.gain.value = idx === 0 ? 0.025 : 0.015;

      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.09 : idx === 1 ? 0.05 : 0.04;

      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.master);

      osc.start(now);
      lfo.start(now);
      this.droneNodes.push(osc, lfo);
    });
  }

  playFluteNote(freq, duration) {
    if (!this.ctx || !this.playing) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.992, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.09);

    // Subtle harmonic warmth (2nd partial)
    const harm = this.ctx.createOscillator();
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, now);
    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.08;

    // Gentle vibrato
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    vib.frequency.value = 4.6;
    vibGain.gain.value = freq * 0.0045;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.16, now + Math.min(0.18, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.09, now + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.18);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;

    osc.connect(filter);
    harm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(this.master);

    osc.start(now);
    harm.start(now);
    vib.start(now);

    const stopAt = now + duration + 0.25;
    osc.stop(stopAt);
    harm.stop(stopAt);
    vib.stop(stopAt);
  }

  playPluck(freq) {
    if (!this.ctx || !this.playing) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 1.1);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.master);

    osc.start(now);
    osc.stop(now + 1.5);
  }

  scheduleNext() {
    if (!this.playing) return;
    const phrase = PHRASES[this.phraseIdx % PHRASES.length];
    const [noteName, dur] = phrase[this.noteIdx];
    const freq = SCALE[noteName];

    if (freq) {
      this.playFluteNote(freq, dur);
      // Soft santoor/sitar accompaniment on downbeats
      if (this.noteIdx === 0 || this.noteIdx === 3 || this.noteIdx === 6) {
        this.playPluck(freq * (this.noteIdx === 0 ? 0.5 : 1));
      }
    }

    this.noteIdx++;
    if (this.noteIdx >= phrase.length) {
      this.noteIdx = 0;
      this.phraseIdx++;
    }

    this.timer = setTimeout(() => this.scheduleNext(), dur * 1000 * 0.92);
  }

  start() {
    this.ensureContext();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.playing) return true;
    this.playing = true;
    this.startDrone();

    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.linearRampToValueAtTime(0.55, now + 1.2);

    this.scheduleNext();
    return true;
  }

  stop() {
    this.playing = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.5);
    }
  }

  destroy() {
    this.stop();
    this.droneNodes.forEach((n) => {
      try { n.stop(); } catch {}
    });
    this.droneNodes = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
