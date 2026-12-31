import type { Box, Point } from '../plan-types';
import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { ThingBrush, type Placed } from './thing-brush';

const oak: Colour = [128, 82, 48], dark: Colour = [68, 43, 32], pine: Colour = [177, 125, 74];
const straw: Colour = [208, 170, 96], linen: Colour = [225, 210, 177], russet: Colour = [150, 58, 43];
const iron: Colour = [63, 66, 74], steel: Colour = [157, 169, 174], brass: Colour = [200, 145, 74];
const water: Colour = [70, 124, 136], black: Colour = [39, 30, 33], sage: Colour = [108, 144, 80];

// The fittings of a working household. A piece is drawn facing the reader, from its back left (0,0) to its front
// right (1,1), then turned to face into the room. A round part keeps its shape even on a long bench.
export class Fittings {
  private readonly unit: number;
  private constructor(private readonly it: Placed, private readonly by: ThingBrush) {
    this.unit = Math.min(it.box[2], it.box[3]);
  }
  private at([u, v]: Point): Point {
    const { box: [x, y, w, h], facing } = this.it;
    switch (facing) {
      case 0: return [x + w * v, y + h * (1 - u)];
      case 1: return [x + w * u, y + h * v];
      case 2: return [x + w * (1 - v), y + h * u];
      default: return [x + w * (1 - u), y + h * (1 - v)];
    }
  }
  private box([x, y, w, h]: Box, colour: Colour, high: number, round = 0.02): void {
    const [l, t] = this.at([x, y]), [r, b] = this.at([x + w, y + h]);
    this.by.on.box([Math.min(l, r), Math.min(t, b), Math.abs(r - l), Math.abs(b - t)], { colour, high }, round);
  }
  private disc([x, y, r]: readonly [number, number, number], colour: Colour, high: number, to = high): void {
    this.by.dome([...this.at([x, y]), r * this.unit], colour, high, to);
  }
  private line(points: Point[], width: number, colour: Colour, high: number): void {
    this.by.on.line(points.map(p => this.at(p)), width * this.unit, { colour, high });
  }
  private shape(points: Point[], colour: Colour, high: number): void {
    this.by.on.shape(points.map(p => this.at(p)), { colour, high });
  }
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const f = new Fittings(it, by);
    switch (kind) {
      case 'millstone': f.millstone(); break;
      case 'sacks': f.sacks(); break;
      case 'hay': f.hay(); break;
      case 'manger': f.manger(); break;
      case 'trough': f.trough(); break;
      case 'nestboxes': f.nestboxes(); break;
      case 'handcart': f.handcart(); break;
      case 'logs': f.logs(); break;
      case 'sawbench': f.sawbench(); break;
      case 'bellows': f.bellows(); break;
      case 'grindstone': f.grindstone(); break;
      case 'quintain': f.quintain(); break;
      case 'shields': f.shields(); break;
      case 'well': f.well(); break;
      case 'breadoven': f.breadoven(); break;
      case 'kneadingboard': f.kneadingboard(); break;
      case 'washstand': f.washstand(); break;
      case 'skep': f.skep(); break;
      case 'herbbed': f.herbbed(); break;
      case 'dryingrack': f.dryingrack(); break;
      case 'alembic': f.alembic(); break;
      case 'phials': f.phials(); break;
      case 'lectern': f.lectern(); break;
      case 'writingdesk': f.writingdesk(); break;
      case 'scrollrack': f.scrollrack(); break;
      case 'printingpress': f.printingpress(); break;
      case 'telescope': f.telescope(); break;
      case 'sundial': f.sundial(); break;
      case 'font': f.font(); break;
      case 'vestments': f.vestments(); break;
      default: return false;
    }
    return true;
  }

  // The runner stone, its furrows cut in fans about the eye.
  private millstone(): void {
    this.disc([0.5, 0.5, 0.45], dark, 0.24);
    this.disc([0.5, 0.5, 0.4], [179, 168, 149], 0.52, 0.45);
    for (let i = 0; i < 8; i++) {
      const t = i * Math.PI / 4;
      this.line([[0.5 + 0.13 * Math.cos(t), 0.5 + 0.13 * Math.sin(t)],
        [0.5 + 0.39 * Math.cos(t + 0.45), 0.5 + 0.39 * Math.sin(t + 0.45)]], 0.024, [106, 99, 88], 0.46);
    }
    this.disc([0.5, 0.5, 0.105], black, 0.29);
    this.box([0.46, 0.35, 0.08, 0.3], iron, 0.56);
    this.disc([0.5, 0.5, 0.05], oak, 0.7);
  }
  private sacks(): void {
    for (const [x, y, h] of [[0.3, 0.34, 0.39], [0.7, 0.42, 0.43], [0.45, 0.68, 0.5]] as const) {
      this.disc([x, y, 0.22], ThingBrush.of3(linen, this.it.dice.between(0.7, 0.95)), h, h - 0.16);
      this.disc([x, y, 0.09], dark, h);
      this.disc([x + 0.02, y, 0.065], linen, h + 0.08);
    }
  }
  private hay(): void {
    this.box([0.1, 0.12, 0.8, 0.76], pine, 0.38, 0.1);
    for (let i = 0; i < 12; i++) {
      const y = 0.17 + i * 0.06;
      this.line([[0.1, y], [0.9, y + this.it.dice.either(0.06)]], 0.065,
        ThingBrush.of3(straw, this.it.dice.between(0.78, 1.08)), 0.45);
    }
    for (const x of [0.28, 0.72]) { this.box([x - 0.03, 0.1, 0.06, 0.8], dark, 0.46); }
  }
  private manger(): void {
    this.box([0.08, 0.13, 0.84, 0.7], dark, 0.38);
    this.box([0.12, 0.18, 0.76, 0.56], straw, 0.45);
    for (let i = 0; i < 6; i++) { this.box([0.12 + i * 0.14, 0.1, 0.05, 0.74], oak, 0.53); }
    this.box([0.07, 0.72, 0.86, 0.15], pine, 0.58);
  }
  private trough(): void {
    this.box([0.08, 0.13, 0.84, 0.74], this.it.face, 0.35, 0.13);
    this.box([0.14, 0.24, 0.72, 0.52], water, 0.26, 0.1);
    for (const x of [0.27, 0.65]) { this.box([x, 0.37, 0.1, 0.06], steel, 0.27); }
  }
  private nestboxes(): void {
    this.box([0.08, 0.12, 0.84, 0.68], pine, 0.86);
    for (const y of [0.32, 0.64]) {
      for (const x of [0.23, 0.5, 0.77]) { this.disc([x, y, 0.115], dark, 0.6); }
    }
    this.box([0.08, 0.78, 0.84, 0.1], oak, 0.62);
  }
  private handcart(): void {
    for (const x of [0.22, 0.72]) { this.box([x, 0.2, 0.06, 0.74], pine, 0.19); }
    this.box([0.18, 0.07, 0.64, 0.56], dark, 0.48);
    for (let i = 0; i < 4; i++) { this.box([0.23, 0.12 + 0.12 * i, 0.54, 0.105], oak, 0.34); }
    for (const x of [0.07, 0.82]) { this.box([x, 0.18, 0.11, 0.36], iron, 0.56, 0.08); }
  }
  private logs(): void {
    for (const y of [0.23, 0.49, 0.75]) {
      const x = this.it.dice.between(0.09, 0.17);
      this.box([x, y - 0.12, 0.74, 0.24], dark, 0.3, 0.1);
      this.box([x + 0.05, y - 0.07, 0.65, 0.09], oak, 0.35);
      this.box([x, y - 0.1, 0.07, 0.2], straw, 0.31, 0.06);
    }
  }
  private sawbench(): void {
    for (const x of [0.25, 0.68]) { this.box([x, 0.1, 0.07, 0.8], dark, 0.38); }
    this.box([0.06, 0.3, 0.88, 0.4], pine, 0.48);
    this.line([[0.4, 0.24], [0.66, 0.74]], 0.16, steel, 0.54);
    this.line([[0.62, 0.76], [0.73, 0.62]], 0.12, russet, 0.59);
  }
  private bellows(): void {
    this.box([0.45, 0.08, 0.1, 0.79], iron, 0.32);
    this.shape([[0.16, 0.66], [0.45, 0.2], [0.55, 0.2], [0.84, 0.66], [0.5, 0.8]], dark, 0.46);
    this.shape([[0.22, 0.64], [0.5, 0.24], [0.78, 0.64], [0.5, 0.73]], russet, 0.53);
    this.disc([0.5, 0.54, 0.08], black, 0.45);
    this.box([0.42, 0.7, 0.16, 0.22], pine, 0.56);
  }
  private grindstone(): void {
    this.box([0.16, 0.24, 0.68, 0.52], dark, 0.35);
    this.box([0.1, 0.44, 0.8, 0.12], iron, 0.48);
    this.box([0.34, 0.1, 0.32, 0.8], steel, 0.62, 0.1);
    this.box([0.35, 0.38, 0.3, 0.22], linen, 0.68);
    this.box([0.8, 0.44, 0.1, 0.31], pine, 0.5);
  }
  // A practice shield on a swivel, with a sandbag at the other end.
  private quintain(): void {
    this.disc([0.5, 0.5, 0.21], dark, 0.17);
    this.box([0.13, 0.44, 0.74, 0.12], pine, 0.76);
    this.disc([0.5, 0.5, 0.08], iron, 0.86);
    this.disc([0.22, 0.5, 0.19], russet, 0.81);
    this.disc([0.22, 0.5, 0.1], linen, 0.83);
    this.disc([0.83, 0.5, 0.13], straw, 0.8, 0.67);
  }
  private shields(): void {
    this.box([0.08, 0.28, 0.84, 0.44], dark, 0.48);
    for (const x of [0.25, 0.5, 0.75]) {
      this.disc([x, 0.5, 0.26], steel, 0.6);
      this.disc([x, 0.5, 0.21], x === 0.5 ? iron : russet, 0.7, 0.61);
      this.disc([x, 0.5, 0.08], brass, 0.78, 0.71);
    }
  }
  private well(): void {
    this.disc([0.5, 0.5, 0.42], this.it.face, 0.42);
    this.disc([0.5, 0.5, 0.32], iron, 0.23);
    this.disc([0.5, 0.5, 0.26], [40, 66, 76], 0.06);
    for (const x of [0.12, 0.78]) { this.box([x, 0.42, 0.1, 0.16], dark, 0.94); }
    this.box([0.08, 0.46, 0.84, 0.08], pine, 0.91);
    for (const x of [0.41, 0.48, 0.55]) { this.box([x, 0.43, 0.055, 0.14], linen, 0.97); }
    this.box([0.49, 0.56, 0.02, 0.15], straw, 0.47);
  }
  private breadoven(): void {
    this.box([0.09, 0.12, 0.82, 0.79], this.it.face, 0.26);
    this.disc([0.5, 0.44, 0.36], [168, 90, 55], 0.95, 0.52);
    this.box([0.31, 0.61, 0.38, 0.22], black, 0.36, 0.12);
    this.box([0.38, 0.72, 0.24, 0.07], [238, 123, 52], 0.39);
  }
  private kneadingboard(): void {
    this.box([0.08, 0.1, 0.84, 0.8], pine, 0.46);
    for (const x of [0.25, 0.52]) {
      this.disc([x, 0.45, 0.2], linen, 0.58, 0.47);
      this.line([[x - 0.04, 0.52], [x + 0.04, 0.38]], 0.04, straw, 0.55);
    }
    this.box([0.77, 0.15, 0.06, 0.7], dark, 0.5);
    this.box([0.73, 0.27, 0.14, 0.46], oak, 0.6, 0.08);
  }
  private washstand(): void {
    this.box([0.1, 0.11, 0.8, 0.78], oak, 0.48);
    this.disc([0.42, 0.53, 0.27], linen, 0.61);
    this.disc([0.42, 0.53, 0.2], water, 0.56);
    this.disc([0.73, 0.29, 0.13], linen, 0.76, 0.54);
    this.disc([0.73, 0.29, 0.06], iron, 0.75);
  }
  private skep(): void {
    this.box([0.12, 0.14, 0.76, 0.73], dark, 0.16);
    for (let i = 0; i < 5; i++) {
      this.disc([0.5, 0.47, 0.35 - i * 0.065], i % 2 ? pine : straw, 0.35 + i * 0.09);
    }
    this.box([0.43, 0.73, 0.14, 0.07], black, 0.32);
  }
  private herbbed(): void {
    this.box([0.06, 0.09, 0.88, 0.82], oak, 0.15);
    this.box([0.11, 0.17, 0.78, 0.66], dark, 0.11);
    const { dice } = this.it, flowers: Colour = dice.next() < 0.5 ? [184, 147, 198] : linen;
    for (const y of [0.34, 0.66]) {
      for (let i = 0; i < 5; i++) {
        const x = 0.2 + i * 0.15, h = dice.between(0.24, 0.42);
        this.disc([x, y, 0.17], ThingBrush.of3(sage, dice.between(0.75, 1.2)), h, 0.16);
        if (dice.next() < 0.5) { this.disc([x, y, 0.06], flowers, h + 0.05); }
      }
    }
  }
  private dryingrack(): void {
    this.box([0.07, 0.16, 0.86, 0.14], dark, 0.83);
    for (const x of [0.21, 0.4, 0.6, 0.79]) {
      this.line([[x, 0.21], [x, 0.55]], 0.06, straw, 0.84);
      const leaf = ThingBrush.of3(sage, this.it.dice.between(0.75, 1.25));
      this.shape([[x, 0.35], [x - 0.09, 0.75], [x + 0.09, 0.75]], leaf, 0.66);
      this.disc([x, 0.73, 0.11], [163, 134, 171], 0.7, 0.55);
    }
  }
  private alembic(): void {
    this.box([0.08, 0.11, 0.84, 0.78], dark, 0.35);
    this.disc([0.33, 0.5, 0.31], iron, 0.48);
    this.disc([0.33, 0.5, 0.26], [196, 102, 58], 0.88, 0.54);
    this.disc([0.75, 0.63, 0.17], water, 0.68, 0.47);
    this.line([[0.33, 0.5], [0.58, 0.28], [0.75, 0.28], [0.75, 0.63]], 0.08, brass, 0.95);
    this.disc([0.33, 0.5, 0.08], linen, 1);
  }
  private phials(): void {
    this.box([0.07, 0.09, 0.86, 0.82], dark, 0.59);
    for (const y of [0.3, 0.69]) {
      for (const [i, colour] of [sage, water, russet, brass].entries()) {
        const x = 0.2 + i * 0.2, h = this.it.dice.between(0.8, 1);
        this.disc([x, y, 0.16], colour, h, 0.63);
        this.disc([x, y, 0.065], linen, h + 0.03);
      }
    }
  }
  private lectern(): void {
    this.disc([0.5, 0.5, 0.3], dark, 0.16);
    this.box([0.08, 0.18, 0.84, 0.64], oak, 0.66);
    for (const x of [0.18, 0.52]) { this.box([x, 0.25, 0.3, 0.48], linen, 0.72); }
    this.box([0.61, 0.45, 0.07, 0.39], russet, 0.74);
  }
  private writingdesk(): void {
    this.box([0.08, 0.12, 0.84, 0.76], oak, 0.5);
    this.box([0.16, 0.24, 0.44, 0.52], linen, 0.52);
    for (const y of [0.36, 0.48, 0.6]) { this.box([0.22, y, 0.28, 0.035], dark, 0.53); }
    this.disc([0.73, 0.62, 0.11], black, 0.6);
    this.shape([[0.72, 0.62], [0.74, 0.35], [0.88, 0.18], [0.83, 0.45]], linen, 0.74);
  }
  private scrollrack(): void {
    this.box([0.07, 0.11, 0.86, 0.78], dark, 0.72);
    for (let i = 0; i < 5; i++) {
      const x = 0.13 + i * 0.155, h = this.it.dice.between(0.76, 0.9);
      this.box([x, 0.2, 0.12, 0.6], linen, h, 0.08);
      this.box([x, 0.44, 0.12, 0.1], i % 2 ? russet : oak, h + 0.02);
    }
  }
  private printingpress(): void {
    this.box([0.19, 0.07, 0.62, 0.86], dark, 0.34);
    this.box([0.26, 0.38, 0.48, 0.48], linen, 0.37);
    for (let i = 0; i < 4; i++) { this.box([0.34, 0.55 + i * 0.07, 0.3, 0.025], iron, 0.38); }
    this.box([0.11, 0.22, 0.78, 0.21], oak, 0.96);
    for (const x of [0.19, 0.81]) { this.disc([x, 0.32, 0.065], pine, 1.02); }
    this.disc([0.5, 0.32, 0.11], iron, 1.08);
    this.line([[0.5, 0.32], [0.84, 0.67]], 0.05, brass, 1.1);
    this.disc([0.84, 0.67, 0.055], russet, 1.14);
  }
  private telescope(): void {
    for (const end of [[0.16, 0.27], [0.46, 0.86], [0.87, 0.64]] as const) {
      this.line([[0.5, 0.5], end], 0.065, oak, 0.28);
    }
    this.disc([0.5, 0.5, 0.15], iron, 0.68);
    this.line([[0.15, 0.85], [0.8, 0.2]], 0.12, brass, 0.56);
    this.line([[0.36, 0.64], [0.8, 0.2]], 0.2, [58, 69, 93], 0.65);
    for (const x of [0.4, 0.68, 0.79]) {
      this.line([[x - 0.08, 0.92 - x], [x + 0.08, 1.08 - x]], 0.055, brass, 0.69);
    }
    this.disc([0.79, 0.21, 0.1], brass, 0.73);
    this.disc([0.79, 0.21, 0.073], water, 0.76);
    this.disc([0.81, 0.19, 0.028], linen, 0.77);
  }
  private sundial(): void {
    this.disc([0.5, 0.5, 0.39], this.it.face, 0.52);
    this.disc([0.5, 0.5, 0.32], linen, 0.54);
    for (let i = 0; i <= 8; i++) {
      const a = i * Math.PI / 8;
      this.line([[0.5, 0.5], [0.5 + 0.3 * Math.cos(a), 0.5 - 0.3 * Math.sin(a)]], 0.025, oak, 0.55);
    }
    this.shape([[0.49, 0.28], [0.42, 0.67], [0.58, 0.67]], iron, 0.76);
  }
  private font(): void {
    this.box([0.2, 0.2, 0.6, 0.6], this.it.face, 0.2);
    this.disc([0.5, 0.5, 0.37], linen, 0.64);
    this.disc([0.5, 0.5, 0.26], water, 0.56);
    this.disc([0.58, 0.42, 0.065], steel, 0.57);
  }
  private vestments(): void {
    this.box([0.08, 0.13, 0.84, 0.74], dark, 0.67);
    for (const [i, cloth] of [russet, linen, [88, 69, 109] as const].entries()) {
      const x = 0.13 + i * 0.26;
      this.box([x, 0.18, 0.22, 0.64], cloth, 0.74, 0.06);
      this.box([x, 0.63, 0.22, 0.09], brass, 0.76);
    }
  }
}
