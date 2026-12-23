import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Fredoka';
import { entity } from './catalog';
import type { Outfit } from './catalog/types';
import { Confetti, EmoteBubble, Fireworks, Hearts, Sparkle, TheEnd, TitleCard, Wind } from './components/Fx';
import { Evaluator, Frame } from './engine/evaluate';
import { GROUND } from './engine/layout';
import type { Story } from './engine/schema';
import { Norm, lightAt, normalize } from './engine/story';

const { fontFamily } = loadFont('normal', { weights: ['600', '700'], subsets: ['latin'] });

export type CameraOverride = { follow?: string; zoom?: number; lift?: number };
// music: path under public/ (defaults to music.wav). camera: fixed camera override, used for thumbnails.
export type StoryProps = { story: Story; audio?: boolean; music?: string; camera?: CameraOverride };

// ---------- Camera ----------
type Cam = { cx: number; cy: number; z: number };
// Screen size. Landscape is the design size (1920×1080); vertical (1080×1920) shows a narrower, taller
// window onto the same world, with the ground lower on screen and room above for skies and jumps.
type View = { w: number; h: number; vertical: boolean; override?: CameraOverride };
const rawCamera = (n: Norm, ev: Evaluator, t: number, v: View): Cam => {
  let follow: string | undefined;
  let zoom = 1;
  let lift = 0;
  for (const k of n.camKeys) {
    if (k.t > t) break;
    if (k.cam.follow !== undefined) follow = k.cam.follow;
    if (k.cam.zoom !== undefined) zoom = k.cam.zoom;
    if (k.cam.lift !== undefined) lift = k.cam.lift;
  }
  if (v.override) {
    follow = v.override.follow ?? follow;
    zoom = v.override.zoom ?? zoom;
    lift = v.override.lift ?? lift;
  }
  const ids = Object.keys(n.story.cast);
  follow = follow ?? ids.find((i) => entity(n.kinds[i]).category === 'character') ?? ids[0];
  const f = ev.frame(follow, Math.max(0, t));
  const z = zoom;
  // Ground sits at 81% of the screen height in landscape, 72% in vertical (above the Shorts UI).
  let cy = GROUND - (v.vertical ? 0.22 * v.h : 340) / z;
  const top = f.y - 280;
  if (cy - v.h / 2 / z > top) cy = top + v.h / 2 / z;
  cy -= lift;
  return { cx: f.x, cy, z };
};
const cameraAt = (n: Norm, ev: Evaluator, t: number, v: View): Cam => {
  // Smooth by averaging the raw camera over the last ~0.7s (deterministic, no state).
  let sx = 0, sy = 0, sz = 0, sw = 0;
  for (let k = 0; k <= 10; k++) {
    const w = 1 - k / 12;
    const c = rawCamera(n, ev, t - k * 0.07, v);
    sx += c.cx * w; sy += c.cy * w; sz += c.z * w; sw += w;
  }
  const cam = { cx: sx / sw, cy: sy / sw, z: sz / sw };
  for (const e of n.fx) {
    if (e.fx !== 'shake') continue;
    const u = (t - e.t) / e.dur;
    if (u >= 0 && u <= 1) {
      const a = 16 * (1 - u);
      cam.cx += Math.sin(t * 71) * a;
      cam.cy += Math.cos(t * 53) * a;
    }
  }
  return cam;
};
const layerTransform = (c: Cam, f: number, v: View) => {
  const z = 1 + (c.z - 1) * f;
  return `translate(${v.w / 2} ${v.h / 2}) scale(${z}) translate(${-c.cx * f} ${-(540 + (c.cy - 540) * f)})`;
};
// Screen-space art is designed at 1920×1080. "cover" fills a vertical screen (cropping the sides around
// centerX); "fit" keeps text cards whole, placed at the given height fraction.
const coverTransform = (v: View, centerX = 960) => {
  if (!v.vertical) return undefined;
  const s = v.h / 1080;
  return `translate(${v.w / 2 - centerX * s} 0) scale(${s})`;
};
const cardTransform = (v: View, designY: number, atY: number) =>
  v.vertical ? `translate(${v.w / 2 - 960} ${atY * v.h - designY})` : undefined;

// ---------- Entities ----------
const zOf = (f: Frame, frames: Record<string, Frame>): number => {
  const m = entity(f.kind);
  if (m.category === 'prop') return m.z;
  if (f.attach) {
    const p = frames[f.attach.parent];
    if (p && entity(p.kind).category === 'prop') return entity(p.kind).z - 1 + (m.z - 6);
    return (p ? zOf(p, frames) : m.z) + 0.05;
  }
  return m.z;
};

