import type { Body } from '../arena-painter';
import type { Carriage } from './carriage';
import { Halts } from './halts';
import { Joints, type Pose } from './joints';
import type { Move } from './moves';
import { PersonPlayed } from './played';
import { Space, type V } from './space';
import { Stances } from './stances';

// What is held up in the free hand, the left, as a light is: where the fingers shut on it. Told once here for whoever
// draws the hand and for whatever is drawn in it, by the same pose as the body in the round has (Stances.raised).
export class LightHeld {
  private static readonly stance = 'easy free empty light';
  // On the floor under it, from the middle of their feet; and how far up the page from there it is seen. In squares.
  // Of somebody whose weight comes after them, it is where that has the hand, as they stop, turn about and lean.
  static by({ facing, gone, pace, swing, lies, borne }: Pick<Body, 'facing' | 'gone' | 'pace' | 'swing' | 'lies'
    | 'borne'>): { off: [number, number]; up: number } {
    if (!borne?.isDrawn || lies) { return this.seen(this.at(gone, pace), facing); }
    return this.seen(swing ? this.at(borne.gone, borne.pace) : this.borne(borne), borne.facing, borne.leans);
  }
  private static seen([x, y, z]: V, facing: number, [east, south]: readonly [number, number] = [0, 0]):
    { off: [number, number]; up: number } {
    const c = Math.cos(facing), s = Math.sin(facing), high = z / 100;
    const across = (c * x - s * y) / 100 + east * high, down = (s * x + c * y) / 100 + south * high;
    return { off: [across, down], up: high * Space.rise + down * (1 - Space.flat(z)) };
  }
  // As PersonPlayed has the whole of them.
  private static borne(by: Carriage): V {
    const { stops, turns, mixes, gone, pace, lent } = by;
    let now = stops ? this.fingers(Halts.at(this.stance, stops.from / Halts.steps, stops.part)) : this.at(gone, pace);
    if (lent && mixes < 1) { now = Space.between(lent, now, Halts.eased(mixes)); } else if (turns) {
      now = Space.between(now, this.fingers(Halts.about(this.stance)), turns);
    }
    return by.hand = now;
  }
  // Between the movements as the body is (PersonPlayed.pose).
  private static at(gone: number, pace: number): V {
    const { walk, run } = PersonPlayed.paces;
    if (pace > run) { return this.grip('run', gone); }
    return pace < walk ? Space.between(this.grip('stand', 0), this.grip('walk', gone), pace / walk)
      : Space.between(this.grip('walk', gone), this.grip('run', gone), (pace - walk) / (run - walk));
  }
  private static grip(move: Move, part: number): V { return this.fingers(Stances.at(this.stance, move, part)); }
  private static fingers(pose: Pose): V {
    const { hand, end } = new Joints(0, pose).arms[0];
    return Space.between(hand, end, 0.55);
  }
}
