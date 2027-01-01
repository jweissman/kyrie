import type { Point } from 'kyr-cartographer';
import type { Load, Work } from './works';

export type Sort = 'man' | 'woman' | 'child' | 'guard' | 'dog' | 'cat' | 'horse';
// Where one stands, and which way one faces there.
export interface Stand { floor: string; at: Point; facing: number }
// So many of each thing, by its name.
export type Stock = Record<string, number>;
// A place where work is done, by plain values. role: what it is, by which the table says what it gives and wants
// (trades.json, in the shape of DR-671). has: what lies there. keeper: where whoever keeps it stands. wide: how far
// round it nobody walks, where it is a thing that stands there. enters: one is indoors there. lies: where what it has
// is seen.
export interface Place extends Stand { id: string; role: string; has?: Stock; keeper?: Stand; wide?: number; enters?: true;
  lies?: { at: Point; facing: number } }
// A stair: where one sets foot on it on either floor, and how much higher the second is than the first, in squares.
export interface Flight { from: Landing; to: Landing; rises: number }
export interface Landing { floor: string; at: Point }
// Somebody of a town: of what sort, which of those they are, by any number, and by what trade they live. post: the
// place that they keep or rest at, by its id.
export interface Soul { id: string; of: Sort; n: number; trade: string; post: string }
// A crane: where its arm turns, how long that is, and the two places that it goes between, by id; and its wheel, and
// where those stand who walk in it.
export interface Crane { floor: string; at: Point; long: number; from: string; to: string; net: string; wheel: Stand;
  treads: readonly Stand[] }
// A town, or a part of one: nothing that its people do is known but by this.
export interface Town { places: readonly Place[]; flights: readonly Flight[]; souls: readonly Soul[]; crane?: Crane }

// How much of a thing a role would have: the most it holds, and at how many or fewer it asks for more. within, as a
// place that is made is read by, is left to whoever makes it (PlaceTraditions).
export interface Wish { within?: number; holds: number; asks: number }
// What one who lives by a trade does for others: brings a thing from one kind of place to another, so many at a time.
export interface Chore { from: string; to: string; good: string; load: Load; many?: number }
// keeps: the kind of place they stand at and see to. minds: what they come to ask after when it has not come for so
// many seconds, and whom they ask. hooks: at which end of a crane they make its net fast, or loose it. rests: what
// they do while nothing waits for them.
export interface Trade { chores?: Chore[]; keeps?: string; seals?: { from: string; to: string; every: number; tenth: string };
  treads?: true; hooks?: 'from' | 'to'; carts?: { good: string; to: string };
  minds?: { role: string; good: string; after: number; asks: string }; rests: (Work | 'stands')[] }
export interface Job { good: string; from: Place; to: Place; many: number; load: Load }
// What has come of a thing done.
export type Act = 'lifts' | 'lays' | 'seals' | 'hooks' | 'takes hold' | 'lets go' | 'unloads' | 'asks';
// One thing somebody is about: the name of its end, for whoever would say what they do; and where it is gone to, or
// what is done there and for how long. idle: they would leave it for any work.
export interface Step { end: string; to?: Stand; does?: Work | 'stands'; lasts?: number; stoops?: 'takes' | 'sets';
  act?: Act; idle?: true; indoors?: true }
