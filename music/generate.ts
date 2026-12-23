// Story-driven soundtrack: one recurring melody re-arranged per scene mood, crossfaded between
// scenes, plus sound effects cued from the story beats.
// Usage: tsx music/generate.ts [stories/<name>/story.json] [out.wav]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Mood, SfxId, Story } from '../src/engine/schema';
import { normalize } from '../src/engine/story';
import { loadStory } from '../scripts/validate';
import { Mix, Wave, mtof } from './synth';

type MoodSpec = {
  bpm: number; minor: boolean; lead: Wave; root: number; rhythm: 'eighth' | 'quarter' | 'arp';
  bass: 'oompah' | 'eighths' | 'pad'; drums: 'none' | 'light' | 'march' | 'rock'; pad: boolean; echo: boolean; vol: number;
};
const MOODS: Record<Mood, MoodSpec> = {
  playful: { bpm: 132, minor: false, lead: 'pulse', root: 72, rhythm: 'eighth', bass: 'oompah', drums: 'light', pad: false, echo: false, vol: 1 },
  happy: { bpm: 116, minor: false, lead: 'pulse', root: 72, rhythm: 'eighth', bass: 'oompah', drums: 'light', pad: false, echo: false, vol: 0.9 },
  sad: { bpm: 70, minor: true, lead: 'sine', root: 72, rhythm: 'quarter', bass: 'pad', drums: 'none', pad: true, echo: true, vol: 0.8 },
  determined: { bpm: 120, minor: true, lead: 'square', root: 72, rhythm: 'eighth', bass: 'eighths', drums: 'march', pad: false, echo: false, vol: 1 },
  chase: { bpm: 156, minor: true, lead: 'square', root: 72, rhythm: 'eighth', bass: 'eighths', drums: 'rock', pad: false, echo: false, vol: 1 },
  thrill: { bpm: 168, minor: true, lead: 'saw', root: 72, rhythm: 'arp', bass: 'eighths', drums: 'rock', pad: true, echo: false, vol: 1 },
  triumphant: { bpm: 120, minor: false, lead: 'saw', root: 72, rhythm: 'eighth', bass: 'oompah', drums: 'march', pad: true, echo: false, vol: 1 },
  warm: { bpm: 92, minor: false, lead: 'tri', root: 72, rhythm: 'quarter', bass: 'pad', drums: 'none', pad: true, echo: true, vol: 0.85 },
  lullaby: { bpm: 80, minor: false, lead: 'bell', root: 84, rhythm: 'quarter', bass: 'pad', drums: 'none', pad: true, echo: true, vol: 0.75 },
};

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const deg = (d: number, minor: boolean) => {
  const s = minor ? MINOR : MAJOR;
  const o = Math.floor(d / 7);
  return s[((d % 7) + 7) % 7] + 12 * o;
};
// The leitmotif (scale degrees, 8 eighths per bar) over I - V - vi - IV.
const MELODY = [
  [2, 4, 7, 4, 2, 4, 2, 0],
  [1, 4, 6, 4, 1, 4, 3, 1],
  [5, 7, 9, 7, 5, 7, 6, 5],
  [3, 5, 7, 9, 8, 7, 5, 4],
];
const CHORDS = [0, 4, 5, 3];

