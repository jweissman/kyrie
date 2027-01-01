import type { Landform } from '../landscapes';
import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';
import { ThingBrush } from './thing-brush';

type Ring = [height: number, radius: number, colour: Colour];
const granite: Colour = [123, 118, 111], moss: Colour = [106, 135, 55], chalk: Colour = [215, 206, 171];
const red: Colour = [176, 74, 39], ochre: Colour = [221, 134, 64], sand: Colour = [249, 185, 103];
const blue: Colour = [68, 133, 172], ice: Colour = [137, 218, 231], snow: Colour = [240, 250, 251];
const slate: Colour = [67, 64, 79], dark: Colour = [60, 53, 52], calcite: Colour = [198, 147, 90];

// Successive contours of the same piece of rock. Keep the fractures at the same angle through
// the beds. The colour of a contour belongs to the face leading up to it.
export class Outcrops extends Solid {
  paint(kind: Landform): void {
    this.align('either');
    this.scale = Math.min(this.it.box[2], this.it.box[3]) / 2;
    this[kind]();
    if (kind !== 'tidepool') { this.scree(kind); }
    this.finish();
  }
  // Loose chips gather round the foot. They belong to the same footprint as the bedrock.
  private scree(kind: Landform): void {
    const stone = kind === 'basalt' ? slate : kind === 'serac' ? ice : kind === 'hoodoo' ? red : granite;
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, r = this.it.dice.between(6, 16), far = 91 - r;
      const x = far * Math.cos(a), y = far * Math.sin(a);
      this.stack([x, y], [5, 0.8, 0.16], [0, r, stone], [r * 0.7, r * 0.7, stone],
        [r, 0, ThingBrush.of3(stone, 1.18)]);
    }
  }
  private stack([x, y]: [number, number], [n, flat, lean]: [number, number, number], ...beds: Ring[]): void {
    const dice = this.it.dice, turn = n === 6 ? Math.PI / 6 : dice.next() * 2;
    const rim = Array.from({ length: n }, (_, i) => {
      const a = turn + i * 2 * Math.PI / n, r = n === 6 ? 1 : dice.between(0.83, 1.1);
      const tilt = n === 6 ? 1 : 1 + 0.08 * Math.cos(a + turn) + dice.either(0.06);
      return [r * Math.cos(a), flat * r * Math.sin(a), dice.between(0.86, 1.08), tilt] as const;
    });
    let last: Vertex[] | undefined;
    for (const [z, r, colour] of beds) {
      const ring = rim.map(([u, v, , tilt]) => {
        const size = n === 6 ? r : r * (1 + dice.either(0.064));
        return this.point(x + u * size + lean * z, y + v * size, r ? z * tilt : z);
      });
      if (last) {
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const tint = ThingBrush.of3(colour, rim[i]![2]);
          this.surface.triangle(tint, last[j]!, ring[j]!, last[i]!);
          this.surface.triangle(tint, ring[i]!, ring[j]!, last[i]!);
        }
      }
      last = ring;
    }
  }
  // Weathered granite. The upper stones overhang the seams, with green on the exposed ledges.
  private tor(): void {
    for (const [x, y, r, h] of [[-21, -23, 62, 59], [44, 12, 41, 44], [-28, 40, 52, 26]] as const) {
      const top = h * this.it.dice.between(0.89, 1.1);
      this.stack([x, y], [9, 0.81, 0.05], [0, r, dark], [top - 7, 0.91 * r, granite],
        [top, r * 0.77, chalk], [top + 2, 0, moss]);
      this.stack([x - 2, y], [8, 0.78, -0.05], [top - 8, r * 0.55, dark], [top + 4, r * 0.82, dark],
        [top * 1.44, r * 0.87, granite], [top * 1.7, r * 0.75, [174, 168, 147]],
        [top * 1.82, r * 0.5, moss], [top * 1.85, 0, [135, 147, 74]]);
    }
  }
  private hoodoo(): void {
    for (const [x, y, r, h] of [[-24, -15, 60, 159], [47, 24, 39, 87], [-47, 49, 31, 44]] as const) {
      this.stack([x, y], [10, 0.85, 0.04], [0, r, red], [h * 0.22, r * 0.86, ochre],
        [h * 0.28, r * 0.77, sand], [h * 0.54, r * 0.5, red], [h * 0.59, r * 0.48, sand],
        [h * 0.79, r * 0.41, ochre], [h * 0.86, r * 0.72, red], [h, r * 0.76, ochre],
        [h + 5, r * 0.61, sand], [h + 6, 0, sand]);
    }
  }
  private serac(): void {
    for (const [x, y, r, h] of [[-48, -31, 38, 90], [7, -22, 44, 142], [53, 10, 32, 77],
      [-16, 35, 51, 42], [36, 61, 26, 25]] as const) {
      this.stack([x, y], [5, 0.94, -0.16], [0, r, blue], [h * 0.46, r * 0.88, blue],
        [h * 0.87, r * 0.72, ice], [h, r * 0.67, snow], [h + 9, 0, snow]);
    }
  }
  // A broken pavement of close fitting hexagons.
  private basalt(): void {
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        if (Math.abs(i + j) > 2) { continue; }
        const x = (i + j / 2) * 35, y = j * 30.3;
        const h = Math.max(12, 156 - Math.hypot(x + 15, y + 12) * 1.56 + this.it.dice.either(17));
        this.stack([x, y], [6, 1, 0], [0, 19.8, slate], [h - 3, 19.8, slate],
          [h, 18, [158, 142, 126]], [h, 0, ThingBrush.of3(slate, 1.62 - h / 380)]);
      }
    }
  }
  private tidepool(): void {
    this.stack([0, 0], [14, 0.93, 0], [0, 82, dark], [8, 80, dark],
      [9, 64, [108, 205, 183]], [9, 45, [31, 155, 150]], [9, 0, [16, 100, 118]]);
    for (let i = 0; i < 14; i++) {
      const t = i * Math.PI / 7, h = 23 - 10 * Math.sin(t) + this.it.dice.either(10);
      const r = this.it.dice.between(18, 27), far = this.it.dice.between(60, 72);
      this.stack([far * Math.cos(t), (far - 8) * Math.sin(t)], [7, 0.86, 0],
        [0, r, dark], [h, r * 0.9, granite], [h + 5, r * 0.64, i % 3 ? granite : chalk],
        [h + 7, 0, i % 4 ? granite : moss]);
    }
    for (const [x, y] of [[-25, 6], [20, 21]] as const) {
      for (let i = 0; i < 5; i++) {
        const t = i * Math.PI * 0.4;
        this.rod([255, 132, 62], 4, [x, y, 11], [x + 15 * Math.cos(t), y + 15 * Math.sin(t), 10], 0.7);
      }
    }
  }
  private flowstone(): void {
    this.stack([0, 0], [11, 0.85, 0], [0, 86, dark], [18, 71, calcite], [21, 0, chalk]);
    for (let i = 0; i < 13; i++) {
      const t = i * 2.4, r = 19 * Math.sqrt(i), h = (159 - r * 1.48) * this.it.dice.between(0.63, 1.04);
      this.stack([r * Math.cos(t), r * 0.82 * Math.sin(t)], [8, 1, 0.03], [0, 23, dark],
        [h * 0.41, 16, calcite], [h * 0.81, 9, chalk], [h, 5, calcite], [h + 4, 0, chalk]);
    }
  }
}
