// Generate a story.json from a one-line idea with a (free-tier) LLM, validate it, and retry with
// the validation errors until it passes.
//
// Usage:
//   tsx scripts/generate-story.ts --idea "Pip loses a kite at the park" --provider groq [--world beach] [--model ...] [--out stories/x/story.json]
// Env: GEMINI_API_KEY | GROQ_API_KEY | OPENROUTER_API_KEY (depending on --provider)
//
// NOTE: provider calls are written against the public REST APIs but have not been exercised with
// real keys yet. Model names change often; override with --model or STORY_MODEL.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLDS } from '../src/catalog';
import { parseStory } from '../src/engine/schema';
import { SCHEMA_EXAMPLE, buildVocabulary } from './vocab';

const args = process.argv.slice(2);
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const idea = opt('idea');
const provider = (opt('provider') ?? 'groq') as 'gemini' | 'groq' | 'openrouter';
const DEFAULT_MODELS = { gemini: 'gemini-2.5-flash', groq: 'llama-3.3-70b-versatile', openrouter: 'meta-llama/llama-3.3-70b-instruct:free' };
const model = opt('model') ?? process.env.STORY_MODEL ?? DEFAULT_MODELS[provider];

const worldId = opt('world') || undefined; // omit = let the LLM pick any registered world
if (!idea) {
  console.error('Usage: tsx scripts/generate-story.ts --idea "..." [--provider gemini|groq|openrouter] [--world id] [--model m] [--out path]');
  process.exit(2);
}
if (worldId && !WORLDS[worldId]) {
  console.error(`Unknown world "${worldId}". Registered: ${Object.keys(WORLDS).join(', ')}`);
  process.exit(2);
}
// One complete example story, preferably set in the requested world.
const EXAMPLES: Record<string, string> = { park: 'pip-runaway-balloon', beach: 'pip-and-the-kite' };
const example = EXAMPLES[worldId ?? 'park'] ?? EXAMPLES.park;

const system = [
  readFileSync(join(root, 'prompts', 'story.md'), 'utf8'),
  '## SCHEMA',
  SCHEMA_EXAMPLE,
  buildVocabulary(worldId),
  '## EXAMPLE STORY (follow its level of detail)',
  readFileSync(join(root, 'stories', example, 'story.json'), 'utf8'),
].join('\n\n');

type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

const call = async (messages: Msg[]): Promise<string> => {
  if (provider === 'gemini') {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error('GEMINI_API_KEY is not set');
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: messages[0].content }] },
        contents: messages.slice(1).map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { responseMimeType: 'application/json', temperature: 0.9 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
    const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  }
  const url = provider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
  const key = provider === 'groq' ? process.env.GROQ_API_KEY : process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error(`${provider === 'groq' ? 'GROQ_API_KEY' : 'OPENROUTER_API_KEY'} is not set`);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages, temperature: 0.9, response_format: { type: 'json_object' } }),
  });
  if (!res.ok) throw new Error(`${provider} ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return j.choices?.[0]?.message?.content ?? '';
};

const extractJson = (text: string) => {
  const s = text.indexOf('{');
  const e = text.lastIndexOf('}');
  if (s < 0 || e < 0) throw new Error('no JSON object in the reply');
  return JSON.parse(text.slice(s, e + 1));
};

const messages: Msg[] = [
  { role: 'system', content: system },
  { role: 'user', content: `Write a new story about: ${idea}${worldId ? `\nSet it in world "${worldId}" (story.world = "${worldId}").` : ''}` },
];
for (let attempt = 1; attempt <= 4; attempt++) {
  console.log(`✍  attempt ${attempt} (${provider} / ${model})`);
  const reply = await call(messages);
  let errors: string[];
  let story;
  try {
    ({ story, errors } = parseStory(extractJson(reply)));
  } catch (e) {
    errors = [(e as Error).message];
  }
  if (story) {
    const slug = story.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    const out = opt('out') ?? join('stories', slug, 'story.json');
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(story, null, 2) + '\n');
    console.log(`✅ wrote ${out}`);
    process.exit(0);
  }
  console.warn(`✗ invalid story:\n - ${errors.slice(0, 15).join('\n - ')}`);
  messages.push({ role: 'assistant', content: reply }, { role: 'user', content: `That story has these problems. Fix them and return the full corrected JSON only:\n- ${errors.slice(0, 30).join('\n- ')}` });
}
console.error('Gave up after 4 attempts.');
process.exit(1);
