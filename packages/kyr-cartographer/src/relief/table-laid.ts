import type { Point } from '../plan-types';
import type { StructureLaid } from '../structure-types';
import type { Colour } from './brush';
import type { Vertex } from './surface';
import { Tables, type TableForm } from './tables';
import { ThingBrush } from './thing-brush';

const paper: Colour = [184, 166, 128], page: Colour = [198, 182, 146], ink: Colour = [92, 70, 54];
const red: Colour = [158, 48, 36], brass: Colour = [208, 162, 78], lead: Colour = [98, 100, 108];
const pale: Colour = [180, 156, 114], dark: Colour = [56, 36, 27], clay: Colour = [158, 118, 78];
const wine: Colour = [72, 24, 28];

// What a long table is in use for, told by a few large things, where it is not only what was left there. Each has its
// place on the table and is told from its own middle, in hundredths of a square, and its height from the table's top.
export class TableLaid extends Tables {
  private at: Point = [0, 0];
  private tilt = 0;
  lay(form: TableForm, setting?: Exclude<StructureLaid, 'crocks'>): void {
    this.build(form);
    if (setting) {
      // The same arrangement fits the shorter reading table. Scale about its surface.
      const [, , w, h] = this.it.box;
      this.scale = Math.min(1, (Math.max(w, h) - 0.3) / 4.7, (Math.min(w, h) - 0.24) / 1.76);
      this.lift = 0.49 * (1 - this.scale);
      this[setting]();
    } else { this.places(form); }
    this.finish();
  }
  private places(form: TableForm): void {
    const { dice, box: [, , w, h] } = this.it, width = Math.max(w, h) * 100 - 28;
    const count = Math.max(1, Math.floor(width / 80));
    if (form === 'pedestal' && w === 1 && h === 1) { this.cup(); return; }
    for (let i = 0; i < count; i++) {
      const x = width * ((i + 0.5) / count - 0.5), y = dice.either(11);
      if (form === 'parlour') { this.put([x, y], 0.12).slab(page, 1, [-20, -17, 32, 36]); }
      else { this.turn(pale, x - 9, y, 49, 9, 53, 15, 53, 12, 50, 9, 50, 0); }
      this.put([x + 20, y + 5]).cup();
    }
  }
  private put(at: Point, angle = 0): this { this.at = at; this.tilt = angle; return this; }
  private local([x, y]: Point, z: number): Vertex {
    const c = Math.cos(this.tilt), s = Math.sin(this.tilt), [a, b] = this.at;
    return [a + x * c - y * s, b + x * s + y * c, 49 + z];
  }
  private flat(colour: Colour, z: number, ...corners: Point[]): this {
    this.carve(colour, corners.map(p => this.local(p, z)), 49 + z);
    return this;
  }
  private slab(colour: Colour, z: number, [x, y, w, h]: readonly [number, number, number, number], base = 0): this {
    const [a, b] = this.local([x + w / 2, y + h / 2], z), angle = this.angle;
    this.angle += this.tilt;
    this.block(colour, a * Math.cos(this.tilt) + b * Math.sin(this.tilt),
      b * Math.cos(this.tilt) - a * Math.sin(this.tilt), 49 + base, w, h, z - base);
    this.angle = angle;
    return this;
  }
  private line(colour: Colour, [z, wide]: Point, ...points: Point[]): this {
    for (let i = 1; i < points.length; i++) {
      this.rod(colour, wide / 2, this.local(points[i - 1]!, z), this.local(points[i]!, z));
    }
    return this;
  }
  private disc(colour: Colour, [z, r, to = z]: readonly [number, number, number?], at: Point = [0, 0]): this {
    const [x, y] = this.local(at, z);
    this.turn(colour, x, y, 49, r, 49 + z!, r, 49 + to!, 0);
    return this;
  }
  private cup(): void { this.disc(clay, [15, 10]).disc(wine, [15.2, 7]); }
  // Shut, on another or on the table, with the edges of its leaves to whoever looks.
  private volume(colour: Colour, z: number): void {
    this.slab(ThingBrush.of3(colour, 0.7), z + 2, [-25, -31, 50, 62], z)
      .slab(page, z + 8, [-22, -29, 46, 58], z + 2);
    this.slab(colour, z + 11, [-25, -31, 50, 62], z + 8)
      .slab(ThingBrush.of3(colour, 0.66), z + 11.5, [-25, -31, 9, 62], z);
    this.slab(brass, z + 12, [-8, -18, 24, 5], z + 11).slab(brass, z + 12, [-8, 8, 24, 5], z + 11);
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
  // Bread from yesterday at the one end, and at the other the board and the trough of meal for today's.
  private loaves(): void {
    this.put([-170, 0], 0.05).slab([134, 88, 50], 3, [-84, -52, 168, 104]);
    for (const [i, [x, y]] of ([[-48, -20], [0, -24], [48, -18], [-24, 22], [28, 24]] as const).entries()) {
      this.disc([150, 92, 44], [4, 23, 16], [x, y]).disc([188, 128, 68], [13, 14, 19], [x - 2, y - 3]);
      this.line([216, 172, 112], [20, 3], [x - 9, y - 8 + i % 3], [x + 8, y - 1 - i % 2]);
    }
    this.put([40, 6], -0.04).slab([206, 190, 152], 1, [-62, -60, 124, 118]).disc([222, 206, 168], [2, 34, 9], [-8, 4]);
    this.put([176, -8]).disc([122, 76, 44], [14, 42]).disc([214, 198, 158], [15, 35, 22]);
    this.put([112, 52], 0.5).line(lead, [3, 7], [-30, 0], [16, 0]).line(dark, [5, 8], [16, 0], [34, 0]);
  }
  // What is being cut up for the pot, with the knife laid down by it.
  private roots(): void {
    this.put([-60, 4], -0.06).slab([158, 110, 64], 4, [-84, -50, 168, 100]);
    for (const [x, y] of [[-54, -24], [-34, -10], [-56, 4], [-30, 16]] as const) {
      this.line([196, 104, 42], [8, 11], [x - 16, y], [x + 14, y + 3])
        .line([74, 112, 52], [9, 6], [x - 30, y - 4], [x - 16, y]);
    }
    for (const [x, y] of [[20, -26], [38, -16], [24, -6]] as const) { this.disc([214, 190, 156], [6, 10, 15], [x, y]); }
    this.line(lead, [6, 8], [18, 26], [58, 20]).line(dark, [8, 9], [58, 20], [78, 17]);
    this.put([-212, -10]).disc([62, 96, 52], [3, 34, 26]).disc([104, 138, 74], [18, 20, 30], [-4, -5]);
    this.put([96, -28]).disc([62, 96, 52], [3, 28, 22]).disc([104, 138, 74], [14, 16, 25], [-3, -4]);
    this.put([196, 10]).disc([176, 94, 48], [26, 46]).disc([64, 40, 30], [27, 39]).cup();
  }
  // For those who are to carry them in: a jug, and cups set out in rows, one of them on its side.
  private cups(): void {
    this.put([-84, -22]).disc([150, 92, 60], [22, 22, 30]).disc([66, 34, 26], [31, 15]);
    for (const [i, x] of [-30, 4, 38, 72].entries()) {
      for (const y of [-34, 2]) { if (i < 3 || y > 0) { this.put([x, y]).cup(); } }
    }
    this.put([78, -36], 0.5).line(clay, [8, 18], [-10, 0], [8, 0]).disc(wine, [9, 7], [12, 0]);
    this.put([-60, 42], 0.1).slab([196, 186, 164], 1, [-34, -14, 68, 28]);
  }
  // A relief block and the first impression, with the same branch reversed on the paper.
  private proofs(): void {
    for (const [i, x] of [-130, 10].entries()) {
      const z = i ? 2 : 10, colour = i ? dark : pale, sign = i ? -1 : 1;
      this.put([x, 0], i ? 0.12 : -0.04).slab(i ? page : dark, z, [-54, -68, 108, 136]);
      this.line(colour, [z + 1, 5], [-16 * sign, 36], [12 * sign, -40]);
      for (let k = 0; k < 5; k++) {
        const a = (k * 5 - 12) * sign, b = 24 - k * 13, d = (k % 2 ? -1 : 1) * sign;
        this.flat(colour, z + 2, [a, b], [a + d * 12, b - 18], [a + d * 27, b - 20], [a + d * 18, b - 4]);
      }
      this.slab(i ? red : pale, z + 1, [-36, 47, 72, 5], z);
    }
    this.put([136, -22]).disc(lead, [9, 38]).disc([28, 28, 36], [10, 32]);
    this.put([137, 38], -0.14).slab(clay, 9, [-60, -5, 115, 10]).slab(dark, 16, [-52, -15, 54, 30]);
  }
  // The thread leads from a half-finished flower to the reel.
  private stitching(): void {
    const blue: Colour = [40, 94, 117], silk: Colour = [226, 149, 61];
    this.put([-148, 0], -0.05).slab(blue, 8, [-58, -52, 116, 104]).slab(page, 16, [-54, -44, 114, 92], 8)
      .slab(red, 24, [-50, -38, 108, 80], 16).slab(silk, 25, [-40, -38, 8, 80], 24);
    this.put([0, 0]).disc(brass, [9, 69]).disc(blue, [10, 61]).disc(silk, [11, 10]);
    for (let i = 0; i < 6; i++) {
      this.put([0, 0], i * Math.PI / 4).flat(page, 12, [11, 0], [31, -11], [48, 0], [31, 11]);
    }
    this.put([0, 0]).line(silk, [13, 4], [32, -27], [66, -8], [104, -20], [136, -18]);
    this.put([146, -26]).disc(clay, [5, 28]).disc(silk, [32, 22]).slab(clay, 36, [-24, -24, 48, 48], 32);
    this.put([150, 42], -0.28).line(lead, [5, 7], [-54, 0], [44, 0]).disc(page, [6, 6], [44, 0]);
  }
  private remedies(): void {
    const sage: Colour = [69, 111, 67], glaze: Colour = [58, 111, 110];
    this.put([-140, 0]).disc(paper, [34, 50]).disc(ink, [35, 41]).disc(sage, [36, 32]);
    this.rod(pale, 10, this.local([0, 0], 38), this.local([44, -46], 72));
    this.put([6, 0], -0.08).slab(page, 2, [-64, -57, 128, 114]);
    for (const [i, y] of [-36, 0, 35].entries()) {
      this.line(sage, [4, 4], [-48, y + 6], [32, y - 6])
        .flat(sage, 5, [-16, y], [8, y - 21], [26, y - 18], [16, y - 6])
        .disc(i === 1 ? red : brass, [7, 12], [32, y - 4]);
    }
    for (const [x, y] of [[130, -31], [179, 16], [119, 31]] as const) {
      this.turn(glaze, x, y, 49, 19, 52, 23, 77, 23, 85, 12, 94, 12, 94, 0);
      this.put([x, y]).disc(pale, [50, 9]);
    }
  }
  private man(at: Point, z: number, light: boolean): void {
    const c: Colour = light ? [216, 204, 174] : [40, 26, 28];
    this.disc(ThingBrush.of3(c, 0.8), [z + 5, 8], at).disc(c, [z + 20, 5, z + 14], at);
  }
}