const Entity: React.FC<{ f: Frame; t: number; night: number; color?: string; outfit?: Outfit }> = ({ f, t, night, color, outfit }) => {
  if (!f.visible) return null;
  const m = entity(f.kind);
  const inner = <m.Draw f={f} t={t} night={night} color={color} outfit={outfit} />;
  if (m.drawsInWorld) return inner;
  return (
    <g transform={`translate(${f.x.toFixed(2)} ${f.y.toFixed(2)}) rotate(${f.rot.toFixed(2)})`}>
      <g transform={`scale(${f.facing * f.scale} ${f.scale})`}>{inner}</g>
    </g>
  );
};

const FLOATER_COLORS = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#c77dff'];

export const StoryVideo: React.FC<StoryProps> = ({ story, audio = true, music = 'music.wav', camera }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const v: View = { w: width, h: height, vertical: height > width, override: camera };
  const n = useMemo(() => normalize(story), [story]);
  const t = frame / n.fps;
  const ev = new Evaluator(n);
  const w = n.world;
  const L = lightAt(n, t);
  const night = Math.max(0, Math.min(1, L - 1));
  const cam = cameraAt(n, ev, t, v);

  const ids = Object.keys(story.cast);
  const frames: Record<string, Frame> = {};
  for (const id of ids) frames[id] = ev.frame(id, t);
  const order = [...ids].sort((a, b) => zOf(frames[a], frames) - zOf(frames[b], frames));
  const colorOf = (id: string) => {
    const c = story.cast[id];
    if (c.color) return c.color;
    if (c.kind === 'balloon') return FLOATER_COLORS[ids.filter((i) => story.cast[i].kind === 'balloon').indexOf(id) % 4];
    return undefined;
  };

  const headPos = (id: string): [number, number] => {
    const m = entity(n.kinds[id]);
    if (m.points.includes('head')) return ev.point(id, 'head', t);
    return [frames[id].x, frames[id].y - 60];
  };

  const duskTint = Math.max(0, 1 - Math.abs(L - 1)) * 0.12;
  const nightTint = night * 0.28;
  const layer = { L, t, n };

  return (
    <AbsoluteFill style={{ backgroundColor: '#000', fontFamily }}>
      {audio && <Audio src={staticFile(music)} />}
      <svg viewBox={`0 0 ${v.w} ${v.h}`} width="100%" height="100%" style={{ fontFamily }}>
        <g transform={coverTransform(v, 1500)}>
          <w.Sky L={L} t={t} />
        </g>
        <g transform={layerTransform(cam, 0.3, v)}>
          <w.Far {...layer} />
        </g>
        <g transform={layerTransform(cam, 0.6, v)}>
          <w.Mid {...layer} />
        </g>
        <g transform={layerTransform(cam, 1, v)}>
          <w.Ground {...layer} />
          {order.map((id) => (
            <Entity key={id} f={frames[id]} t={t} night={night} color={colorOf(id)} outfit={story.cast[id].outfit} />
          ))}
          {w.Front && <w.Front {...layer} />}
        </g>

        {/* time-of-day tint over the world */}
        <rect width={v.w} height={v.h} fill="#ff7a59" opacity={duskTint} />
        <rect width={v.w} height={v.h} fill="#0b1033" opacity={nightTint} />

        {/* screen-space effects */}
        <g transform={coverTransform(v)}>
        {n.fx.map((e, i) => {
          if (e.fx === 'fireworks') return <Fireworks key={i} e={e} t={t} />;
          if (e.fx === 'wind') return <Wind key={i} e={e} t={t} />;
          if (e.fx === 'confetti') return <Confetti key={i} e={e} t={t} />;
          return null;
        })}
        </g>

        {/* world-space effects + emotes (above the tint so they pop) */}
        <g transform={layerTransform(cam, 1, v)}>
          {n.fx.map((e, i) => {
            if ((e.fx !== 'sparkle' && e.fx !== 'hearts') || !e.target) return null;
            const id = e.target.split('.')[0];
            if (!frames[id]) return null;
            const [hx, hy] = headPos(id);
            const Comp = e.fx === 'sparkle' ? Sparkle : Hearts;
            return <Comp key={i} x={hx} y={hy} age={t - e.t} dur={e.dur} />;
          })}
          {n.emotes.map((e, i) => {
            const age = t - e.t;
            if (age < 0 || age > 1.6 || !frames[e.who]) return null;
            const [hx, hy] = headPos(e.who);
            return <EmoteBubble key={i} x={hx + 34} y={hy - 36} emote={e.emote} age={age} />;
          })}
        </g>

        {n.fx.map((e, i) => {
          if (e.fx === 'title')
            return (
              <g key={i} transform={cardTransform(v, 130, 0.12)}>
                <TitleCard e={e} t={t} title={story.title} font={fontFamily} maxW={v.w - 60} />
              </g>
            );
          if (e.fx === 'the_end')
            return (
              <g key={i} transform={cardTransform(v, 470, 0.3)}>
                <TheEnd e={e} t={t} font={fontFamily} />
              </g>
            );
          return null;
        })}
      </svg>
    </AbsoluteFill>
  );
};
