import type { Place } from './hall-types';

// The ring of force that goes out over the floor from whoever lets their signature go (OR-14388): the rules ask of it
// whom it has come to, and the page draws it there. It is by itself so that the page does not carry the rules with it.
export class HallWave {
  // How far out it is at first and at the last, in squares; how long it takes, in seconds; and how much less far it
  // goes up and down the picture than across it, as every ring on the floor is drawn.
  static readonly is = { from: 0.66, far: 7.5, lasts: 0.52, tall: 0.62 } as const;
  // How far out it is, from 0 to 1 of its time: soon out, and then slower.
  static wide(part: number): number {
    const { from, far } = this.is;
    return from + (far - from) * (1 - (1 - Math.min(1, part)) ** 3);
  }
  // How far out it has to be to come to a place, so far from where it began.
  static to([x, y]: Place): number { return Math.hypot(x, y / this.is.tall); }
}
