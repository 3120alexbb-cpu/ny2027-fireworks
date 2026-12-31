export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  unlock() {
    if (this.muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.#createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted) this.unlock();
    return this.muted;
  }

  playLaunch() {
    if (!this.#ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200 + Math.random() * 55, now);
    osc.frequency.exponentialRampToValueAtTime(680 + Math.random() * 140, now + 0.26);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  playBurst(intensity = 1) {
    if (!this.#ready() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620 + Math.random() * 640, now);
    filter.Q.setValueAtTime(0.85, now);

    const gain = this.ctx.createGain();
    const peak = Math.min(0.14 * intensity, 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.44 + intensity * 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.68);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    subGain.gain.setValueAtTime(0.095 * intensity, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    sub.connect(subGain);
    subGain.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.32);
  }

  playCrackle() {
    if (!this.#ready() || !this.noiseBuffer) return;
    const base = this.ctx.currentTime;
    for (let i = 0; i < 4; i += 1) {
      const start = base + 0.08 + i * 0.055 + Math.random() * 0.03;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1900 + Math.random() * 1200, start);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.09);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(start);
      src.stop(start + 0.11);
    }
  }

  playChime(scaleType = 'open') {
    if (!this.#ready()) return;
    const patterns = {
      open: [523.25, 587.33, 659.25, 783.99, 1046.5],
      midnight: [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98],
      fortune: [587.33, 783.99, 880.0, 1174.66],
      lantern: [440.0, 523.25, 659.25, 783.99],
    };
    const notes = patterns[scaleType] || patterns.open;
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.1;
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      harm.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.05, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.9);

      osc.connect(gain);
      harm.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      harm.start(start);
      osc.stop(start + 0.95);
      harm.stop(start + 0.95);
    });
  }

  #ready() {
    if (this.muted || !this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === 'running';
  }

  #createNoiseBuffer(ctx) {
    const length = Math.floor(ctx.sampleRate * 0.7);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 1.8);
    }
    return buffer;
  }
}
