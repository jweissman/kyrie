import type { Point } from 'kyr-cartographer';
import type { Shown } from '../../effects/spells/fire-parts';
import type { Piece } from '../../effects/spells/piece';

// Fire on the floor of a place of solids, by what stands there (OR-14437): none burns within it, and what burns behind
// it or up against its side is behind it. A solid's top is drawn a little further off than its foot is (solid-shader),
// so that a flame there would be seen over it.
export class HallBehind {
  // How far about a flame is looked, and how far north for where what stands there begins; and how far behind that the
  // flame is put: all in squares.
  private static readonly about: readonly Point[] = [[0, 0.3], [-0.4, 0], [0.4, 0]];
  private static readonly looks = { each: 0.25, most: 4, back: 0.4 } as const;
  static of(all: Shown, stopped: (at: Point) => boolean): Shown {
    return { ...all, under: all.under.filter(p => p.of !== 'fireFloor' || !stopped(p.at)),
      among: all.among.flatMap(p => p.of === 'flame' && !(p.up && p.up > 0.1) ? HallBehind.put(p, stopped) : [p]) };
  }
  private static put(one: Piece, stopped: (at: Point) => boolean): Piece[] {
    const { at, at: [x, y] } = one;
    if (stopped(at)) { return []; }
    let row = one.row ?? y;
    for (const [a, b] of HallBehind.about) {
      if (stopped([x + a, y + b])) { row = Math.min(row, HallBehind.back([x + a, y + b], stopped)); }
    }
    return [row === one.row ? one : { ...one, row }];
  }
  private static back([x, y]: Point, stopped: (at: Point) => boolean): number {
    const { each, most, back } = HallBehind.looks;
    let off = 0;
    while (off < most && stopped([x, y - off])) { off += each; }
    return y - off - back;
  }
}
