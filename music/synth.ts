// Tiny additive synth: oscillators + noise into a stereo float buffer, written as 16-bit WAV.
export const SR = 44100;

export class Mix {
  L: Float32Array;
  R: Float32Array;
  private seed = 12345;
  constructor(public seconds: number) {
    const n = Math.ceil(seconds * SR);
    this.L = new Float32Array(n);
    this.R = new Float32Array(n);
  }
  rand() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return (this.seed / 4294967296) * 2 - 1;
  }
  tone(o: {
    start: number; dur: number; freq: number | ((t: number) => number); wave?: Wave; vol?: number;
    attack?: number; release?: number; decay?: number; pan?: number; vibrato?: number; gain?: (t: number) => number;
  }) {
    const { start, dur, freq, wave = 'square', vol = 0.2, attack = 0.005, release = 0.08, decay = 0, pan = 0, vibrato = 0, gain } = o;
    const s0 = Math.floor(start * SR);
    const n = Math.floor((dur + release) * SR);
    const gl = vol * (1 - Math.max(0, pan));
    const gr = vol * (1 + Math.min(0, pan));
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const idx = s0 + i;
      if (idx < 0) continue;
      if (idx >= this.L.length) break;
      const t = i / SR;
      let env = t < attack ? t / attack : 1;
      if (decay > 0) env *= Math.exp(-t * decay);
      if (t > dur) env *= Math.max(0, 1 - (t - dur) / release);
      if (gain) env *= gain(start + t);
      let f = typeof freq === 'function' ? freq(t) : freq;
      if (vibrato) f *= 1 + vibrato * Math.sin(2 * Math.PI * 5.5 * t);
      phase += f / SR;
      const v = WAVES[wave](phase) * env;
      this.L[idx] += v * gl;
      this.R[idx] += v * gr;
    }
  }
  noise(o: { start: number; dur: number; vol?: number; decay?: number; lowpass?: number | ((u: number) => number); pan?: number; swell?: boolean; gain?: (t: number) => number }) {
    const { start, dur, vol = 0.2, decay = 20, lowpass = 0.5, pan = 0, swell = false, gain } = o;
    const s0 = Math.floor(start * SR);
    const n = Math.floor(dur * SR);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const idx = s0 + i;
      if (idx < 0) continue;
      if (idx >= this.L.length) break;
      const t = i / SR;
      const env = (swell ? Math.sin((Math.PI * t) / dur) : Math.exp(-t * decay)) * (gain ? gain(start + t) : 1);
      const a = typeof lowpass === 'function' ? lowpass(t / dur) : lowpass;
      y += a * (this.rand() - y);
      const v = y * env * vol;
      this.L[idx] += v * (1 - Math.max(0, pan));
      this.R[idx] += v * (1 + Math.min(0, pan));
    }
  }
  toWav(): Buffer {
    const n = this.L.length;
    let peak = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const fade = Math.min(1, t / 0.02, (this.seconds - t) / 0.8);
      this.L[i] *= Math.max(0, fade);
      this.R[i] *= Math.max(0, fade);
      peak = Math.max(peak, Math.abs(this.L[i]), Math.abs(this.R[i]));
    }
    const g = peak > 0 ? 0.89 / peak : 1;
    const buf = Buffer.alloc(44 + n * 4);
    buf.write('RIFF', 0);
    buf.writeUInt32LE(36 + n * 4, 4);
    buf.write('WAVE', 8);
    buf.write('fmt ', 12);
    buf.writeUInt32LE(16, 16);
    buf.writeUInt16LE(1, 20);
    buf.writeUInt16LE(2, 22);
    buf.writeUInt32LE(SR, 24);
    buf.writeUInt32LE(SR * 4, 28);
    buf.writeUInt16LE(4, 32);
    buf.writeUInt16LE(16, 34);
    buf.write('data', 36);
    buf.writeUInt32LE(n * 4, 40);
    const c = (v: number) => Math.round(Math.max(-1, Math.min(1, v * g)) * 32767);
    for (let i = 0; i < n; i++) {
      buf.writeInt16LE(c(this.L[i]), 44 + i * 4);
      buf.writeInt16LE(c(this.R[i]), 46 + i * 4);
    }
    return buf;
  }
}

export type Wave = 'sine' | 'tri' | 'square' | 'pulse' | 'saw' | 'bell';
const WAVES: Record<Wave, (p: number) => number> = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  tri: (p) => 1 - 4 * Math.abs((p % 1) - 0.5),
  square: (p) => ((p % 1) < 0.5 ? 1 : -1),
  pulse: (p) => ((p % 1) < 0.25 ? 1 : -1),
  saw: (p) => 2 * (p % 1) - 1,
  bell: (p) => Math.sin(2 * Math.PI * p) * 0.7 + Math.sin(2 * Math.PI * p * 2.76) * 0.2 + Math.sin(2 * Math.PI * p * 5.4) * 0.1,
};

export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
