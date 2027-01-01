import type { Point } from '../effect-types';

// A place on the pane of a shield: so far aside of its middle, to the right of whoever stands behind it, and up.
export type OnPane = readonly [aside: number, up: number];

// The shape of a shield of force, in squares (OR-14335): as tall as whoever it is before but for the head and the
// feet, a little hollow along the top, drawn in to a point, and bowed about them as a piece of a wide tub is. Whoever
// draws it has it from here, the card's program as well (wardBody).
export class WardShape {
  // half: how far to either side. top, foot: how far over and under the middle of it. high: how high that is over the
  // floor. bow: how far off the middle of its bow is. thick: how thick it is.
  static readonly is = { half: 0.43, top: 0.56, foot: 0.74, high: 0.88, bow: 0.8, thick: 0.07, horn: 0.07 } as const;
  // How far before them it stands: an arm's length.
  static readonly off = 0.56;
  // How far off the middle of the round is that either edge is a part of, below.
  static get round(): number {
    const { half, foot } = this.is;
    return (foot * foot - half * half) / (2 * half);
  }
  // The same numbers, and the round, as a program of the card has them.
  static get told(): readonly string[] {
    const { half, top, foot, high, bow, thick, horn } = this.is;
    return [half, top, foot, high, bow, thick, horn, this.round].map(x => x.toFixed(4));
  }
  // How far to either side it goes at a height.
  static wide(up: number): number {
    const { is: { half }, round } = this;
    return up >= 0 ? half : Math.sqrt(Math.max(0, (round + half) ** 2 - up * up)) - round;
  }
  // Its edge, from the left of the top round by the right.
  static readonly edge: readonly OnPane[] = WardShape.edges();
  private static edges(): OnPane[] {
    const { half, top, foot, horn } = this.is, over: OnPane[] = [];
    for (let i = 0; i <= 6; i++) { const x = (i / 3 - 1) * half; over.push([x, top + horn * (x / half) ** 2]); }
    const sides = Array.from({ length: 8 }, (_, i) => -foot * ((i + 1) / 8));
    return [...over, [half, 0], ...sides.map((up): OnPane => [this.wide(up), up]),
      ...sides.slice(0, -1).reverse().map((up): OnPane => [-this.wide(up), up]), [-half, 0]];
  }
  // Where a place on it is on the screen, from where it stands on the floor, in squares, up being more; way: which way
  // it faces, a length of one.
  static put([aside, up]: OnPane, [x, y]: Point, deep = 0): Point {
    const { bow, high } = this.is, turn = aside / bow, [c, s] = [Math.cos(turn), Math.sin(turn)], round = bow - deep;
    const across = (x * c - y * s) * round - x * bow, down = (y * c + x * s) * round - y * bow;
    return [across, high + up - down];
  }
}
