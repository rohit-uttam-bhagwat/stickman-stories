// Full pipeline for one story: validate -> music -> preview stills -> MP4.
// Usage: tsx scripts/render.ts --story stories/<name>/story.json [--out out/<name>.mp4] [--stills-only] [--no-stills]
//        [--frames 10,200,450] [--scale 0.5]
import { mkdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { loadStory } from './validate';
import { generateMusic } from '../music/generate';

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const flag = (name: string) => args.includes(`--${name}`);

const storyPath = opt('story') ?? 'stories/pip-runaway-balloon/story.json';
const slug = basename(dirname(resolve(storyPath)));
const out = opt('out') ?? `out/${slug}.mp4`;
const stillsDir = opt('stills-dir') ?? `out/${slug}-stills`;
const scale = parseFloat(opt('scale') ?? '0.5');

const { story, errors } = loadStory(storyPath);
if (!story) {
  console.error(`Story is invalid:\n - ${errors.join('\n - ')}`);
  process.exit(1);
}
const total = story.scenes.reduce((s, sc) => s + sc.duration, 0);
console.log(`▶ "${story.title}" — ${story.scenes.length} scenes, ${total.toFixed(1)}s @ ${story.fps}fps`);

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
console.log('♪ generating music');
generateMusic(story, join(root, 'public', 'music.wav'));

console.log('📦 bundling');
const serveUrl = await bundle({ entryPoint: join(root, 'src', 'index.ts'), publicDir: join(root, 'public') });
const inputProps = { story, audio: true };
const composition = await selectComposition({ serveUrl, id: 'Story', inputProps });

if (!flag('no-stills')) {
  mkdirSync(stillsDir, { recursive: true });
  let frames: number[];
  const custom = opt('frames');
  if (custom) frames = custom.split(',').map((s) => parseInt(s, 10));
  else {
    // One still per scene, at 60% through it.
    let acc = 0;
    frames = story.scenes.map((s) => {
      const f = Math.round((acc + s.duration * 0.6) * story.fps);
      acc += s.duration;
      return f;
    });
  }
  for (const frame of frames) {
    const file = join(stillsDir, `f${String(frame).padStart(5, '0')}.png`);
    await renderStill({ composition, serveUrl, frame, output: file, inputProps, scale });
    console.log(`🖼  ${file}`);
  }
}
if (flag('stills-only')) process.exit(0);

mkdirSync(dirname(out), { recursive: true });
let last = -1;
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  outputLocation: out,
  inputProps,
  onProgress: ({ progress }) => {
    const pct = Math.floor(progress * 10) * 10;
    if (pct !== last) {
      last = pct;
      console.log(`🎬 ${pct}%`);
    }
  },
});
console.log(`✅ ${out}`);
