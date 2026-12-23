// Shared action sets. Movement, sitting, bouncing, attaching and the like are handled by the engine
// for any character that lists them. A module only decides the pose.
import type { ActionDef } from './types';

export const MOVE_ACTIONS: Record<string, ActionDef> = {
  walk: { help: 'walk to `to`', move: true },
  run: { help: 'run to `to`', move: true },
  hop_walk: { help: 'happy bouncy walk to `to`', move: true },
  jump: { help: 'jump in place, or to `to`', dur: 0.6, sfx: 'boing', move: true },
  jump_over: { help: 'high jump to `to` (over something)', dur: 0.75, sfx: 'boing', move: true },
  hop_out: { help: 'jump off whatever you are riding/sitting on, to `to`', dur: 0.7, sfx: 'boing', move: true },
};

export const PERSON_ACTIONS: Record<string, ActionDef> = {
  idle: { help: 'stand still, breathing' },
  ...MOVE_ACTIONS,
  ride: { help: 'board a ride at `target` (e.g. cart.seat1)', dur: 0.6, attach: true },
  reach_up: { help: 'stretch an arm up high' },
  point: { help: 'point toward `target`' },
  buy: { help: 'take `item` from a stall (item goes to the hand)', dur: 0.9, sfx: 'ding' },
  give: { help: 'hand `item` to `target`', dur: 0.9, sfx: 'chime' },
  tie: { help: 'tie `item` to `target` (e.g. a balloon to a puppy collar)', dur: 1.0 },
  catch: { help: 'arms out to catch' },
  laugh: { help: 'laugh', sfx: 'giggle', face: 'laugh' },
  cry: { help: 'cry, hands to face', face: 'sad' },
  nod: { help: 'nod yes', dur: 1.0 },
  shake_head: { help: 'shake head no', dur: 1.0 },
  cheer: { help: 'cheer with arms waving', face: 'laugh' },
  wave: { help: 'wave hello' },
  look_up: { help: 'look up at the sky' },
  look_around: { help: 'look left and right' },
  sit: { help: 'sit on the seat nearest `to`', move: true },
  sleep: { help: 'fall asleep (seated or standing)', face: 'sleep', sfx: 'snore' },
  crouch: { help: 'crouch down low' },
  hug: { help: 'kneel with open arms toward `target`' },
  wheee: { help: 'arms up, thrilled (on rides)', face: 'laugh' },
  surprised: { help: 'startled hop back', dur: 0.5, face: 'surprised' },
  dance: { help: 'happy dance', face: 'happy' },
  fly: { help: 'superhero flight to `to` (arms forward)', move: true, sfx: 'whoosh' },
  strike_pose: { help: 'heroic pose, fists on hips' },
};

export const PET_ACTIONS: Record<string, ActionDef> = {
  idle: { help: 'stand, tail wagging' },
  sit: { help: 'sit down' },
  walk: MOVE_ACTIONS.walk,
  run: MOVE_ACTIONS.run,
  hop_walk: MOVE_ACTIONS.hop_walk,
  jump: MOVE_ACTIONS.jump,
  jump_over: MOVE_ACTIONS.jump_over,
  leap: { help: 'leap through the air to `to` (can reach air anchors)', dur: 0.55, sfx: 'boing', move: true },
  float: { help: 'lifted off the ground by a balloon/kite for `dur`', dur: 2.0, sfx: 'slide_up', move: true },
  bump: { help: 'bump into `target`', dur: 0.7, sfx: 'thud' },
  laugh: { help: 'giggle and wiggle', sfx: 'giggle', face: 'laugh' },
  sad: { help: 'droopy ears, head down', face: 'sad' },
  look_up: { help: 'look up' },
  bark: { help: 'bark', dur: 0.6, sfx: 'bark' },
  hop: { help: 'excited hops in place' },
  ride: { help: 'board a ride at `target` (e.g. cart.seat2)', dur: 0.6, attach: true },
  held: { help: 'jump into `target` arms (e.g. hero.arms)', dur: 0.35, attach: true },
  lap: { help: 'curl up on `target` lap (e.g. hero.lap)', dur: 0.5, attach: true },
  sleep: { help: 'curl up asleep', face: 'sleep', sfx: 'snore' },
  give: { help: 'hand `item` (from mouth) to `target`', dur: 0.9, sfx: 'chime' },
  dig: { help: 'dig in the sand/ground' },
};

export const FLOATER_ACTIONS: Record<string, ActionDef> = {
  attach: { help: 'move to `target` (who.handB / who.collar / who.mouth)', dur: 0.35, attach: true },
  float_away: { help: 'float away to `to`', dur: 4.0, move: true },
  drift_to: { help: 'drift to `to`', dur: 3.0, move: true },
  hover: { help: 'bob in place', move: true },
};
