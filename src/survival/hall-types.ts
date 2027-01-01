import type { CombatEvent, Fighter } from '../model';

// A place on the floor of a hall, in squares across and down.
export type Place = readonly [x: number, y: number];
// The floor as it is walked on, told by whoever has it: where a body so wide stands that would be at a place, put out
// of whatever stops it; and whether a thing that flies could go straight from one place to another.
export interface Ground { stood(at: Place, round: number): Place; clear(from: Place, to: Place): boolean }
// Somebody in the hall: what the rules know of them; where they stand, and how wide they are, from their middle; and
// how far they go in a second. mends: a figure for practice, which is whole again when it is down.
export interface Body { fighter: Fighter; at: Place; round: number; pace: number; mends?: true }
// A spell that goes off by itself (DR-683): how many rounds from one casting to the next; how far it reaches, in
// squares; and how far it flies in a second.
export interface Slot { ability: string; every: number; reach: number; pace: number }
export interface Bolt { id: number; ability: string; to: string; at: Place; left: number; pace: number }
// What happened in a tick, for whoever draws it. rules: what the rules say of it, as in any fight of the game.
export type Happening =
  | { kind: 'looses'; bolt: number; ability: string; by: string; to: string; at: Place }
  | { kind: 'lands'; bolt: number; on: string; at: Place }
  | { kind: 'stopped'; bolt: number; by: 'wall' | 'reach' | 'nobody'; at: Place }
  | { kind: 'swings' | 'falls' | 'mends'; who: string }
  | { kind: 'rules'; event: CombatEvent };
export type Receipt = Happening & { tick: number };
