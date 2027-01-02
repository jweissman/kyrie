import type { Box, Side } from '../plan-types';
import type { StairShape } from '../stair-shape';
import type { Brush, Colour } from './brush';
import { Dice } from './dice';

// A stair that goes up off a floor: a body of stone that stands there, each step as high as it is, with a low wall on
// either side of it that goes up as they do. What looks to the eye of it, and its shade, are as those of all that stands
// on a floor (Raised).
export class StairUp {
  private static readonly wall = { wide: 0.17, over: 0.36 } as const;
  constructor(private readonly on: Brush, private readonly lies: Brush, private readonly shape: StairShape,
    private readonly floor: Colour) {}
  paint(): void {
    const { on, lies, shape, shape: { at: [x, y, w, h], steps, rise, side }, floor } = this, { wide, over } = StairUp.wall;
    const dice = new Dice(x * 31 + y * 977), toned = (by: number): Colour => [floor[0] * by, floor[1] * by, floor[2] * by];
    lies.box([x - 0.1, y - 0.1, w + 0.3, h + 0.3], { colour: [8, 8, 10], dark: 0.4 }, 0.12);
    const level = side % 2 === 0, high = (i: number): number => (i + 1) / steps * rise * 1.5;
    for (let i = 0; i < steps; i++) {
      const box = this.part(i, [0, 1]), up = high(i), light = dice.between(1.02, 1.16);
      on.box(box, { colour: toned(light), high: up }, 0);
      // The edge that is stepped over, which is worn pale.
      on.box(this.part(i, [0, 0.16]), { colour: toned(light * 1.16), high: up }, 0);
      on.box(this.part(i, [0.9, 1]), { colour: toned(light * 0.72), high: up }, 0);
      for (const aside of [0, 1]) {
        const at: Box = level ? [box[0], y + aside * (h - wide), box[2], wide] : [x + aside * (w - wide), box[1], wide,
          box[3]];
        on.box(at, { colour: toned(1.28 * dice.between(0.95, 1.04)), high: up + over }, 0.02);
      }
    }
  }
  // So much of a step, from the edge where one comes to it.
  private part(step: number, [from, to]: readonly [number, number]): Box {
    const { at: [x, y, w, h], side, steps, long } = this.shape, each = long / steps, a = (step + from) * each;
    const deep = (to - from) * each;
    return ([[x + a, y, deep, h], [x, y + a, w, deep], [x + w - a - deep, y, deep, h], [x, y + h - a - deep, w, deep]] as
      const satisfies Readonly<Record<Side, Box>>)[side];
  }
}
