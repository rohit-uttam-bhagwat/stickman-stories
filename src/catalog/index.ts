// THE CATALOG. Register new characters, props and worlds here. Everything else
// (validation, vocabulary, rendering, music cues, LLM prompts) picks them up automatically.
import { kid, stickman } from './characters/stickman';
import { puppy } from './characters/puppy';
import { cart } from './props/cart';
import { balloon, kite } from './props/floater';
import { icecream } from './props/icecream';
import type { EntityModule, WorldModule } from './types';
import { beach } from './worlds/beach';
import { park } from './worlds/park';

export const ENTITIES: Record<string, EntityModule> = Object.fromEntries(
  [stickman, kid, puppy, balloon, kite, icecream, cart].map((m) => [m.kind, m]),
);

export const WORLDS: Record<string, WorldModule> = Object.fromEntries([park, beach].map((w) => [w.id, w]));

export const entity = (kind: string): EntityModule => {
  const m = ENTITIES[kind];
  if (!m) throw new Error(`Unknown kind "${kind}". Registered: ${Object.keys(ENTITIES).join(', ')}`);
  return m;
};
export const world = (id: string): WorldModule => {
  const w = WORLDS[id];
  if (!w) throw new Error(`Unknown world "${id}". Registered: ${Object.keys(WORLDS).join(', ')}`);
  return w;
};
