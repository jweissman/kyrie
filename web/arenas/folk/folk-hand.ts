import type { Point } from 'kyr-cartographer';
import type { Goer } from './folk-gait';
import type { Flight, Job, Place, Soul, Stand, Step, Trade } from './folk-types';
import type { Load, Work } from './works';

// Somebody of a town as they are now, by plain values: what is told here is all that anybody draws them by. floor:
// where they are, and to: of one on a stair, the floor they go on to; up: how high they are over their floor, in
// squares, and rose: a tick ago. was: where they were then. does: what they are at, for how long, and for how long
// yet, in seconds; takes: so far of the way in taking something up, or setting it down; bears: what they carry. looks:
// which way the head is turned, from -1, the left, to 1. within: indoors.
export interface Someone extends Goer { soul: Soul; floor: string; to?: string | undefined; was: Point; up: number;
  rose: number; looks: number; within: boolean;
  does?: { what: Work | 'stands'; since: number; left: number } | undefined;
  takes?: { what: Load; part: number } | undefined; bears?: Load | undefined }
// And what they have in mind: the steps before them, the first of them now; the work they have spoken for, and how
// many of its things are in their hands; the cart they push.
export interface Hand extends Someone { trade: Trade; post: Place; steps: Step[]; job?: Job | undefined; has: number;
  barrow?: Barrow | undefined; asks?: Hand | undefined; way: Point[]; aim?: Stand | undefined; stuck: number;
  climbs?: { flight: Flight; part: number; lasts: number } | undefined }
// A cart of two wheels, which stands at its place or goes before whoever pushes it.
export interface Barrow extends Goer { place: Place; floor: string; was: Point; by?: Hand | undefined }
