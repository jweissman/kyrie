import type { Point } from '../plan-types';
import { Cover, type Laid } from './cover';
import { Field } from './field';

// How much of every point is within any of some shapes, and within none of others taken from them.
export class Mask {
  readonly field: Field;
  private readonly cover: Cover;
  constructor(wide: number, tall: number, from: Laid) {
    this.field = new Field(wide, tall); this.cover = new Cover(wide, tall, from);
  }
  with(...shapes: readonly (readonly Point[])[]): this {
    const { cover: { at: much }, field: { at, wide } } = this;
    for (const shape of shapes) {
      this.cover.shape(shape, (y, low, most) => {
        for (let x = low, s = y * wide + low; x <= most; x++, s++) {
          at[s] = at[s]! + (1 - at[s]!) * Math.min(1, much[x]!); much[x] = 0;
        }
      });
    }
    return this;
  }
  without(...shapes: readonly (readonly Point[])[]): this {
    const { cover: { at: much }, field: { at, wide } } = this;
    for (const shape of shapes) {
      this.cover.shape(shape, (y, low, most) => {
        for (let x = low, s = y * wide + low; x <= most; x++, s++) { at[s]! *= 1 - Math.min(1, much[x]!); much[x] = 0; }
      });
    }
    return this;
  }
}
