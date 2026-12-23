// Plug-in contracts. Every character, prop and world is one module implementing one of these,
// registered in src/catalog/index.ts. The engine, the validator, the music and the LLM vocabulary
// all read from the registry, so a new module is usable by stories as soon as it is registered.
import type React from 'react';
import type { Face, SfxId } from '../engine/schema';
import type { Frame, EvalCtx } from '../engine/evaluate';
import type { Norm } from '../engine/story';

export type Pt = [number, number];

export type ActionDef = {
  help: string; // one line, shown to story writers and LLMs
  dur?: number; // default length in seconds (omit = until the next action / by distance)
  sfx?: SfxId; // sound played when the action starts
  face?: Face; // face the action sets
  move?: boolean; // moves under its own power (ends any attachment)
  attach?: boolean; // attaches to `target` (ride, held, lap, attach, splat)
};

export type Outfit = {
  hat?: 'cap' | 'sunhat' | 'bow' | 'crown' | 'party' | 'helmet' | 'none';
  hatColor?: string;
  cape?: string; // cape color
  mask?: string; // eye-mask color
  emblem?: 'star' | 'bolt' | 'heart' | 'none';
};

export type DrawProps = { f: Frame; t: number; night: number; color?: string; outfit?: Outfit };

export interface EntityModule {
  kind: string; // the cast "kind" stories use
  label: string;
  category: 'character' | 'prop';
  rig: 'biped' | 'quadruped' | 'none'; // bipeds walk with a bob; quadrupeds can leap to air anchors
  description: string;
  actions: Record<string, ActionDef>;
  points: string[]; // attachment points this entity offers to others
  scale?: number; // drawing scale (1 = adult stickman size)
  speeds?: Partial<Record<'walk' | 'run' | 'hop_walk', number>>; // px/s
  supportsOutfit?: boolean;
  requires?: string[]; // world features needed (e.g. "track")
  z: number; // draw order (higher = in front)
  // Resting origin y (feet for characters). Default: ground.
  groundY?: (ground: number) => number;
  // Which point on the parent this entity attaches to by default.
  attachPointFor?: (parentKind: string, action: string) => string;
  // Character pose for the current action (stored in frame.pose). Optional y nudge for grounding.
  pose?: (c: EvalCtx) => { pose: unknown; dy?: number };
  // Full custom evaluation (props). Receives the frame prefilled from the previous state.
  evaluate?: (c: EvalCtx) => Frame;
  // Attachment point in local coordinates (before facing/scale/rotation).
  localPoint: (f: Frame, name: string) => Pt;
  // Draw at the origin, facing right; the renderer applies position, rotation, facing and scale.
  // Set drawsInWorld for things that draw in world coordinates themselves (e.g. strings).
  Draw: React.FC<DrawProps>;
  drawsInWorld?: boolean;
}

export type Anchor = { x: number; y?: number; note: string };

export type Track = {
  pts: [number, number][];
  startX: number;
  endX: number;
  y: (x: number) => number;
  angle: (x: number) => number;
  rideX: (p: number) => number;
  rideNote: string;
};

export type LayerProps = { L: number; t: number; n: Norm };

export interface WorldModule {
  id: string;
  label: string;
  description: string;
  locations: Record<string, { x: number; label: string }>;
  anchors: Record<string, Anchor>;
  seats: { x: number; seatY: number }[]; // places characters can `sit`
  features: string[]; // e.g. ["track"]
  track?: Track;
  // Parallax layers, back to front. Far/mid move slower than the camera.
  Sky: React.FC<{ L: number; t: number }>;
  Far: React.FC<LayerProps>;
  Mid: React.FC<LayerProps>;
  Ground: React.FC<LayerProps>; // ground-level scenery (moves with the camera)
  Front?: React.FC<LayerProps>; // drawn over characters (foreground details)
  defaultCast?: Record<string, string>; // suggested start anchors per kind, for docs
}
