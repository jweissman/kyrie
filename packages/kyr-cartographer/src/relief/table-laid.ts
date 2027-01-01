import type { Point } from '../plan-types';
import type { StructureLaid } from '../structure-types';
import type { Colour } from './brush';
import { ThingBrush, type Placed } from './thing-brush';

const paper: Colour = [184, 166, 128], page: Colour = [198, 182, 146], ink: Colour = [92, 70, 54];
const red: Colour = [158, 48, 36], brass: Colour = [208, 162, 78], lead: Colour = [98, 100, 108];
const pale: Colour = [180, 156, 114], dark: Colour = [56, 36, 27], clay: Colour = [158, 118, 78];
const wine: Colour = [72, 24, 28];

// What a long table is in use for, told by a few large things, where it is not only what was left there. Each has its
// place on the table and is told from its own middle, in hundredths of a square, and its height from the table's top.
export class TableLaid {
  private static readonly top = 0.49;
  private at: Point = [0, 0];
  private angle = 0;
  constructor(private readonly it: Placed, private readonly by: ThingBrush) {}
  lay(what: StructureLaid): void { this[what](); }
  private put(at: Point, angle = 0): this { this.at = at; this.angle = angle; return this; }
  private point([x, y]: Point): Point {
    const c = Math.cos(this.angle), s = Math.sin(this.angle), { it: { cx, cy }, at: [a, b] } = this;
    return [cx + (a + x * c - y * s) / 100, cy + (b + x * s + y * c) / 100];
  }
  private static up(z: number): number { return TableLaid.top + z / 100; }
  private flat(colour: Colour, z: number, ...corners: Point[]): this {
    this.by.on.shape(corners.map(p => this.point(p)), { colour, high: TableLaid.up(z), sheer: true });
    return this;
  }
  private slab(colour: Colour, z: number, [x, y, w, h]: readonly [number, number, number, number]): this {
    return this.flat(colour, z, [x, y], [x + w, y], [x + w, y + h], [x, y + h]);
  }
  private line(colour: Colour, [z, wide]: Point, ...points: Point[]): this {
    this.by.on.line(points.map(p => this.point(p)), wide / 100, { colour, high: TableLaid.up(z) });
    return this;
  }
  private disc(colour: Colour, [z, r, to = z]: readonly [number, number, number?], at: Point = [0, 0]): this {
    const [x, y] = this.point(at);
    this.by.on.round(x, y, r / 100, { colour, high: TableLaid.up(z), to: TableLaid.up(to) });
    return this;
  }
  private cup(): void { this.disc(clay, [15, 10]).disc(wine, [13, 7]); }
  // Shut, on another or on the table, with the edges of its leaves to whoever looks.
  private volume(colour: Colour, z: number): void {
    this.slab(ThingBrush.of3(colour, 0.7), z + 2, [-25, -31, 50, 62]).slab(page, z + 8, [-22, -29, 46, 58]);
    this.slab(colour, z + 11, [-25, -31, 50, 56]).slab(ThingBrush.of3(colour, 0.66), z + 11.5, [-25, -31, 9, 56]);
    this.slab(brass, z + 12, [-8, -18, 24, 5]).slab(brass, z + 12, [-8, 8, 24, 5]);
  }
  private open(): void {
    this.slab(red, 2, [-50, -35, 100, 70]).slab(paper, 6, [-46, -32, 92, 64]);
    for (const x of [-44, 3]) {
      this.slab(page, 9, [x, -31, 41, 60]);
      for (const y of [-22, -12, -2, 8, 18]) {
        this.slab(y === -22 ? red : ink, 9.5, [x + 6, y, y === 18 ? 18 : 29, 3.4]);
      }
    }
    this.slab(ThingBrush.of3(paper, 0.6), 5, [-2, -32, 4, 64]);
  }
  // A sheet as long as an arm: a coast, an island, and a way by sea that somebody has pricked out as far as here.
  private chart(): void {
    this.put([-22, 0], 0.03).slab([176, 148, 98], 1, [-142, -80, 284, 160]);
    this.slab([98, 126, 128], 1.5, [-134, -72, 268, 144]);
    for (const shore of [[[-134, -72], [-18, -72], [-38, -46], [-24, -22], [-62, -6], [-52, 24], [-90, 38], [-80, 72],
      [-134, 72]], [[134, 72], [62, 72], [54, 46], [86, 30], [92, 2], [134, -10]],
    [[16, -32], [42, -48], [62, -30], [40, -12]]] as const) {
      this.flat(paper, 2, ...shore).line([142, 104, 62], [2.2, 3], ...shore, shore[0]);
    }
    const way: readonly Point[] = [[-48, 10], [-22, 24], [8, 22], [30, 8], [54, 4], [72, -18]];
    for (const [i, [x, y]] of way.slice(1).entries()) {
      const [a, b] = way[i]!;
      this.line(red, [3, 5], [a, b], [a + (x - a) * 0.62, b + (y - b) * 0.62]);
    }
    this.disc(red, [4, 8], [72, -18]).disc(paper, [4.5, 3.5], [72, -18]);
    for (const at of [[-124, -62], [124, -62], [-124, 62]] as const) {
      this.disc(lead, [10, 12], at).disc(brass, [14, 5], at);
    }
    // The compasses lie open where the last leg ends.
    this.line(brass, [5, 5], [76, -22], [104, -50], [112, -12]).disc(brass, [8, 6], [104, -50]);
    this.put([184, -34], 0.5).slab(pale, 12, [-42, -8, 84, 16]).slab(red, 12.5, [-6, -8, 12, 16]);
    this.put([188, 12], 0.34).slab(paper, 12, [-40, -8, 80, 16]); this.put([190, 58]).cup();
  }
  // Half of a page, the pen laid down across it, and the book that it was being copied from.
  private letter(): void {
    this.put([48, 12], -0.1).slab([158, 140, 104], 0.8, [-43, -56, 88, 114]).slab(page, 1, [-44, -58, 86, 112]);
    for (let i = 0; i < 5; i++) { this.slab(ink, 1.5, [-34, -46 + i * 12, i === 4 ? 30 : 66, 3.6]); }
    this.line([222, 218, 206], [5, 7], [14, 6], [58, 42]).line(ink, [4, 3], [-2, -6], [14, 6]);
    this.put([116, -30]).disc([40, 42, 62], [16, 14]).disc([14, 14, 26], [16.5, 7]);
    this.put([-64, 12], 0.06).open(); this.put([-176, -24], 0.24).volume([62, 88, 78], 0);
    this.put([-172, -26], 0.04).volume([122, 66, 42], 12); this.put([132, 44]).cup();
    for (const [i, turn] of [0.3, -0.16].entries()) {
      this.put([190, -12 + i * 10], turn).slab(i ? page : paper, 0.8 + i, [-28, -38, 56, 76]);
    }
  }
  // Brought from the shelves and not yet taken back to them: four to a pile at the most, since whatever is as high as
  // somebody stops their sight.
  private volumes(): void {
    const covers: readonly Colour[] = [[142, 50, 35], [48, 98, 86], [110, 64, 38], [74, 70, 116], [150, 116, 60]];
    for (const [x, y, many, first] of [[-190, -26, 3, 4], [-118, 26, 2, 3], [116, -26, 4, 0],
      [190, 22, 3, 3]] as const) {
      for (let j = 0; j < many; j++) {
        this.put([x, y], [0.1, -0.14, 0.04][(first + j) % 3]).volume(covers[(first + j) % 5]!, j * 12);
      }
    }
    this.put([-4, 12], -0.05).open();
  }
  // A board between two stools, with what each has taken beside it.
  private game(): void {
    this.put([0, 0]).slab(dark, 6, [-72, -72, 144, 144]);
    for (let i = 0; i < 36; i++) {
      const across = i % 6, down = Math.floor(i / 6);
      this.slab((across + down) % 2 ? [128, 82, 50] : pale, 7, [across * 22 - 66, down * 22 - 66, 22, 22]);
    }
    for (const [x, y, light] of [[0, 0], [3, 0], [1, 1], [4, 1], [2, 2], [3, 3, 1], [1, 4, 1], [4, 4, 1], [2, 5, 1],
      [5, 5, 1]] as const) {
      this.man([x * 22 - 55, y * 22 - 55], 7, !!light);
    }
    for (const [i, at] of ([[-96, -52], [-92, -24], [-100, 2], [96, 48], [100, 20]] as const).entries()) {
      this.man(at, 0, i < 3);
    }
    this.put([-160, 36]).cup(); this.put([156, -40]).cup();
  }
  private man(at: Point, z: number, light: boolean): void {
    const c: Colour = light ? [216, 204, 174] : [40, 26, 28];
    this.disc(ThingBrush.of3(c, 0.8), [z + 5, 8], at).disc(c, [z + 20, 5, z + 14], at);
  }
}
