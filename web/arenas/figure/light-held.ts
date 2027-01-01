import type { Body } from '../arena-painter';
import { Joints } from './joints';
import { Moves, type Move } from './moves';
import { PersonPlayed } from './played';
import { Space, type V } from './space';
import { Stances } from './stances';

// What is held up in the free hand, the left, as a light is: where the fingers shut on it. Told once here for whoever
// draws the hand and for whatever is drawn in it, by the same pose as the body in the round has (Stances.raised).
export class LightHeld {
  // On the floor under it, from the middle of their feet; and how far up the page from there it is seen. In squares.
  static by({ facing, gone, pace }: Pick<Body, 'facing' | 'gone' | 'pace'>): { off: [number, number]; up: number } {
    const [x, y, z] = this.at(gone, pace), c = Math.cos(facing), s = Math.sin(facing);
    const across = (c * x - s * y) / 100, down = (s * x + c * y) / 100;
    return { off: [across, down], up: z / 100 * Space.rise + down * (1 - Space.flat(z)) };
  }
  // Between the movements as the body is (PersonPlayed.pose).
  private static at(gone: number, pace: number): V {
    const { walk, run } = PersonPlayed.paces;
    if (pace > run) { return this.grip('run', gone); }
    return pace < walk ? Space.between(this.grip('stand', 0), this.grip('walk', gone), pace / walk)
      : Space.between(this.grip('walk', gone), this.grip('run', gone), (pace - walk) / (run - walk));
  }
  private static grip(move: Move, part: number): V {
    const { hand, end } = new Joints(0, Stances.of('easy free empty light', move, Moves.of(move, part))).arms[0];
    return Space.between(hand, end, 0.55);
  }
}
