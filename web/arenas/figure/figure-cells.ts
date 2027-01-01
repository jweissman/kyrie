import type { Done, Wanted } from './drawn';
import type { FigureHands } from './figure-hands';
import { Moves, type Move } from './moves';

type Box = readonly [number, number, number, number];
// How large the pictures of a set are, in points to a square; how many ways of facing are drawn, and the first of them.
export interface Size { unit: number; ways: number; fine: number; from?: number }
// A picture ready to be laid: what it is cut from, where of it, and where in the cut the middle of their feet is.
export interface Laid { picture: HTMLCanvasElement; cut: Box; foot: readonly [number, number]; unit: number }
// exact: it is the very one wanted; whole: all of its movement is there.
export interface Both { figure: Laid; shade: Laid; exact: boolean; whole: boolean }
interface Sheet { figure: HTMLCanvasElement; shade: HTMLCanvasElement; has: boolean[]; asked: boolean[]; many: number }

// The pictures of somebody, each drawn when it is first wanted and then kept: a sheet to a movement, the ways of facing
// across it and its moments down. Until the one wanted is there, the nearest to it that is there is shown.
export class FigureCells {
  readonly took: number[] = [];
  private readonly sheets: Partial<Record<Move, Sheet>> = {};
  private readonly size: readonly [number, number];
  private readonly foot: readonly [number, number];
  private readonly shade: Wanted['shade'];
  constructor(private readonly hands: FigureHands, private readonly of: Size, private readonly came: () => void) {
    const { unit } = of, dark = Math.round(Math.min(unit, 120) / 2);
    this.size = [Math.round(unit * 1.6), unit * 2];
    this.foot = [Math.round(unit * 0.8), Math.round(unit * 1.55)];
    this.shade = { unit: dark, size: [Math.round(dark * 1.9), Math.round(dark * 1.7)], foot: [Math.round(dark * 0.6), Math.round(dark * 0.5)] };
  }
  private sheet(move: Move): Sheet {
    const { ways } = this.of, down = Moves.moments[move], [[w, h], { size: [v, t] }] = [this.size, this.shade];
    return this.sheets[move] ??= { figure: this.canvas(w * ways, h * down), shade: this.canvas(v * ways, t * down), has: [], asked: [], many: 0 };
  }
  private canvas(width: number, height: number): HTMLCanvasElement { return Object.assign(document.createElement('canvas'), { width, height }); }
  // Where somebody is in a movement, as the nearest picture of it: its way of facing and its moment.
  private place(facing: number, move: Move, part: number): [number, number] {
    const { ways, from = 0 } = this.of, down = Moves.moments[move], whole = (n: number, by: number): number => ((Math.round(n) % by) + by) % by;
    return [whole((facing - from) / (2 * Math.PI) * ways, ways), whole(part * down, down)];
  }
  // The picture wanted, or the nearest there is, or none yet. The moments of that way of facing are asked for; those of
  // the other ways only by rest, when nothing else is wanted more.
  at(facing: number, move: Move, part: number): Both | undefined {
    const at = this.place(facing, move, part), sheet = this.sheet(move), { ways } = this.of;
    this.fill(move, at, false);
    const order = this.near(at, [ways, Moves.moments[move]]), to = order.find(([x, y]) => sheet.has[y * ways + x]);
    if (!to) { return undefined; }
    return { figure: this.cut(sheet.figure, to, this.size, { foot: this.foot, unit: this.of.unit }),
      shade: this.cut(sheet.shade, to, this.shade.size, this.shade), exact: to === order[0],
      whole: sheet.many === ways * Moves.moments[move] };
  }
  rest(facing: number, move: Move, part: number): void { this.fill(move, this.place(facing, move, part), true); }
  private cut(picture: HTMLCanvasElement, [x, y]: readonly [number, number], [w, h]: readonly [number, number],
    { foot, unit }: { foot: readonly [number, number]; unit: number }): Laid {
    return { picture, cut: [x * w, y * h, w, h], foot, unit };
  }
  // Every picture of a sheet, the nearest to one first: a moment off is nearer than a way of facing off.
  private near([x, y]: readonly [number, number], [ways, down]: readonly [number, number]): [number, number][] {
    const off = (a: number, b: number, by: number): number => Math.min((a - b + by) % by, (b - a + by) % by);
    return Array.from({ length: ways * down }, (_, n): [number, number] => [n % ways, Math.floor(n / ways)])
      .map(p => ({ p, far: off(p[0], x, ways) * 3 + off(p[1], y, down) })).sort((a, b) => a.far - b.far).map(({ p }) => p);
  }
  // Asks for what is still wanted, the nearest first, for as many as can draw.
  private fill(move: Move, at: readonly [number, number], all: boolean): void {
    const sheet = this.sheet(move), { ways, unit, fine, from = 0 } = this.of, down = Moves.moments[move];
    if (!this.hands.ready) { return; }
    const order = this.near(at, [ways, down]);
    while (this.hands.ready) {
      const next = order.find(([x, y]) => (all || x === at[0]) && !sheet.asked[y * ways + x]);
      if (!next) { return; }
      const [x, y] = next;
      sheet.asked[y * ways + x] = true;
      this.hands.ask({ facing: from + x / ways * 2 * Math.PI, move, part: y / down, unit, fine, size: this.size, foot: this.foot,
        shade: this.shade }, this.put.bind(this, sheet, next));
    }
  }
  private put(sheet: Sheet, [x, y]: readonly [number, number], { figure, shade, took }: Done): void {
    const [w, h] = this.size, [v, t] = this.shade.size;
    sheet.figure.getContext('2d')!.putImageData(new ImageData(figure, w, h), x * w, y * h);
    sheet.shade.getContext('2d')!.putImageData(new ImageData(shade, v, t), x * v, y * t);
    sheet.has[y * this.of.ways + x] = true;
    sheet.many++;
    this.took.push(took);
    this.came();
  }
}
