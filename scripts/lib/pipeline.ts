// Shared render pipeline: synthesize each story's music, bundle the Remotion project once, then render
// videos and stills from that one bundle. Used by scripts/render.ts and scripts/channel-build.ts.
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { generateMusic } from '../../music/generate';
import type { Story } from '../../src/engine/schema';
import type { CameraOverride, StoryProps } from '../../src/StoryVideo';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Generous: the first frame waits for the web font to load, which can be slow on a busy network.
const TIMEOUT_MS = 120_000;

export const storyDuration = (story: Story) => story.scenes.reduce((s, sc) => s + sc.duration, 0);

// Writes public/music/<slug>.wav and returns its path relative to public/ (for staticFile()).
// Must run before bundle(), which copies public/ into the bundle.
export const prepareMusic = (story: Story, slug: string) => {
  const rel = `music/${slug}.wav`;
  generateMusic(story, join(ROOT, 'public', rel));
  return rel;
};

export const makeBundle = () => bundle({ entryPoint: join(ROOT, 'src', 'index.ts'), publicDir: join(ROOT, 'public') });

const composition = (serveUrl: string, inputProps: StoryProps) =>
  selectComposition({ serveUrl, id: 'Story', inputProps: inputProps as unknown as Record<string, unknown>, timeoutInMilliseconds: TIMEOUT_MS });

export const renderVideo = async (serveUrl: string, story: Story, music: string, out: string, log = console.log) => {
  const inputProps: StoryProps = { story, audio: true, music };
  const comp = await composition(serveUrl, inputProps);
  mkdirSync(dirname(out), { recursive: true });
  let last = -1;
  await renderMedia({
    composition: comp,
    serveUrl,
    codec: 'h264',
    outputLocation: out,
    timeoutInMilliseconds: TIMEOUT_MS,
    inputProps: inputProps as unknown as Record<string, unknown>,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 10) * 10;
      if (pct !== last) {
        last = pct;
        log(`🎬 ${pct}%`);
      }
    },
  });
};

export const renderFrames = async (
  serveUrl: string,
  story: Story,
  frames: { frame: number; out: string; camera?: CameraOverride }[],
  scale: number,
) => {
  for (const f of frames) {
    mkdirSync(dirname(f.out), { recursive: true });
    const inputProps: StoryProps = { story, audio: false, camera: f.camera };
    // Select per frame: the selected composition carries its props, so a camera override must go in here.
    const comp = await composition(serveUrl, inputProps);
    await renderStill({ composition: comp, serveUrl, frame: f.frame, output: f.out, inputProps: inputProps as unknown as Record<string, unknown>, scale, timeoutInMilliseconds: TIMEOUT_MS });
  }
};
