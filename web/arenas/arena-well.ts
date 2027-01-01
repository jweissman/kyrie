import type { Point } from 'kyr-cartographer';
import { ArenaDeck } from './arena-deck';
import { ArenaEye } from './arena-eye';
import type { ArenaLens } from './arena-lens';
import type { Arena, Flight, Storeyed } from './arena-types';

// What may be over somebody: each floor and how high it is; and what is built.
export interface Over { floors: readonly { arena: Arena; up: number }[]; masses: Storeyed['masses'];
  stairs?: Storeyed['stairs'] }
// How a place is looked at: the lens, whose squares are as high as whoever plays is; and the view's size.
// opens: how far about them it goes, where that is not as elsewhere.
export interface Looks { lens: ArenaLens; size: readonly [number, number]; opens?: number }
// The opening as it is now: where its middle is on the page, in points, and how wide it is; how much of it is open,
// from 0 to 1; the row of the floor and the height that whoever plays is at, before and over which it is.
export interface Opened { at: readonly [number, number]; wide: number; open: number; row: number; up: number }

// One opening through all that is over whoever plays, and all that stands before them, so that they and the floor about
// them are seen whole from wherever the eye is (OR-14324). It is one round well: every floor and every building in the
// way is open there at once, and further the higher it is. Whether there is need of it is asked by the eye that draws
// (ArenaEye): along the line to it from places about them.
export class ArenaWell {
  // How far about them it goes, in squares, and how much of that is open to the last of it; how much further with each
  // square up; how high a floor is over them before it is open wholly, and a wall, whose foot is left to show where it
  // stands; and how far it goes in solid ground, which has nothing under it, and is opened about them alone.
  static readonly wide = 5.6;
  static readonly whole = 0.7;
  static readonly more = 0.06;
  static readonly over = 1.6;
  static readonly stub = 0.5;
  static readonly ground = 0.42;
  // How far up from their feet the middle of it is.
  static readonly middle = 0.8;
  // How long it takes to open and to close, and how long it waits before that, in milliseconds.
  private static readonly opens = 240;
  private static readonly closes = 700;
  private static readonly waits = 450;
  // Where about them it is asked, in squares: far enough that it is open before they have come under anything; and
  // further, of one that is open already, so that it does not come and go.
  private static readonly near = ArenaWell.about(2.4);
  private static readonly far = ArenaWell.about(3.4);
  private open = 0;
  private since = 0;
  private fresh = true;
  private last?: Opened;
  private static about(far: number): Point[] {
    return [[0, 0], [0, -0.9], ...Array.from({ length: 8 }, (_, i): Point =>
      [far * Math.cos(i * Math.PI / 4), (far * Math.sin(i * Math.PI / 4)) * 0.8 - ArenaWell.middle])];
  }
  // at: where they are; up: how high that is. stair: the one that they are on.
  next({ at, up, stair }: { at: Point; up: number; stair?: string }, over: Over, looks: Looks, ms: number): Opened {
    const { opens, closes, waits, near, far, middle } = ArenaWell, { lens, opens: wide = ArenaWell.wide } = looks;
    const needs = !!stair || (this.open ? far : near).some(([a, b]) =>
      ArenaWell.covers(lens.view([at[0] + a, at[1] + b]), { at, up }, over, looks));
    this.since = needs ? 0 : this.since + ms;
    if (this.fresh) { this.open = needs ? 1 : 0; }
    else if (needs) { this.open = Math.min(1, this.open + ms / opens); }
    else if (this.since > waits) { this.open = Math.max(0, this.open - ms / closes); }
    this.fresh = false;
    const [x, y] = lens.view(at);
    return this.last = { at: [x, y - middle * lens.scale], wide: wide * lens.scale, open: this.open, row: at[1], up };
  }
  // Somebody is set down in another place, and what is over that is open from the first.
  again(): void { this.fresh = true; }
  get more(): boolean { return this.open > 0 && (this.open < 1 || this.since > 0); }
  // Whether anything higher than they are is drawn over a point of the page, or anything that stands before them.
  static covers(point: Point, { at: [, row], up }: { at: Point; up: number },
    { floors, masses = [], stairs = [] }: Over,    { lens, size }: Looks): boolean {
    return floors.some(({ arena, up: high }) => high > up + 0.5
      && ArenaDeck.holds(arena, ArenaEye.storey(lens, size, high - up).square(point), 0.7))
      || masses.some(({ outline, from, to, roof, ground }) => !ground && to > up + 0.5 && ArenaDeck.crosses(outline,
        ArenaWell.towards(point, [Math.max(from, up) - up, to + (roof === 'flat' ? 0.4 : 1.5) - up], { lens, size }), row))
      || stairs.some(s => s.to > up + 0.5 && ArenaWell.behind(s, row) > 0 && ArenaDeck.crosses(ArenaDeck.box(s.at),
        ArenaWell.towards(point, [Math.max(s.from, up) - up, s.to - up], { lens, size }), row));
  }
  // How much of a stair is open to somebody in a row: nothing to who is on it or by it, and all to who is behind it.
  static behind({ at: [, top] }: Flight, row: number): number { return ArenaWell.soft(0, 0.6, top - row); }
  // The line from a point of the page to the eye, over the floor, from one height to another.
  private static towards(point: Point, ups: readonly [number, number], { lens, size }: Looks): [Point, Point] {
    const [low, high] = ups;
    return [ArenaEye.storey(lens, size, low).square(point), ArenaEye.storey(lens, size, high).square(point)];
  }
  // How much is left of something that is so high, at a point of the page, and at a row of the floor where it stands
  // (a floor has none): as the card has it (well-shader.ts). ground: that it is solid ground, or lies on that.
  static left({ at: [x, y], wide, open, row, up }: Opened, [a, b]: Point, high: number,
    { at = Infinity, ground = false }: { at?: number; ground?: boolean } = {}): number {
    const [far] = ArenaWell.through({ wide, open, up }, high, ground), { soft, whole, over, stub } = ArenaWell;
    const part = open * soft(0, at === Infinity ? over : stub, high - up);
    return 1 - part * soft(-0.1, 0.5, at - row) * (1 - soft(whole, 1, Math.hypot(a - x, b - y) / far));
  }
  // How wide it is in a floor so high, and how much of it is open there.
  static through({ wide, open, up }: Pick<Opened, 'wide' | 'open' | 'up'>, high: number,
    ground = false): [wide: number, open: number] {
    const { over, more, ground: less } = ArenaWell, far = Math.max(0, high - up);
    return [wide * (ground ? less : 1 + more * far), open * ArenaWell.soft(0, over, far)];
  }
  private static soft(this: void, from: number, to: number, n: number): number {
    const part = Math.min(1, Math.max(0, (n - from) / (to - from)));
    return part * part * (3 - 2 * part);
  }
  // Whether a floor so high is open at a point of the page, so that whatever is under it is what is seen there.
  opened(point: Point, high: number): boolean {
    return !!this.last && ArenaWell.left(this.last, point, high) < 0.5;
  }
}
