export class CurlingAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.slideNode = null;
    this.slideGain = null;
    this.noiseBuffer = null;
    this.lastSwishAt = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.5);
    this.setupSlideLoop();
  }

  createNoiseBuffer(ctx, durationSec) {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.4;
    }
    return buffer;
  }

  setupSlideLoop() {
    if (!this.ctx || !this.noiseBuffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start();

    this.slideNode = filter;
    this.slideGain = gain;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.slideGain && this.ctx) {
      this.slideGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  updateSlideRumble(speed) {
    if (!this.ctx || !this.slideGain || !this.slideNode) return;
    const now = this.ctx.currentTime;
    if (this.muted || speed < 10) {
      this.slideGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }
    const norm = Math.min(1, speed / 560);
    this.slideNode.frequency.setTargetAtTime(220 + norm * 480, now, 0.05);
    this.slideGain.gain.setTargetAtTime(0.025 + norm * 0.065, now, 0.05);
  }

  playRelease(weightPct) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600 + weightPct * 8, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.25);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.3);
  }

  playSweepSwish(intensity = 0.7) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSwishAt < 0.085) return;
    this.lastSwishAt = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1350 + Math.random() * 450, now);

    const gain = this.ctx.createGain();
    const peak = Math.min(0.11, 0.03 + intensity * 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.028);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.6, 0.09);
  }

  playGraniteClack(impactSpeed) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const power = Math.max(0.15, Math.min(1, impactSpeed / 360));

    // Primary ceramic/granite ping
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(1380 + Math.random() * 90, now);
    osc1.frequency.exponentialRampToValueAtTime(640, now + 0.075);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(2940 + Math.random() * 140, now);
    osc2.frequency.exponentialRampToValueAtTime(1920, now + 0.045);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28 * power, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.15);
    osc2.stop(now + 0.09);

    // Subtle stone body click
    if (this.noiseBuffer) {
      const click = this.ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.18 * power, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      click.connect(bp);
      bp.connect(cg);
      cg.connect(this.ctx.destination);
      click.start(now, Math.random() * 0.4, 0.04);
    }
  }

  playHogChime() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.exponentialRampToValueAtTime(988, now + 0.09);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playEndChord(scored) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = scored ? [261.63, 329.63, 392.0, 523.25] : [220, 261.63, 329.63];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      const start = now + idx * 0.06;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }
}