const sceneMusic = (mx: Mix, start: number, dur: number, mood: Mood, intensity: number) => {
  const m = MOODS[mood];
  const beat = 60 / m.bpm;
  const eighth = beat / 2;
  const bar = beat * 4;
  const end = start + dur;
  const fadeOut = 0.4;
  const gain = (t: number) => Math.max(0, Math.min(1, (t - start) / 0.12, (end + fadeOut - t) / fadeOut));
  const iv = 0.6 + 0.2 * intensity;
  const V = m.vol * iv;
  const bars = Math.ceil(dur / bar);
  for (let b = 0; b < bars; b++) {
    const t0 = start + b * bar;
    if (t0 >= end) break;
    const phrase = b % 4;
    const chordDeg = CHORDS[phrase];
    const notes = MELODY[phrase];
    // Lead
    if (m.rhythm === 'arp') {
      const tones = [0, 2, 4, 7, 4, 2];
      for (let k = 0; k < 16; k++) {
        const st = t0 + k * (beat / 4);
        if (st >= end) break;
        const midi = m.root - 12 + deg(chordDeg + tones[k % tones.length], m.minor);
        mx.tone({ start: st, dur: beat / 4 * 0.8, freq: mtof(midi), wave: m.lead, vol: 0.05 * V, pan: k % 2 ? 0.3 : -0.3, gain });
      }
      // melody on top, quarter notes
      for (let k = 0; k < 4; k++) {
        const st = t0 + k * beat;
        if (st >= end) break;
        mx.tone({ start: st, dur: beat * 0.9, freq: mtof(m.root + deg(notes[k * 2], m.minor)), wave: 'square', vol: 0.06 * V, vibrato: 0.006, gain });
      }
    } else {
      const step = m.rhythm === 'eighth' ? 1 : 2;
      for (let k = 0; k < 8; k += step) {
        const st = t0 + k * eighth;
        if (st >= end) break;
        const len = eighth * step * (m.rhythm === 'quarter' ? 0.95 : 0.78);
        const f = mtof(m.root + deg(notes[k], m.minor));
        const isBell = m.lead === 'bell';
        mx.tone({ start: st, dur: len, freq: f, wave: m.lead, vol: (isBell ? 0.14 : 0.08) * V, vibrato: m.lead === 'pulse' ? 0.006 : 0.004, pan: -0.15, decay: isBell ? 2.5 : 0, release: isBell ? 0.6 : 0.08, gain });
        if (m.lead === 'saw') mx.tone({ start: st, dur: len, freq: f / 2, wave: 'square', vol: 0.03 * V, gain });
        if (m.echo) mx.tone({ start: st + beat * 0.75, dur: len, freq: f, wave: isBell ? 'bell' : 'sine', vol: 0.03 * V, pan: 0.4, decay: isBell ? 2.5 : 0, release: 0.3, gain });
      }
    }
    // Bass
    const rootMidi = 48 + deg(chordDeg, m.minor) - (chordDeg >= 4 ? 12 : 0);
    const fifth = rootMidi + 7;
    if (m.bass === 'oompah') {
      for (let k = 0; k < 4; k++) {
        const st = t0 + k * beat;
        if (st >= end) break;
        mx.tone({ start: st, dur: beat * 0.45, freq: mtof(k % 2 ? fifth : rootMidi), wave: 'tri', vol: 0.26 * V, gain });
        if (k % 2) [0, 2, 4].forEach((d) => mx.tone({ start: st, dur: beat * 0.22, freq: mtof(60 + deg(chordDeg + d, m.minor)), wave: 'square', vol: 0.02 * V, pan: 0.3, gain }));
      }
    } else if (m.bass === 'eighths') {
      for (let k = 0; k < 8; k++) {
        const st = t0 + k * eighth;
        if (st >= end) break;
        mx.tone({ start: st, dur: eighth * 0.7, freq: mtof(rootMidi + (k === 6 ? 7 : 0)), wave: 'tri', vol: 0.26 * V, gain });
      }
    } else {
      mx.tone({ start: t0, dur: Math.min(bar, end - t0), freq: mtof(rootMidi), wave: 'tri', vol: 0.2 * V, attack: 0.1, release: 0.4, gain });
    }
    if (m.pad) {
      [0, 2, 4].forEach((d, i) =>
        mx.tone({ start: t0, dur: Math.min(bar, end - t0), freq: mtof(60 + deg(chordDeg + d, m.minor)), wave: mood === 'triumphant' || mood === 'thrill' ? 'saw' : 'sine', vol: 0.025 * V, attack: 0.25, release: 0.5, pan: i - 1, gain }),
      );
    }
    // Drums
    if (m.drums !== 'none') {
      const dv = 0.5 + 0.25 * intensity;
      for (let k = 0; k < 8; k++) {
        const st = t0 + k * eighth;
        if (st >= end) break;
        const isBeat = k % 2 === 0;
        const beatNo = k / 2;
        const kick = (isBeat && (beatNo === 0 || beatNo === 2)) || (m.drums === 'rock' && k === 5);
        const snare = (m.drums === 'march' || m.drums === 'rock') && isBeat && (beatNo === 1 || beatNo === 3);
        if (kick) mx.tone({ start: st, dur: 0.12, freq: (t) => 120 * Math.exp(-t * 25) + 45, wave: 'sine', vol: 0.45 * dv, release: 0.02, gain });
        if (snare) mx.noise({ start: st, dur: 0.15, vol: 0.22 * dv, decay: 22, lowpass: 0.6, gain });
        if (!isBeat || m.drums === 'rock') mx.noise({ start: st, dur: 0.05, vol: 0.08 * dv, decay: 70, lowpass: 0.92, pan: 0.2, gain });
      }
    }
  }
};

