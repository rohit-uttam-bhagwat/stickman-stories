// Build upload-ready YouTube packages from the channel manifest (channel/channel.json + channel/videos/*.json).
//
// Usage:
//   tsx scripts/channel-build.ts --check                 # lint every entry, render nothing
//   tsx scripts/channel-build.ts [--only L03,S03] [--no-video] [--list]
//
// Output, per video: out/channel/<id>/
//   video.mp4         1920×1080 (long) or 1080×1920 (Short)
//   thumbnail.png     1280×720 for long videos; cover.png (540×960) for Shorts (YouTube picks Shorts covers in-app)
//   metadata.json     YouTube Data API fields (snippet + status) plus playlists / related video
//   description.txt   the full description, ready to paste
//   report.json       duration, render time, lint warnings
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { z } from 'zod';
import { entity } from '../src/catalog';
import type { Story } from '../src/engine/schema';
import { loadStory } from './validate';
import { ROOT, makeBundle, prepareMusic, renderFrames, renderVideo, storyDuration } from './lib/pipeline';

const args = process.argv.slice(2);
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const flag = (n: string) => args.includes(`--${n}`);

// ---------- manifest schema ----------
const Camera = z.object({ follow: z.string().optional(), zoom: z.number().min(0.5).max(3).optional(), lift: z.number().optional() });
const Channel = z.object({
  name: z.string(),
  nameStatus: z.string().optional(),
  madeForKids: z.boolean(),
  categoryId: z.string(),
  defaultLanguage: z.string(),
  privacyStatus: z.enum(['private', 'unlisted', 'public']).default('private'),
  baseTags: z.array(z.string()),
  hashtags: z.array(z.string()),
  footer: z.array(z.string()),
  playlists: z.record(z.string(), z.string()),
});
const Video = z.object({
  id: z.string().regex(/^[A-Z][0-9]{2,3}$/, 'id must look like L01 or S01'),
  kind: z.enum(['long', 'short']),
  story: z.string().regex(/^stories\/[a-z0-9-]+$/),
  title: z.string().min(1).max(100),
  descriptionLead: z.array(z.string()).min(1).max(3),
  tags: z.array(z.string()),
  hashtags: z.array(z.string().regex(/^#\w+$/)).optional(),
  playlists: z.array(z.string()).default([]),
  relatedVideo: z.string().optional(),
  madeForKids: z.boolean().optional(),
  publishAt: z.string().datetime().optional(),
  thumbnail: z.object({ at: z.number().min(0), camera: Camera.optional() }),
});
type Video = z.infer<typeof Video>;

const readJson = (p: string) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const channel = Channel.parse(readJson('channel/channel.json'));
const files = readdirSync(join(ROOT, 'channel', 'videos')).filter((f) => f.endsWith('.json')).sort();

type Entry = { v: Video; story?: Story; errors: string[]; warnings: string[] };
const entries: Entry[] = files.map((f) => {
  const raw = readJson(`channel/videos/${f}`);
  const r = Video.safeParse(raw);
  if (!r.success) return { v: raw, errors: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`), warnings: [] };
  const e: Entry = { v: r.data, errors: [], warnings: [] };
  if (basename(f, '.json') !== r.data.id) e.errors.push(`file name ${f} does not match id ${r.data.id}`);
  const s = loadStory(join(ROOT, r.data.story, 'story.json'));
  if (!s.story) e.errors.push(...s.errors.map((x) => `story: ${x}`));
  e.story = s.story;
  return e;
});
const byId = new Map(entries.map((e) => [e.v.id, e]));

// ---------- description + metadata ----------
const allTags = (v: Video) => [...new Set([...channel.baseTags, ...v.tags])];
const describe = (v: Video) => {
  const lines = [...v.descriptionLead, ''];
  if (v.kind === 'short' && v.relatedVideo) {
    const rel = byId.get(v.relatedVideo);
    if (rel) lines.push(`▶ Full story on the channel: "${rel.v.title}"`, '');
  }
  lines.push(...channel.footer, '');
  const tags = v.kind === 'short' ? [...(v.hashtags ?? []), ...channel.hashtags] : [...channel.hashtags, ...(v.hashtags ?? [])];
  lines.push([...new Set(tags)].join(' '));
  return lines.join('\n');
};
const metadata = (v: Video) => ({
  id: v.id,
  kind: v.kind,
  snippet: { title: v.title, description: describe(v), tags: allTags(v), categoryId: channel.categoryId, defaultLanguage: channel.defaultLanguage },
  status: {
    privacyStatus: channel.privacyStatus,
    selfDeclaredMadeForKids: v.madeForKids ?? channel.madeForKids,
    ...(v.publishAt ? { publishAt: v.publishAt } : {}),
  },
  playlists: v.playlists.map((p) => channel.playlists[p] ?? p),
  ...(v.relatedVideo ? { relatedVideo: v.relatedVideo, relatedVideoTitle: byId.get(v.relatedVideo)?.v.title } : {}),
  story: v.story,
  channel: channel.name,
});

// ---------- lints ----------
const BANNED_KIDS = [
  [/amazon\.|amzn\.to|[?&]tag=|affiliate|\bshop\b|\bbuy now\b|discount|promo code/i, 'shopping/affiliate wording or links (not allowed on made-for-kids videos)'],
  [/subscribe|ring the bell|comment below|leave a comment|like and/i, 'calls to subscribe/comment (comments and the bell are off on made-for-kids videos)'],
] as const;
for (const e of entries) {
  if (!e.story) continue;
  const v = e.v;
  const kids = v.madeForKids ?? channel.madeForKids;
  const dur = storyDuration(e.story);
  if (v.title.length > 70) e.warnings.push(`title is ${v.title.length} chars; search shows about 60-70`);
  const desc = describe(v);
  if (desc.length > 5000) e.errors.push(`description is ${desc.length} chars (max 5000)`);
  const tagChars = allTags(v).reduce((n, t) => n + t.length + (t.includes(' ') ? 2 : 0), 0) + allTags(v).length - 1;
  if (tagChars > 500) e.errors.push(`tags total ${tagChars} chars (max 500)`);
  if (kids)
    for (const [re, why] of BANNED_KIDS) if (re.test(v.title) || re.test(desc)) e.errors.push(`made for kids: ${why}`);
  for (const p of v.playlists) if (!channel.playlists[p]) e.errors.push(`unknown playlist "${p}"`);
  if (v.thumbnail.at > dur) e.errors.push(`thumbnail.at ${v.thumbnail.at}s is past the end (${dur}s)`);
  if (v.thumbnail.camera?.follow && !e.story.cast[v.thumbnail.camera.follow]) e.errors.push(`thumbnail camera follows unknown cast "${v.thumbnail.camera.follow}"`);
  if (v.kind === 'short') {
    if (e.story.format !== 'vertical') e.errors.push('Shorts need a vertical story ("format": "vertical")');
    if (dur > 60) e.errors.push(`Short is ${dur}s (max 60)`);
    if (!v.relatedVideo) e.warnings.push('Short has no relatedVideo (the long video it should funnel to)');
    else if (byId.get(v.relatedVideo)?.v.kind !== 'long') e.errors.push(`relatedVideo ${v.relatedVideo} is not a long video in the manifest`);
    if (!v.hashtags?.includes('#shorts')) e.warnings.push('Short hashtags should include #shorts');
  } else {
    if (e.story.format !== 'landscape') e.errors.push('long videos need a landscape story');
    if (dur < 60) e.warnings.push(`long video is only ${dur}s (aim for 60-180s)`);
  }
}
// Variety: long videos in the same world built around the same props feel templated (inauthentic-content risk).
const longs = entries.filter((e) => e.story && e.v.kind === 'long');
const signature = (s: Story) =>
  `${s.world}:${[...new Set(Object.values(s.cast).map((c) => c.kind).filter((k) => entity(k).category === 'prop'))].sort().join('+')}`;
for (let i = 0; i < longs.length; i++)
  for (let k = i + 1; k < longs.length; k++)
    if (signature(longs[i].story!) === signature(longs[k].story!))
      longs[k].warnings.push(`same world and props as ${longs[i].v.id} (${signature(longs[k].story!)}); schedule them apart and make sure the plots differ`);

// ---------- report ----------
let bad = 0;
for (const e of entries) {
  const dur = e.story ? `${storyDuration(e.story).toFixed(1)}s` : '?';
  console.log(`${e.errors.length ? '✗' : '✓'} ${e.v.id} ${e.v.kind.padEnd(5)} ${dur.padStart(6)}  ${e.v.title}`);
  for (const x of e.errors) console.log(`    ERROR ${x}`);
  for (const x of e.warnings) console.log(`    warn  ${x}`);
  if (e.errors.length) bad++;
}
if (flag('list')) {
  console.log(JSON.stringify(entries.filter((e) => !e.errors.length).map((e) => e.v.id)));
  process.exit(0);
}
if (bad) {
  console.error(`\n${bad} entr${bad === 1 ? 'y has' : 'ies have'} errors.`);
  process.exit(1);
}
if (flag('check')) process.exit(0);

// ---------- build ----------
const only = opt('only')?.split(',').map((s) => s.trim()).filter(Boolean);
for (const id of only ?? []) if (!byId.has(id)) throw new Error(`--only: unknown id ${id}`);
const todo = entries.filter((e) => !only || only.includes(e.v.id));
const noVideo = flag('no-video');

console.log(`\n♪ music for ${todo.length} video(s)`);
const music = new Map(todo.map((e) => [e.v.id, noVideo ? '' : prepareMusic(e.story!, e.v.id)]));
console.log('📦 bundling');
const serveUrl = await makeBundle();

const failed: string[] = [];
for (const e of todo) {
  try {
    await buildOne(e);
  } catch (err) {
    failed.push(e.v.id);
    console.error(`✗ ${e.v.id} failed: ${(err as Error).message.split('\n')[0]}`);
  }
}
if (failed.length) {
  console.error(`\n${failed.length} package(s) failed: ${failed.join(', ')}`);
  process.exit(1);
}

async function buildOne(e: Entry) {
  const v = e.v;
  const story = e.story!;
  const dir = join(ROOT, 'out', 'channel', v.id);
  mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  console.log(`\n▶ ${v.id} "${v.title}"`);
  const meta = metadata(v);
  writeFileSync(join(dir, 'metadata.json'), JSON.stringify(meta, null, 2) + '\n');
  writeFileSync(join(dir, 'description.txt'), meta.snippet.description + '\n');
  const frame = Math.min(Math.round(v.thumbnail.at * story.fps), Math.ceil(storyDuration(story) * story.fps) - 1);
  const thumb = v.kind === 'long' ? 'thumbnail.png' : 'cover.png';
  await renderFrames(serveUrl, story, [{ frame, out: join(dir, thumb), camera: v.thumbnail.camera }], v.kind === 'long' ? 2 / 3 : 0.5);
  console.log(`🖼  ${thumb}`);
  if (!noVideo) await renderVideo(serveUrl, story, music.get(v.id)!, join(dir, 'video.mp4'), (m) => console.log(`   ${m}`));
  const report = { id: v.id, title: v.title, durationSec: storyDuration(story), format: story.format, renderSec: Math.round((Date.now() - t0) / 1000), video: !noVideo, warnings: e.warnings };
  writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`✅ out/channel/${v.id} (${report.renderSec}s)`);
}
