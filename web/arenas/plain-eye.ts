import type { V } from '../built/built-mesh';
import { ArenaEye } from './arena-eye';
import type { Frame } from './arena-painter';

// A place on the canvas.
export type On = readonly [number, number];

// Where a place at any height is on a plain canvas, by the eye that all storeys are seen with (ArenaEye). focal: how
// far off that is; up: how high the storey is that is stood on.
export class PlainEye {
  private readonly first: On;
  private readonly middle: On;
  private readonly scale: number;
  constructor({ view, points, size }: Pick<Frame, 'view' | 'points' | 'size'>, private readonly focal: number,
    private readonly up: number) {
    const [x, y] = view.view([0, 0]);
    [this.first, this.scale] = [[x * points, y * points], view.scale * points];
    this.middle = [size[0] * points / 2, size[1] * points / 2];
  }
  put([x, y, z]: V): On {
    const { first, middle: [a, b], scale, focal } = this, up = z - this.up, near = focal / (focal - up * scale);
    return [a + (first[0] + x * scale - a) * near, b + (first[1] + (y - ArenaEye.rise * up) * scale - b) * near];
  }
  all(line: readonly V[]): On[] { return line.map(p => this.put(p)); }
}
