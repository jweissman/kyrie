import type { CombatEvent, Fighter } from '../model';

// A place on the floor of a hall, in squares across and down.
export type Place = readonly [x: number, y: number];
// The floor as it is walked on, told by whoever has it: where a body so wide stands that would be at a place, put out
// of whatever stops it; whether a thing that flies could go straight from one place to another; and how many squares
// there are across and down, where a way is to be found about it.
export interface Ground { stood(at: Place, round: number): Place; clear(from: Place, to: Place): boolean;
  readonly size?: Place }
// Somebody in the hall: what the rules know of them; where they stand, and how wide they are, from their middle; and
// how far they go in a second. lane: how far to a side of the common way it keeps, across and down, so that many do not
// go in file. mends: a figure for practice, which is whole again when it is down.
export interface Body { fighter: Fighter; at: Place; round: number; pace: number; lane?: Place;
  mends?: true }
// A spell that goes off by itself (DR-683): how many rounds from one casting to the next; how far it reaches, in
// squares; and how far it flies in a second.
export interface Slot { ability: string; every: number; reach: number; pace: number }
// A spell let go by the hand and not by itself: so many bolts of it at once, over so much of a turn.
export interface Signature extends Slot { many: number; spread: number }
// What a hand does in a tick besides walking. strikes: a blow. signs: the signature, toward a place. sees: how far is
// seen each way from whoever plays, in squares, when that has changed; no spell goes off by itself at what is not seen.
export interface Hand { strikes?: true; signs?: Place; sees?: Place }
// A bolt goes after somebody (to), or straight on (toward).
export interface Bolt { id: number; ability: string; to?: string; toward?: Place; at: Place; left: number;
  pace: number }
// What happened in a tick, for whoever draws it. signs: the signature let go, and how many seconds until the next.
// rules: what the rules say of it, as in any fight of the game.
export type Happening =
  | { kind: 'looses'; bolt: number; ability: string; by: string; to?: string; toward?: Place; at: Place }
  | { kind: 'signs'; rests: number }
  | { kind: 'lands'; bolt: number; on: string; at: Place }
  | { kind: 'stopped'; bolt: number; by: 'wall' | 'reach' | 'nobody'; at: Place }
  | { kind: 'swings' | 'falls' | 'mends'; who: string }
  | { kind: 'rules'; event: CombatEvent };
export type Receipt = Happening & { tick: number };
