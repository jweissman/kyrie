import { Turned, type Point, type Strip } from 'kyr-cartographer';

// The letter that lies on the king's altar, by itself: two folds of it, and the wax that holds them.
export class LetterDrawn {
  private static readonly size: Point = [0.58, 0.4];
  // A little askew, as it was put down.
  private static readonly turn = -0.16;
  private static at(this: void, x: number, y: number): Point {
    const [c, s] = [Math.cos(LetterDrawn.turn), Math.sin(LetterDrawn.turn)];
    return [x * c - y * s, x * s + y * c];
  }
  static strip(unit = 48): Strip {
    const [w, h] = this.size, { at } = this, [l, r, t, b] = [-w / 2, w / 2, -h / 2, h / 2];
    return Turned.strip({ unit, reach: 0.36, high: 0.05, light: [1.1, 1.08, 1.02] }, on => {
      on.shape([at(l, t), at(r, t), at(r, b), at(l, b)], { colour: [226, 212, 176], high: 0.035 });
      // Its flap, which comes down to the seal, and the shade of the edge of that.
      on.shape([at(l, t), at(r, t), at(0.02, 0.05), at(-0.02, 0.05)], { colour: [150, 134, 100], high: 0.036 });
      on.shape([at(l + 0.02, t), at(r - 0.02, t), at(0, 0.02)], { colour: [240, 229, 198], high: 0.038 });
      on.round(...at(0, 0.03), 0.078, { colour: [150, 24, 26], high: 0.06 });
      on.round(...at(-0.01, 0.018), 0.045, { colour: [196, 48, 44], high: 0.066 });
    });
  }
}
