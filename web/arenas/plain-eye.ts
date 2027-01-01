import type { View } from '../effects/effect-types';
import type { V } from '../built/built-mesh';
import { ArenaEye } from './arena-eye';

// A place on the canvas.
export type On = readonly [number, number];

// Where a place at any height is on a plain canvas, by the eye that all storeys are seen with (ArenaEye). view: how a
// floor is seen that is so high (up), on the canvas; focal: how far off the eye is, in its points.
export class PlainEye {
  constructor(private readonly view: View, private readonly focal: number, private readonly up: number) {}
  put([x, y, z]: V): On {
    const { focal, view: { x: l, y: t, scale, wide, tall } } = this, up = z - this.up, [a, b] = [wide / 2, tall / 2];
    const near = focal / (focal - up * scale);
    return [a + (l + x * scale - a) * near, b + (t + (y - ArenaEye.rise * up) * scale - b) * near];
  }
  all(line: readonly V[]): On[] { return line.map(p => this.put(p)); }
}