const sfx = (mx: Mix, id: SfxId, t: number, dur: number) => {
  switch (id) {
    case 'boing': mx.tone({ start: t, dur: 0.3, freq: (x) => 220 + 500 * Math.sin(Math.min(x * 6, Math.PI / 2)), wave: 'tri', vol: 0.22, decay: 6 }); break;
    case 'ding':
      mx.tone({ start: t, dur: 0.3, freq: mtof(96), wave: 'bell', vol: 0.2, decay: 6, release: 0.3 });
      mx.tone({ start: t + 0.08, dur: 0.3, freq: mtof(100), wave: 'bell', vol: 0.16, decay: 6, release: 0.3 });
      break;
    case 'chime': [84, 88, 91, 96].forEach((m, i) => mx.tone({ start: t + i * 0.08, dur: 0.4, freq: mtof(m), wave: 'bell', vol: 0.13, decay: 4, release: 0.4 })); break;
    case 'pop':
      mx.tone({ start: t, dur: 0.06, freq: (x) => 500 + 5000 * x, wave: 'sine', vol: 0.2 });
      mx.noise({ start: t, dur: 0.05, vol: 0.2, decay: 80, lowpass: 0.9 });
      break;
    case 'splat':
      mx.noise({ start: t, dur: 0.35, vol: 0.45, decay: 12, lowpass: 0.18 });
      mx.tone({ start: t, dur: 0.2, freq: (x) => 180 * Math.exp(-x * 10) + 50, wave: 'sine', vol: 0.4, decay: 10 });
      break;
    case 'thud': mx.tone({ start: t, dur: 0.18, freq: (x) => 110 * Math.exp(-x * 12) + 40, wave: 'sine', vol: 0.45, decay: 10 }); mx.noise({ start: t, dur: 0.08, vol: 0.15, decay: 40, lowpass: 0.3 }); break;
    case 'whoosh': mx.noise({ start: t, dur: Math.max(0.8, dur), vol: 0.35, swell: true, lowpass: (u) => 0.05 + 0.5 * Math.sin(Math.PI * u) });
      mx.tone({ start: t, dur: Math.max(0.8, dur), freq: (x) => 1400 - 900 * Math.sin((Math.PI * x) / Math.max(0.8, dur)), wave: 'sine', vol: 0.05 });
      break;
    case 'wind': mx.noise({ start: t, dur: dur + 1, vol: 0.32, swell: true, lowpass: (u) => 0.04 + 0.12 * Math.sin(u * 9) ** 2 }); break;
    case 'clack': for (let x = t; x < t + dur; x += 0.16) mx.noise({ start: x, dur: 0.03, vol: 0.18, decay: 120, lowpass: 0.35, pan: -0.3 }); break;
    case 'slide_up': mx.tone({ start: t, dur: 0.8, freq: (x) => 400 + 1100 * (x / 0.8), wave: 'sine', vol: 0.12, vibrato: 0.02 }); break;
    case 'slide_down': mx.tone({ start: t, dur: 0.8, freq: (x) => 1500 - 1100 * (x / 0.8), wave: 'sine', vol: 0.12, vibrato: 0.02 }); break;
    case 'giggle': for (let i = 0; i < 6; i++) mx.tone({ start: t + i * 0.09, dur: 0.06, freq: mtof(i % 2 ? 86 : 83) * (1 - i * 0.02), wave: 'tri', vol: 0.12, vibrato: 0.05 }); break;
    case 'bark':
      [0, 0.18].forEach((d) => {
        mx.tone({ start: t + d, dur: 0.1, freq: (x) => 420 - 900 * x, wave: 'square', vol: 0.08 });
        mx.noise({ start: t + d, dur: 0.1, vol: 0.25, decay: 25, lowpass: 0.3 });
      });
      break;
    case 'wah_wah': [67, 66, 65].forEach((m, i) => mx.tone({ start: t + i * 0.35, dur: i === 2 ? 0.8 : 0.3, freq: mtof(m - 12), wave: 'saw', vol: 0.09, vibrato: i === 2 ? 0.03 : 0.01, attack: 0.05 })); break;
    case 'firework':
      mx.tone({ start: t - 0.35, dur: 0.33, freq: (x) => 900 + 2500 * x, wave: 'sine', vol: 0.03 });
      mx.tone({ start: t, dur: 0.4, freq: (x) => 70 * Math.exp(-x * 4) + 30, wave: 'sine', vol: 0.4, decay: 6 });
      mx.noise({ start: t, dur: 0.8, vol: 0.25, decay: 7, lowpass: 0.25 });
      for (let c = 0; c < 8; c++) mx.noise({ start: t + 0.15 + Math.abs(mx.rand()) * 0.6, dur: 0.02, vol: 0.1, decay: 200, lowpass: 0.95, pan: mx.rand() * 0.6 });
      break;
    case 'snore': mx.noise({ start: t, dur: 1.2, vol: 0.12, swell: true, lowpass: 0.06 }); break;
    case 'none': break;
  }
};

export const generateMusic = (story: Story, outPath: string) => {
  const n = normalize(story);
  const mx = new Mix(n.total + 0.5);
  for (const s of n.music) sceneMusic(mx, s.start, s.dur, s.mood, s.intensity);
  // Music sits under the effects
  for (let i = 0; i < mx.L.length; i++) {
    mx.L[i] *= 0.7;
    mx.R[i] *= 0.7;
  }
  for (const e of n.sfx) sfx(mx, e.sfx, e.t, e.dur);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, mx.toWav());
  return outPath;
};

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('music/generate.ts');
if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const path = process.argv[2] ?? join(root, 'stories/pip-runaway-balloon/story.json');
  const out = process.argv[3] ?? join(root, 'public', 'music.wav');
  const { story, errors } = loadStory(path);
  if (!story) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  generateMusic(story, out);
  console.log(`♪ wrote ${out}`);
}
