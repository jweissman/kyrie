import type { Place } from './hall-types';

// The sphere that goes out from whoever lets their signature go (OR-14414), where it meets the floor: the rules ask of
// it whom its skin has come to, and the page draws it there. It is by itself so that the page does not carry the rules
// with it.
export class HallWave {
  // How far out it is at first, in squares; how many seconds it takes for each square that it goes; how much less far
  // it goes up and down the picture than across it, as every ring on the floor is drawn; and for how long it is drawn
  // in, before it goes, how long after the first a second goes, and how long and how far out one stands.
  static readonly is = { from: 0.5, pace: 0.085, tall: 0.62, draws: 0.34, follows: 0.42, stands: 3.2,
    wall: 3 } as const;
  static lasts(far: number): number { return far * this.is.pace; }
  // How far out it is, from 0 to 1 of its time: soon out, and then slower.
  static wide(part: number, far: number): number {
    const { from } = this.is;
    return from + (far - from) * (1 - (1 - Math.max(0, Math.min(1, part))) ** 2);
  }
  // How far out it has to be to come to a place, so far from where it began.
  static to([x, y]: Place): number { return Math.hypot(x, y / this.is.tall); }
}
