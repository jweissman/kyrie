import type { V } from './space';

// Lengths that hang one from another: where each begins at rest, with the end of the last; and the bones that they are.
export interface Chain { places: readonly V[]; bones: readonly number[]; round: number }
// How a body of any kind is put together, for whoever would have it fall (LooseBody), with every place as it is at
// rest. trunk: the bones behind and before, and how round it is there; limbs: two that hang on it behind and then two
// before, the left of each first, and by where those begin the trunk is known; head, tail: from before, and from
// behind. with: those bones that go with another; all that are not named go with the fore part of it.
export interface Jointed { trunk: { behind: number; before: number; round: number };
  limbs: readonly [Chain, Chain, Chain, Chain]; head: Chain; tail?: Chain;
  with?: readonly (readonly [bone: number, on: number])[] }
// One who is thrown, as it is told to whoever draws them (HallThrown): by a number of their own; for how many
// milliseconds; along the floor, which way and how many squares, and for how many milliseconds off it; where they have
// come to, from where they were struck, and how high they are just now, in squares; and since when they get up again.
// from: how high they were as it began; held: they are in somebody's hands, and hang there.
export interface Thrown { id: number; since: number; way: readonly [number, number]; far: number; lasts: number;
  on: readonly [number, number]; up: number; high: number; rises?: number; from?: number;
  held?: true }
