import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Fredoka';
import { BalloonFig, CartFig, IceCreamFig } from './components/Props';
import { PuppyFig, StickmanFig } from './components/Characters';
import { Confetti, EmoteBubble, Fireworks, Hearts, Sparkle, TheEnd, TitleCard, Wind } from './components/Fx';
import { Extras, FarLayer, MidLayer, Sky, WorldStatic } from './components/World';
import { Evaluator, Frame } from './engine/evaluate';
import { GROUND } from './engine/layout';
import type { Story } from './engine/schema';
import { Norm, lightAt, normalize } from './engine/story';

const { fontFamily } = loadFont('normal', { weights: ['600', '700'], subsets: ['latin'] });

export type StoryProps = { story: Story; audio?: boolean };

// ---------- Camera ----------
type Cam = { cx: number; cy: number; z: number };
const rawCamera = (n: Norm, ev: Evaluator, t: number): Cam => {
  let follow: string | undefined;
  let zoom = 1;
  let lift = 0;
  for (const k of n.camKeys) {
    if (k.t > t) break;
    if (k.cam.follow !== undefined) follow = k.cam.follow;
    if (k.cam.zoom !== undefined) zoom = k.cam.zoom;
    if (k.cam.lift !== undefined) lift = k.cam.lift;
  }
  const ids = Object.keys(n.story.cast);
  follow = follow ?? ids.find((i) => n.kinds[i] === 'stickman') ?? ids[0];
  const f = ev.frame(follow, Math.max(0, t));
  const z = zoom;
  let cy = GROUND - 340 / z;
  const top = f.y - 280;
  if (cy - 540 / z > top) cy = top + 540 / z;
  cy -= lift;
  return { cx: f.x, cy, z };
};
const cameraAt = (n: Norm, ev: Evaluator, t: number): Cam => {
  // Smooth by averaging the raw camera over the last ~0.7s (deterministic, no state).
  let sx = 0, sy = 0, sz = 0, sw = 0;
  for (let k = 0; k <= 10; k++) {
    const w = 1 - k / 12;
    const c = rawCamera(n, ev, t - k * 0.07);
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
const layerTransform = (c: Cam, f: number) => {
  const z = 1 + (c.z - 1) * f;
  return `translate(960 540) scale(${z}) translate(${-c.cx * f} ${-(540 + (c.cy - 540) * f)})`;
};

// ---------- Entity rendering ----------
const zOf = (f: Frame, frames: Record<string, Frame>): number => {
  if (f.kind === 'balloon') return 9;
  if (f.kind === 'icecream') return 8;
  if (f.kind === 'cart') return 5;
  if (f.attach) {
    const p = frames[f.attach.parent];
    if (p?.kind === 'cart') return 4 + (f.kind === 'puppy' ? 0.1 : 0);
    return (p ? zOf(p, frames) : 6) + 0.05;
  }
  return f.kind === 'puppy' ? 6.2 : f.kind === 'kid' ? 6.0 : 6.1;
};

const Entity: React.FC<{ f: Frame; t: number; night: number; color?: string }> = ({ f, t, night, color }) => {
  if (!f.visible) return null;
  if (f.kind === 'balloon' && f.balloon) return <BalloonFig x={f.x} y={f.y} ax={f.balloon.ax} ay={f.balloon.ay} color={color} />;
  const inner = (() => {
    switch (f.kind) {
      case 'stickman': case 'kid':
        return <StickmanFig pose={f.pose!} face={f.face} t={t} outline={night} color={color} hat={f.kind === 'kid' ? '#ff9f1c' : undefined} />;
      case 'puppy': return <PuppyFig p={f.pup!} face={f.face} t={t} outline={night} />;
      case 'icecream': return <IceCreamFig onHead={!!f.ice?.onHead} spin={f.ice?.spin ?? 0} />;
      case 'cart': return <CartFig />;
      default: return null;
    }
  })();
  const flip = f.kind === 'cart' ? 1 : f.facing;
  return (
    <g transform={`translate(${f.x.toFixed(2)} ${f.y.toFixed(2)}) rotate(${f.rot.toFixed(2)})`}>
      <g transform={`scale(${flip * f.scale} ${f.scale})`}>{inner}</g>
    </g>
  );
};

export const StoryVideo: React.FC<StoryProps> = ({ story, audio = true }) => {
  const frame = useCurrentFrame();
  const n = useMemo(() => normalize(story), [story]);
  const t = frame / n.fps;
  const ev = new Evaluator(n);
  const L = lightAt(n, t);
  const night = Math.max(0, Math.min(1, L - 1));
  const cam = cameraAt(n, ev, t);

  const ids = Object.keys(story.cast);
  const frames: Record<string, Frame> = {};
  for (const id of ids) frames[id] = ev.frame(id, t);
  const order = [...ids].sort((a, b) => zOf(frames[a], frames) - zOf(frames[b], frames));
  const balloonTaken = ids.some((id) => n.kinds[id] === 'balloon' && (frames[id].attach || n.segs[id].some((s) => s.start <= t)));

  const headPos = (id: string): [number, number] => {
    const f = frames[id];
    if (f.kind === 'stickman' || f.kind === 'kid' || f.kind === 'puppy') return ev.point(id, 'head', t);
    return [f.x, f.y - 60];
  };

  const duskTint = Math.max(0, 1 - Math.abs(L - 1)) * 0.12;
  const nightTint = night * 0.28;
  const balloonColors = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#c77dff'];

  return (
    <AbsoluteFill style={{ backgroundColor: '#000', fontFamily }}>
      {audio && <Audio src={staticFile('music.wav')} />}
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" style={{ fontFamily }}>
        <Sky L={L} t={t} />
        <g transform={layerTransform(cam, 0.3)}>
          <FarLayer L={L} t={t} />
        </g>
        <g transform={layerTransform(cam, 0.6)}>
          <MidLayer L={L} t={t} />
        </g>
        <g transform={layerTransform(cam, 1)}>
          <WorldStatic L={L} t={t} balloonTaken={balloonTaken} />
          <Extras t={t} L={L} />
          {order.map((id) => (
            <Entity
              key={id}
              f={frames[id]}
              t={t}
              night={night}
              color={n.kinds[id] === 'balloon' ? balloonColors[ids.filter((i) => n.kinds[i] === 'balloon').indexOf(id) % 4] : story.cast[id].color}
            />
          ))}
        </g>

        {/* time-of-day tint over the world */}
        <rect width={1920} height={1080} fill="#ff7a59" opacity={duskTint} />
        <rect width={1920} height={1080} fill="#0b1033" opacity={nightTint} />

        {/* screen-space effects */}
        {n.fx.map((e, i) => {
          if (e.fx === 'fireworks') return <Fireworks key={i} e={e} t={t} />;
          if (e.fx === 'wind') return <Wind key={i} e={e} t={t} />;
          if (e.fx === 'confetti') return <Confetti key={i} e={e} t={t} />;
          return null;
        })}

        {/* world-space effects + emotes (drawn above the tint so they pop) */}
        <g transform={layerTransform(cam, 1)}>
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
          if (e.fx === 'title') return <TitleCard key={i} e={e} t={t} title={story.title} font={fontFamily} />;
          if (e.fx === 'the_end') return <TheEnd key={i} e={e} t={t} font={fontFamily} />;
          return null;
        })}
      </svg>
    </AbsoluteFill>
  );
};
