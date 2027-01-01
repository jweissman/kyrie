import type { Pose } from './joints';

// A moment of what is done with a weapon, as numbers that go evenly into those of the next: how far round from before
// them the right hand is, to the right, how high and how far out; which way the blade stands from it, round and up; how
// far the chest is turned, to the right, and bent, the hips let down and brought to a side; how far the left arm is
// flung back for a counterweight, or held out before them, below nothing; how far the left foot is off the floor; and
// how much of them is given to it. both: how much the left hand has hold too.
export type Held = readonly [round: number, high: number, out: number, to: number, rise: number, twist: number,
  lean: number, down: number, sway: number, left: number, step: number, given: number, both: number];
// Such moments, one after another, each by when it is.
export type Track = readonly (readonly [when: number, Held])[];

// How the arts of arms are held (DR-737, OR-14369), beside the plain stroke (Wields): planted behind a shield; at a
// full run with the blade trailing; a blow turned; once round with all of their weight; and a leap, which ends in a
// stroke from over the head.
export class ArtsHeld {
  static readonly planted: Held = [0.62, 66, 27, 0.05, 0.42, 0.4, 0.15, 10, 0, -0.75, 0, 1, 0];
  static readonly charges: Held = [1.55, 76, 35, 1.95, 0.3, 0.45, 0.26, 3, 0, 0, 0, 0.95, 0];
  // The blade across them, its point up, as the blow comes upon it.
  static readonly turned: Held = [-0.3, 94, 31, -1.45, 0.55, -0.35, -0.06, 7, -1.5, -0.3, 4, 1, 0];
  // Drawn back, and held out at its full length while they go round; and after it.
  static readonly round: readonly [Held, Held, Held] = [
    [2.2, 74, 28, 2.7, 0.05, 0.85, 0.06, 10, 2, 0.6, 3, 1, 0], [1.35, 73, 40, 1.4, 0, 0.15, 0.16, 12, 0, 1, 0, 1, 0],
    [-0.5, 64, 32, -1, -0.15, -0.6, 0.2, 9, -1.5, 0.8, 0, 1, 0]];
  // By parts of the time that they are off the floor.
  static readonly leap: Track = [[0.14, [2.2, 56, 27, 2.6, 0, 0.35, 0.3, 9, 0, 0.6, 0, 1, 0]],
    [0.5, [0.7, 114, 12, 3.1, 0.9, 0.25, -0.24, 0, 0, 0.9, 0, 1, 0.6]],
    [0.84, [0.6, 116, 11, 3.1, 0.95, 0.2, -0.16, 0, 0, 0.9, 0, 1, 0.6]],
    [1, [0.1, 62, 38, 0.2, -0.3, -0.1, 0.5, 15, 0, 0.6, 0, 1, 0.6]]];
  static readonly landed: Held = [0, 36, 33, 0, -0.65, -0.2, 0.56, 20, 0, 0.9, 0, 1, 0.4];
  // Their legs while they are off the floor: one knee before them and the other foot behind. much: from 0 to 1.
  static tucked([one, other]: Pose['feet'], much: number): Pose['feet'] {
    const less = 1 - much;
    return [{ ahead: one.ahead * less + 15 * much, up: (one.up ?? 0) * less + 19 * much, wide: 3, toe: 0.25 * much },
      { ahead: other.ahead * less - 20 * much, up: (other.up ?? 0) * less + 15 * much, wide: 4, toe: -0.8 * much }];
  }
}
