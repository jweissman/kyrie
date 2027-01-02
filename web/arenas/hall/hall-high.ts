import { GroundHeights, type GroundTold, type Point } from 'kyr-cartographer';
import type { Air, Piece } from '../../effects/spells/piece';
import type { Shown } from '../../effects/spells/fire-parts';
import { ArenaEye } from '../arena-eye';
import type { Frame, Ring, Stood, Thing } from '../arena-painter';

// Where a fight goes on at several heights (HallJoined), everybody and everything in it as it is seen from where
// whoever plays stands: so far up or down the page as the floor is that it is on. It is told as on one floor until
// then, and keeps the row that it is on, by which one is before another.
export class HallHigh {
  private static made: { of: GroundTold; heights: GroundHeights } | undefined;
  static heights(of: GroundTold): GroundHeights {
    if (this.made?.of !== of) { this.made = { of, heights: new GroundHeights(of) }; }
    return this.made.heights;
  }
  // All that is about whoever plays, as a blade or a shield is, goes by the floor that they are on, past an edge too.
  static level(shown: Shown, floor: number | undefined): Shown {
    if (floor === undefined) { return shown; }
    const { under, among, over } = shown;
    return { ...shown, under: this.on(under, floor), among: this.on(among, floor), over: this.on(over, floor) };
  }
  private static on(all: readonly Piece[], floor: number): Piece[] { return all.map(p => ({ ...p, floor })); }
  static of(frame: Frame): Frame {
    const { storeys, arena: { storeyed } } = frame;
    return storeys && storeyed?.ground && storeyed.beside
      ? new HallHigh(frame, storeyed.ground, storeys.up).all() : frame;
  }
  private readonly heights: GroundHeights;
  private readonly middle: Point;
  private readonly size: readonly [number, number];
  private constructor(private readonly frame: Frame, told: GroundTold, private readonly up: number) {
    const { view, size: [wide, tall] } = frame, [x, y] = view.view([0, 0]);
    this.heights = HallHigh.heights(told);
    this.size = [wide, tall];
    this.middle = [(wide / 2 - x) / view.scale, (tall / 2 - y) / view.scale];
  }
  private all(): Frame {
    const { frame, frame: { spells, rings, swing } } = this, seen = this.piece.bind(this);
    return { ...frame, things: frame.things.map(t => 'draw' in t ? this.somebody(t) : this.thing(t)),
      rings: rings.map(this.ring.bind(this)), ...swing && { swing },
      ...spells && { spells: { ...spells, under: spells.under.map(seen), among: spells.among.map(seen),
        over: spells.over.map(seen) } } };
  }
  // How much larger what is so much higher is seen.
  private nearer(over: number): number { return ArenaEye.nearer(over, this.frame.view.scale, this.size); }
  // Where a place at a height seems to be on the floor of whoever plays.
  private seen([x, y]: Point, high: number): Point {
    const over = high - this.up, by = this.nearer(over), { middle: [a, b] } = this;
    return [a + (x - a) * by, b + (y - ArenaEye.rise * over - b) * by];
  }
  private same(high: number): boolean { return Math.abs(high - this.up) < 0.01; }
  // Whoever plays is always where they are.
  private somebody(one: Stood): Stood {
    const { view, points } = this.frame, { at, id } = one, high = this.heights.at(at);
    if (id === 'walker' || this.same(high)) { return one; }
    const [a, b] = view.view(at), [x, y] = view.view(this.seen(at, high));
    return { ...one, row: one.row ?? at[1], unit: one.unit * this.nearer(high - this.up),
      put: [one.put[0] + (view.put(x) - view.put(a)) * points, one.put[1] + (view.put(y) - view.put(b)) * points] };
  }
  private thing(one: Thing): Thing {
    const high = this.heights.at(one.at);
    return this.same(high) ? one : { ...one, on: this.seen(one.at, high) };
  }
  private ring(one: Ring): Ring {
    const high = this.heights.at(one.at);
    return this.same(high) ? one : { ...one, row: one.row ?? one.at[1], at: this.seen(one.at, high) };
  }
  private piece(one: Piece): Piece {
    if (one.line) { return this.ribbon(one, one.line); }
    const high = one.floor ?? this.heights.at(one.at);
    return this.same(high) ? one : { ...one, row: one.row ?? one.at[1], at: this.seen(one.at, high) };
  }
  // A missile's trail, and what is laid, tell how high they are over the floor at each of their places; any other goes
  // straight from the one end to the other.
  private ribbon(one: Piece, line: readonly Air[]): Piece {
    const { heights } = this, [a, b] = [line[0]!, line.at(-1)!] as const;
    const [from, to] = [one.floor ?? heights.at(a.at), one.floor ?? heights.at(b.at)] as const;
    const straight = one.of !== 'boltTail' && !one.laid, last = line.length - 1;
    if (straight && this.same(from) && this.same(to)) { return one; }
    const put = this.put.bind(this, straight ? [from, to] : undefined);
    const [first, next] = one.turns ?? [];
    return { ...one, row: one.row ?? one.at[1], line: line.map((a, i) => put(a, last ? i / last : 0)),
      ...one.turns && { turns: [first && put(first, 0), next && put(next, 1)] } };
  }
  // ends: how high the floor is at either end, of what goes straight between them.
  private put(ends: Point | undefined, air: Air, part: number): Air {
    return { ...air, at: this.seen(air.at, ends ? ends[0] + (ends[1] - ends[0]) * part : this.heights.at(air.at)) };
  }
}
