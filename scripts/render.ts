// Full pipeline for one story: validate -> music -> preview stills -> MP4.
// Usage: tsx scripts/render.ts --story stories/<name>/story.json [--out out/<name>.mp4] [--stills-only] [--no-stills]
//        [--frames 10,200,450] [--scale 0.5] [--stills-dir dir]
import { basename, dirname, join, resolve } from 'node:path';
import { loadStory } from './validate';
import { makeBundle, prepareMusic, renderFrames, renderVideo, storyDuration } from './lib/pipeline';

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
console.log(`▶ "${story.title}" — ${story.scenes.length} scenes, ${storyDuration(story).toFixed(1)}s @ ${story.fps}fps (${story.format})`);

console.log('♪ generating music');
const music = prepareMusic(story, slug);

console.log('📦 bundling');
const serveUrl = await makeBundle();

if (!flag('no-stills')) {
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
  const list = frames.map((frame) => ({ frame, out: join(stillsDir, `f${String(frame).padStart(5, '0')}.png`) }));
  await renderFrames(serveUrl, story, list, scale);
  for (const f of list) console.log(`🖼  ${f.out}`);
}
if (flag('stills-only')) process.exit(0);

await renderVideo(serveUrl, story, music, out);
console.log(`✅ ${out}`);
