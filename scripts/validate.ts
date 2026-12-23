// Usage: tsx scripts/validate.ts stories/<name>/story.json [more...]
import { readFileSync } from 'node:fs';
import { parseStory } from '../src/engine/schema';

export const loadStory = (path: string) => {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    return { errors: [`${path}: not valid JSON (${(e as Error).message})`] };
  }
  return parseStory(raw);
};

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/validate.ts');
if (isMain) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error('Usage: tsx scripts/validate.ts <story.json> [...]');
    process.exit(2);
  }
  let bad = 0;
  for (const f of files) {
    const { story, errors } = loadStory(f);
    if (errors.length) {
      bad++;
      console.error(`✗ ${f}`);
      errors.forEach((e) => console.error(`   - ${e}`));
    } else {
      const total = story!.scenes.reduce((s, sc) => s + sc.duration, 0);
      console.log(`✓ ${f}: "${story!.title}" — ${story!.scenes.length} scenes, ${total.toFixed(1)}s`);
    }
  }
  process.exit(bad ? 1 : 0);
}
