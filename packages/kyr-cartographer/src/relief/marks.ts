import { Traces } from '../traces';
import { FloorTraces } from './floor-traces';
import type { Point } from '../plan-types';
import { PlanWalls } from '../plan-walls';
import { Scan } from '../scan';
import type { StructureMark } from '../structure-types';
import type { Brush, Colour, Paint } from './brush';
import { HouseWalls } from './house-walls';
import type { Mask } from './mask';
import type { Sheet } from './sheet';
import { Turf } from './turf';

// What is wet: water, or what stands where water would.
export type Wet = 'water' | 'lava' | 'ice';

// What a building has lying on its floors: laid in the order it is told in, each over those before it. The record says
// what a thing is, and here is how it looks in such a building.
export class Marks {
  private static readonly gold: Colour = [204, 168, 96];
  private static readonly carpets: readonly Colour[] = [[112, 35, 38], [50, 72, 76], [84, 46, 62], [48, 66, 48],
    [70, 58, 92], [98, 66, 34], [44, 60, 108]];
  private constructor(private readonly sheet: Sheet, private readonly on: Brush) {}
  // on: what lies flat on the floor. wet: where each kind of water is, four points to a square.
  static of(sheet: Sheet, on: Brush, wet: Readonly<Record<Wet, Mask>>): void {
    const marks = new Marks(sheet, on);
    if (sheet.plan.shapes?.theme === 'manor') { marks.boarded(); }
    for (const mark of sheet.plan.shapes?.marks ?? []) {
      if (mark.lies === 'ground' || mark.lies === 'slabs' || mark.lies === 'setts'
        || (mark.lies === 'earth' && sheet.ground) || Turf.is(sheet, mark)) { continue; }
      if (mark.lies === 'water' || mark.lies === 'lava' || mark.lies === 'ice') {
        // Nothing told of before it is seen under it.
        on.clear(mark.at); wet[mark.lies].with(mark.at);
      } else { marks.lay(mark); }
    }
  }
  // A house has boards in the rooms that are lived in, and flags where there is work or mud.
  private boarded(): void {
    const { rooms, ways } = this.sheet.plan, boards = new Set(rooms.filter(r => HouseWalls.best.has(r.use)
      || r.use === 'cell' || r.use === 'gallery').map(r => r.id));
    for (const { a, b, mouth } of ways) {
      if (!boards.has(a) && !boards.has(b)) { continue; }
      for (const line of mouth ?? []) { this.on.shape(line, { colour: [92, 60, 38] }); }
    }
    for (const { id, outline } of rooms) { if (boards.has(id)) { this.boards(outline, { colour: [122, 80, 48] }); } }
  }
  private lay(mark: StructureMark): void {
    const { on, sheet: { stone } } = this, { at, lies, tone = 0, through } = mark, dark = 1 - (through ?? 0.06);
    if (Traces.has(lies)) { FloorTraces.draw(on, lies, at); return; }
    if (mark.line) {
      on.band(at, mark.wide ?? 0.12, { colour: this.colour(mark), dark: through === undefined ? 0.86 : dark });
      return;
    }
    switch (lies) {
      case 'carpet': {
        const [x, y] = Marks.middle(at), [, , w, h] = Marks.bounds(at), far = Math.max(w, h) / 2;
        on.shape(at, { colour: this.colour(mark), dark: 0.94 });
        const inner = at.map(([a, b]): Point => [x + (a - x) * (1 - 0.18 / far), y + (b - y) * (1 - 0.18 / far)]);
        on.line([...inner, inner[0]!], 0.06, { colour: Marks.gold, dark: 0.75 });
        return;
      }
      case 'tile': this.tiles(at, stone.tiles
        ?? [Marks.toned(stone.floor, 1.2), Marks.toned(stone.floor, 0.98)]); return;
      case 'planks': this.boards(at, { colour: [138, 96, 62] }); return;
      case 'steps': this.steps(at, tone); return;
      default: on.shape(at, { colour: this.colour(mark), dark });
    }
  }
  private colour({ lies, tone = 0 }: StructureMark): Colour {
    const { floor, inlay } = this.sheet.stone;
    switch (lies) {
      case 'carpet': return Marks.carpets[tone % Marks.carpets.length]!;
      case 'grass': return tone ? [70, 78, 48] : [70, 104, 52];
      case 'earth': return tone ? [152, 118, 78] : [84, 66, 46];
      // What is under water is dark, so that it shows what stands over it.
      case 'bed': return [26 + 6 * tone, 30 + 7 * tone, 40 + 8 * tone];
      case 'path': return [198, 187, 160];
      case 'planks': return [138, 96, 62];
      case 'inlay': return tone ? Marks.toned(floor, tone === 1 ? 0.6 : 1.3) : inlay ?? Marks.gold;
      default: return Marks.toned(floor, 1.2);
    }
  }
  static toned([r, g, b]: Colour, by: number): Colour { return [r * by, g * by, b * by]; }
  private static middle(at: readonly Point[]): Point {
    return [at.reduce((n, p) => n + p[0], 0) / at.length, at.reduce((n, p) => n + p[1], 0) / at.length];
  }
  // The left, the top, and how far across and down.
  private static bounds(at: readonly Point[]): [number, number, number, number] {
    const [l, t, r, f] = at.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x),
      Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
    return [l!, t!, r! - l!, f! - t!];
  }
  // Squares of two stones by turns, all of each that is within the line.
  private tiles(at: readonly Point[], [pale, dark]: readonly [Colour, Colour]): void {
    const { on } = this, [x, y, w, h] = Marks.bounds(at);
    on.shape(at, { colour: pale, dark: 0.92 });
    for (let j = Math.floor(y); j < y + h; j++) {
      for (let i = Math.floor(x); i < x + w; i++) {
        if ((i + j) % 2 === 0) { continue; }
        const whole = [[0.02, 0.02], [0.98, 0.02], [0.98, 0.98], [0.02, 0.98]]
          .every(([u, v]) => PlanWalls.holds(at, i + u!, j + v!));
        if (whole) { on.box([i, j, 1, 1], { colour: dark, dark: 0.92 }, 0); }
      }
    }
  }
  // Boards laid the longer way of it, each a little unlike the next.
  private boards(at: readonly Point[], paint: Paint): void {
    const [, , w, h] = Marks.bounds(at), wide = 0.4;
    this.rows(at, [w >= h, wide], (box, i) => {
      this.on.box(box, { colour: Marks.toned(paint.colour, 0.9 + 0.2 * ((i * 7) % 5) / 4) }, 0);
    }, 0.05);
  }
  // Steps going up to a side, each a little lighter than the one below it.
  private steps(at: readonly Point[], side: number): void {
    const { on, sheet: { stone: { floor } } } = this, [, , w, h] = Marks.bounds(at), level = side % 2 === 1;
    const n = Math.max(2, Math.round((level ? h : w) / 0.5)), up = side === 0 || side === 1;
    on.shape(at, { colour: Marks.toned(floor, 0.5) });
    this.rows(at, [level, (level ? h : w) / n], (box, i) => {
      on.box(box, { colour: Marks.toned(floor, 0.74 + 0.5 * ((up ? i : n - 1 - i) + 0.5) / n) }, 0);
    }, 0.09);
  }
  // A shape cut into rows so far apart, across the page or, where it is not level, down it; apart: how much of each is
  // left before the next.
  private rows(at: readonly Point[], [level, deep]: readonly [boolean, number],
    put: (box: [number, number, number, number], i: number) => void, apart: number): void {
    const line = level ? at : at.map(([x, y]): Point => [y, x]), [, from, , far] = Marks.bounds(line),
      found: number[] = [];
    this.on.shape(at, { colour: Marks.toned(this.sheet.stone.floor, 0.42) });
    for (let i = 0; i * deep < far - 0.01; i++) {
      found.length = 0;
      const y = from + i * deep, tall = Math.min(deep, far - i * deep) - apart;
      Scan.row(line, y + deep / 2, found);
      for (let k = 0; k + 1 < found.length; k += 2) {
        const x = found[k]!, w = found[k + 1]! - x;
        put(level ? [x, y, w, tall] : [y, x, tall, w], i);
      }
    }
  }
}
