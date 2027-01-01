import type { Point } from '../plan-types';
import type { StructureThing } from '../structure-types';
import { Traditions, traditions } from '../traditions';
import { Candles } from '../candles';
import type { Binding } from './thing-brush';
import type { Brush, Colour } from './brush';
import { Dice } from './dice';

// One of the pieces something comes to when it is broken: what sort it is, how far it goes across and down and how high
// it lies, in squares, and its colour.
export interface Piece { how: 'plank' | 'half' | 'shard' | 'ring' | 'chunk' | 'book' | 'wax' | 'cover'; foot: Point; high: number;
  colour: Colour; from?: readonly [number, number, number]; spill?: true }

// The pieces of every kind of thing that is loose, and how each is painted from over it.
export class Broken {
  private static readonly wood: Colour = [116, 82, 52];
  private static readonly dark: Colour = [78, 55, 37];
  private static readonly clay: Colour = [130, 87, 61];
  private static readonly iron: Colour = [84, 84, 87];
  private static readonly stone: Colour = [140, 131, 116];
  private static readonly by: Partial<Record<StructureThing, readonly Piece[]>> = {
    chair: [this.piece('plank', [0.5, 0.42], 0.06, this.wood), this.piece('plank', [0.72, 0.1], 0.09, this.dark)],
    stool: [this.piece('half', [0.38, 0.2], 0.07, this.wood), this.piece('plank', [0.3, 0.07], 0.06, this.dark)],
    crate: [this.piece('plank', [0.78, 0.19], 0.07, this.wood), this.piece('plank', [0.5, 0.17], 0.09, this.wood),
      this.piece('plank', [0.34, 0.1], 0.1, this.dark)],
    barrel: [this.piece('plank', [0.62, 0.14], 0.12, [130, 92, 58]), this.piece('ring', [0.56, 0.56], 0.05, this.iron),
      this.piece('half', [0.5, 0.26], 0.07, [130, 92, 58])],
    urn: [this.piece('shard', [0.36, 0.26], 0.17, this.clay), this.piece('shard', [0.24, 0.2], 0.12, this.clay),
      this.piece('ring', [0.26, 0.26], 0.09, [120, 80, 56])],
    candles: Candles.wax.map(({ x, y, height }): Piece => ({ how: 'wax', from: [x, y, height / 2],
      foot: [height + 0.04, 2 * Candles.radius], high: 0.12, colour: [225, 204, 157] })),
    bench: [this.piece('plank', [0.95, 0.3], 0.08, this.wood), this.piece('plank', [0.6, 0.26], 0.09, this.wood),
      this.piece('plank', [0.26, 0.1], 0.12, this.dark)],
    shelf: [this.piece('plank', [0.95, 0.26], 0.08, this.dark),
      this.piece('plank', [0.5, 0.2], 0.1, this.dark)],
    bier: [this.piece('chunk', [0.62, 0.5], 0.34, this.stone), this.piece('chunk', [0.42, 0.36], 0.24, this.stone),
      this.piece('chunk', [0.24, 0.2], 0.13, this.stone)],
    chest: [this.piece('plank', [0.76, 0.3], 0.14, [134, 93, 49]),
      this.piece('plank', [0.44, 0.2], 0.09, [134, 93, 49]),
      this.piece('ring', [0.2, 0.2], 0.05, [198, 164, 92])],
    table: [this.piece('plank', [1, 0.34], 0.08, this.wood), this.piece('plank', [0.66, 0.3], 0.1, this.wood),
      this.piece('plank', [0.44, 0.12], 0.12, this.dark)],
    books: [this.piece('book', [0.42, 0.3], 0.07, [120, 58, 44]), this.piece('book', [0.36, 0.26], 0.06, [74, 82, 66])],
  };
  private static piece(how: Piece['how'], foot: Point, high: number, colour: Colour): Piece {
    return { how, foot, high, colour };
  }
  static of(kind: StructureThing, shed: readonly Binding[]): readonly Piece[] {
    const id = Traditions.of(kind), form = id && traditions[id].chair === kind ? 'chair' : kind;
    return [...this.by[form] ?? [], ...shed.map(({ colour, from }, i): Piece => ({
      how: i % 3 ? 'cover' : 'book', foot: [i % 3 ? 0.2 : 0.39, 0.26], high: 0.07, colour, from, spill: true,
    }))];
  }
  private static small(how: 'wax' | 'cover', [w, h, high]: [number, number, number], colour: Colour, on: Brush): void {
    const [r, f] = [w / 2, h / 2], pale = this.toned(colour, 1.35), dim = this.toned(colour, 0.62);
    switch (how) {
      case 'wax':
        on.box([-r, -f, w - 0.04, h], { colour, high, to: high * 0.45 }, f * 0.9);
        on.line([[-r + 0.04, -f * 0.25], [r - 0.07, -f * 0.25]], 0.022, { colour: pale, high });
        on.line([[r - 0.045, 0], [r, -0.012]], 0.024, { colour: this.dark, high: high / 2 });
        return;
      case 'cover':
        on.box([-r, -f, w, h], { colour: [209, 190, 146], high: high * 0.75 }, 0.01);
        on.box([-r, -f, w, h], { colour, high }, 0.01);
        on.line([[-r + 0.04, -f], [-r + 0.04, f]], 0.025, { colour: dim, high });
        on.line([[-0.025, -0.05], [0.06, -0.05]], 0.04, { colour: [241, 188, 89], high });
        return;
    }
  }
  // Its middle at nought.
  static paint({ how, foot: [w, h], high, colour }: Piece, on: Brush, which: number): void {
    const dice = new Dice(which * 131 + Math.round(w * 977)), [r, f] = [w / 2, h / 2];
    const pale = this.toned(colour, 1.35), dim = this.toned(colour, 0.62);
    switch (how) {
      case 'plank': {
        // Sawn at the one end, and split at the other.
        const torn = [1, 0.4, 0.75, 0.1, 0.55].map((_, i): Point =>
          [r - (i % 2 ? 0.02 : 0.24) * w * dice.between(0.5, 1),
          f - i * h / 4]);
        on.shape([[-r, -f], ...torn.reverse(), [-r, f]], { colour, high });
        on.line([[-r + 0.02, dice.either(f * 0.5)], [r * 0.6, dice.either(f * 0.5)]], 0.018, { colour: dim });
        on.line([[-r * 0.2, f * 0.55], [r * 0.7, f * 0.4]], 0.018, { colour: dim });
        on.line([[r * 0.5, -f * 0.6], [r * 0.82, -f * 0.5]], 0.03, { colour: pale });
        return;
      }
      case 'half':
        on.shape([[-r, f], ...this.arc([0, f], [r, h], [-Math.PI, 0]), [r, f], [r * 0.4, f * 0.7], [-r * 0.1, f],
          [-r * 0.5, f * 0.65]], { colour, high });
        for (const x of [-0.4, 0.3]) { on.line([[x * r, f * 0.6], [x * r, -f * 0.6]], 0.018, { colour: dim }); }
        return;
      case 'shard': {
        // Bent as the side of a pot is: its back is the highest of it.
        const outer = this.arc([0, f], [r, h], [-Math.PI * 0.98, -0.1]);
        const inner = this.arc([0, f], [r * 0.62, h * 0.55], [-0.2, -Math.PI * 0.9]);
        on.shape([...outer, [r * 0.7, f * 0.9], ...inner, [-r * 0.8, f * 0.8]], { colour, high });
        on.line(this.arc([0, f], [r * 0.6, h * 0.52], [-Math.PI * 0.9, -0.2]), 0.03, { colour: dim, high: high * 0.4 });
        return;
      }
      case 'ring':
        on.line(this.arc([0, 0], [r * 0.9, f * 0.9], [0.3, 0.3 + 2 * Math.PI * 0.86]), 0.055, { colour, high });
        return;
      case 'chunk': {
        const line = Array.from({ length: 7 }, (_, i): Point => {
          const t = (i + dice.either(0.3)) / 7 * 2 * Math.PI, out = dice.between(0.8, 1);
          return [r * out * Math.cos(t), f * out * Math.sin(t)];
        });
        on.shape(line, { colour, high: high * 0.7 });
        on.shape(line.map(([x, y]): Point => [x * 0.66 - 0.03, y * 0.66 - 0.02]),
          { colour: this.toned(colour, 1.12), high });
        return;
      }
      case 'wax': case 'cover': this.small(how, [w, h, high], colour, on); return;
      case 'book':
        // Open, on its face or its back.
        on.box([-r, -f, w, h], { colour, high: high * 0.4 }, 0.02);
        for (const side of [-1, 1]) {
          on.box([side < 0 ? -r + 0.02 : 0.015, -f + 0.025, r - 0.035, h - 0.05], { colour: [196, 184, 156], high },
            0.02);
          for (let i = 1; i < 5; i++) {
            const y = -f + h * i / 5;
            on.line([[side * r * 0.2, y], [side * r * (0.75 - 0.2 * dice.next()), y]], 0.012,
              { colour: [120, 108, 88], dark: 0.7 });
          }
        }
        return;
    }
  }
  private static toned([r, g, b]: Colour, by: number): Colour { return [r * by, g * by, b * by]; }
  private static arc([x, y]: Point, [r, f]: Point, [from, to]: Point): Point[] {
    return Array.from({ length: 13 }, (_, i): Point => {
      const t = from + (to - from) * i / 12;
      return [x + r * Math.cos(t), y + f * Math.sin(t)];
    });
  }
}
