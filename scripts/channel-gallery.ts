// Build a static preview gallery from built channel packages, for GitHub Pages (or any static host).
//
// Usage: tsx scripts/channel-gallery.ts [--in out/channel] [--out out/gallery]
// Reads out/channel/<id>/{metadata.json, report.json, video.mp4, thumbnail.png|cover.png} and writes
// out/gallery/index.html plus the media files. The page asks search engines not to index it, but it is
// reachable by anyone who has the link.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (n: string, d: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const inDir = resolve(opt('in', 'out/channel'));
const outDir = resolve(opt('out', 'out/gallery'));

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Meta = {
  id: string;
  kind: 'long' | 'short';
  snippet: { title: string; description: string; tags: string[] };
  status: { selfDeclaredMadeForKids: boolean; privacyStatus: string };
  playlists: string[];
  relatedVideo?: string;
  relatedVideoTitle?: string;
  channel: string;
};

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'media'), { recursive: true });

const ids = existsSync(inDir) ? readdirSync(inDir).filter((d) => /^[A-Z][0-9]{2,3}$/.test(d)).sort() : [];
const cards: { meta: Meta; html: string }[] = [];
for (const id of ids) {
  const dir = join(inDir, id);
  if (!existsSync(join(dir, 'metadata.json'))) continue;
  const meta = JSON.parse(readFileSync(join(dir, 'metadata.json'), 'utf8')) as Meta;
  const report = existsSync(join(dir, 'report.json')) ? JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8')) : {};
  const poster = ['thumbnail.png', 'cover.png'].find((f) => existsSync(join(dir, f)));
  const hasVideo = existsSync(join(dir, 'video.mp4'));
  if (poster) copyFileSync(join(dir, poster), join(outDir, 'media', `${id}-${poster}`));
  if (hasVideo) copyFileSync(join(dir, 'video.mp4'), join(outDir, 'media', `${id}.mp4`));
  const posterUrl = poster ? `media/${id}-${poster}` : '';
  const media = hasVideo
    ? `<video controls preload="none" playsinline ${posterUrl ? `poster="${posterUrl}"` : ''} src="media/${id}.mp4"></video>`
    : posterUrl
      ? `<img src="${posterUrl}" alt="">`
      : '<div class="missing">no media</div>';
  const warnings: string[] = report.warnings ?? [];
  const html = `
<article class="card ${meta.kind}" id="${id}">
  <div class="media">${media}</div>
  <div class="body">
    <div class="row"><span class="id">${id}</span><span class="pill">${meta.kind === 'short' ? 'Short' : 'Long'}</span>
      ${report.durationSec ? `<span class="pill">${Number(report.durationSec).toFixed(1)}s</span>` : ''}
      ${meta.status.selfDeclaredMadeForKids ? '<span class="pill kids">made for kids</span>' : ''}</div>
    <h2>${esc(meta.snippet.title)}</h2>
    ${meta.relatedVideo ? `<p class="rel">Funnels to <a href="#${esc(meta.relatedVideo)}">${esc(meta.relatedVideo)}: ${esc(meta.relatedVideoTitle ?? '')}</a></p>` : ''}
    <details><summary>Description</summary><pre>${esc(meta.snippet.description)}</pre></details>
    <details><summary>Tags (${meta.snippet.tags.length}) and playlists</summary>
      <p class="tags">${meta.snippet.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</p>
      <p>Playlists: ${meta.playlists.map(esc).join(', ') || 'none'}</p></details>
    ${warnings.length ? `<ul class="warn">${warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    ${hasVideo ? `<p class="dl"><a href="media/${id}.mp4" download>Download MP4</a>${posterUrl ? ` · <a href="${posterUrl}" download>${poster === 'cover.png' ? 'Cover' : 'Thumbnail'}</a>` : ''}</p>` : ''}
  </div>
</article>`;
  cards.push({ meta, html });
}

const channel = cards[0]?.meta.channel ?? 'Channel';
const section = (kind: 'long' | 'short', title: string) => {
  const list = cards.filter((c) => c.meta.kind === kind);
  return list.length ? `<h1 class="section">${title} <small>${list.length}</small></h1><div class="grid ${kind}">${list.map((c) => c.html).join('')}</div>` : '';
};
const built = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';

writeFileSync(
  join(outDir, 'index.html'),
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(channel)}: preview gallery</title>
<style>
  :root { --bg:#f6f4ff; --ink:#1d1d24; --muted:#6b6880; --card:#fff; --accent:#5b3cc4; --line:#e4e0f5; }
  * { box-sizing: border-box; }
  body { margin:0; font:15px/1.5 system-ui, -apple-system, Segoe UI, sans-serif; background:var(--bg); color:var(--ink); }
  header { padding:28px 32px 8px; }
  header h1 { margin:0; font-size:26px; color:var(--accent); }
  header p { margin:4px 0 0; color:var(--muted); }
  main { padding:0 32px 48px; }
  .section { font-size:19px; margin:28px 0 12px; }
  .section small { color:var(--muted); font-weight:500; }
  .grid { display:grid; gap:20px; }
  .grid.long { grid-template-columns:repeat(auto-fill, minmax(420px, 1fr)); }
  .grid.short { grid-template-columns:repeat(auto-fill, minmax(240px, 1fr)); }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; overflow:hidden; display:flex; flex-direction:column; }
  .media video, .media img { width:100%; display:block; background:#000; }
  .long .media video, .long .media img { aspect-ratio:16/9; }
  .short .media video, .short .media img { aspect-ratio:9/16; }
  .body { padding:12px 16px 16px; }
  .row { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
  .id { font-weight:700; color:var(--accent); margin-right:4px; }
  .pill { font-size:12px; padding:1px 8px; border-radius:99px; background:#efeafd; color:var(--accent); }
  .pill.kids { background:#e3f6ea; color:#1f7a44; }
  h2 { font-size:16px; margin:8px 0 6px; }
  .rel { margin:0 0 6px; font-size:13px; color:var(--muted); }
  a { color:var(--accent); }
  details { margin:6px 0; font-size:13px; }
  summary { cursor:pointer; color:var(--muted); }
  pre { white-space:pre-wrap; font:inherit; background:#faf9ff; border:1px solid var(--line); border-radius:8px; padding:8px 10px; margin:6px 0 0; }
  .tags span { display:inline-block; font-size:12px; background:#faf9ff; border:1px solid var(--line); border-radius:6px; padding:0 6px; margin:2px 4px 2px 0; }
  .warn { margin:8px 0 0; padding-left:18px; font-size:13px; color:#9a5b00; }
  .dl { margin:10px 0 0; font-size:13px; }
  .missing { padding:40px; text-align:center; color:var(--muted); }
</style>
</head>
<body>
<header>
  <h1>${esc(channel)}: preview gallery</h1>
  <p>${cards.length} package(s), built ${built}. Review here before uploading; nothing on this page is on YouTube yet.</p>
</header>
<main>
${section('long', 'Long videos')}
${section('short', 'Shorts')}
${cards.length ? '' : '<p>No packages found.</p>'}
</main>
</body>
</html>
`,
);
console.log(`✅ ${join(outDir, 'index.html')} (${cards.length} package(s))`);
