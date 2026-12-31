import type { Colour } from './brush';
import { Foliage } from './foliage';
import type { Vertex } from './surface';
import { ThingBrush } from './thing-brush';

const clay: Colour = [184, 84, 48], lip: Colour = [227, 146, 84], leaf: Colour = [46, 101, 47];
const petals: readonly Colour[] = [[245, 77, 82], [251, 194, 40], [246, 239, 205], [183, 128, 239]];

// A rush of leaves from the lip of a pot, a border of flowers or a clipped hedge.
export class Garden extends Foliage {
  paint(kind: 'plant' | 'flowers' | 'hedge'): void {
    this[kind]();
    this.finish();
  }
  private plant(): void {
    this.turn(clay, 0, 0, 0, 18, 4, 18, 31, 27, 32, 23);
    this.turn(lip, 0, 0, 25, 26, 26, 30, 33, 30, 34, 25, 30, 25);
    this.turn([57, 39, 32], 0, 0, 31, 25, 31, 0);
    for (let j = 0; j < 15; j++) {
      const t = j * 2.4, r = 43 - j * 2, u = Math.cos(t), v = Math.sin(t);
      const c = ThingBrush.between([25, 84, 41], [165, 198, 63], j / 15);
      const h = 47 + j * 2 + this.it.dice.either(5);
      this.blade(c, [0, 0, 31], [r * u, r * v, h], 10);
      this.rod(ThingBrush.of3(c, 1.23), 0.9, [0, 0, 31], [r * u, r * v, h], 0.25);
    }
  }
  private flowers(): void {
    const { box: [, , w, h], dice } = this.it, own = Math.floor(dice.next() * petals.length);
    const n = Math.round(w * h * 8);
    for (let i = 0; i < n; i++) {
      const x = dice.either(w * 50 - 14), y = dice.either(h * 50 - 14), z = dice.between(17, 36);
      const end: Vertex = [x + dice.either(6), y, z];
      this.rod(leaf, 1.6, [x, y, 0], end);
      for (let j = 0; j < 5; j++) {
        const t = j * 2.4 + i;
        this.blade(ThingBrush.of3(leaf, 0.8 + j * 0.19), [x, y, 1],
          [x + 16 * Math.cos(t), y + 17 * Math.sin(t), dice.between(7, 17)], 6);
      }
      this.flower(end, petals[dice.next() > 0.22 ? own : 2]!, dice.between(6, 9));
    }
  }
  private hedge(): void {
    // One that is two squares thick is higher than whoever walks by it.
    const { box: [, , w, h] } = this.it, high = Math.min(w, h) < 2 ? 36 : 108;
    this.block([33, 72, 40], 0, 0, 5, w * 100 - 38, h * 100 - 38, high);
    for (let x = 24; x < w * 100; x += 40) {
      for (let y = 24; y < h * 100; y += 40) {
        this.tuft([x - 50 * w, y - 50 * h, high + 7], 30, [[23, 68, 37], [101, 168, 57]], 0.66);
      }
    }
  }
}
