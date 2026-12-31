import { Ground } from '../ground';
import type { Point, Side } from '../plan-types';
import type { StructureWay } from '../structure-types';
import type { AskedStandRoom, AskedStandWay, StoodStair } from './stood-asked';
import type { Lane } from './stand-types';
import { StoodLines } from './stood-lines';

// The ways of a place as they stand, told by where they go through its walls: a door in one that two rooms share, an
// arch where both are open to one another, and a passage where they stand apart.
export class StoodWays {
  // Half as wide as each is.
  private static readonly half = { arch: 0.95, door: 0.6, passage: 0.5, crawl: 0.3 };
  constructor(private readonly rooms: ReadonlyMap<string, AskedStandRoom>,
    private readonly ways: ReadonlyMap<string, AskedStandWay>) {}
  of({ way: { id, a, b }, squares }: Lane): StructureWay {
    const { name, crawl, state, seen } = this.ways.get(id)!, kind = squares.length > 3 ? crawl ? 'crawl' : 'passage'
      : !state && [a, b].every(r => this.arched(r)) ? 'arch' : 'door';
    return { id, name, a, b, kind, mouth: this.mouth(squares, StoodWays.half[kind]),
      ...state && { state }, ...seen && { seen } };
  }
  private arched(id: string): boolean {
    const { open, walk, arched } = this.rooms.get(id)!;
    return !!(open ?? walk ?? arched);
  }
  // A stretch for each leg of it, from just within the one room to just within the other.
  private mouth(squares: readonly Point[], half: number): Point[][] {
    const out: Point[][] = [], last = squares.length - 1;
    for (let i = 0; i < last;) {
      const d = StoodWays.toward(squares[i]!, squares[i + 1]!);
      let j = i + 1;
      while (j < last && StoodWays.toward(squares[j]!, squares[j + 1]!) === d) { j++; }
      out.push(StoodWays.leg([squares[i]!, squares[j]!], d, [i ? half : -0.05, j < last ? half : -0.05], half));
      i = j;
    }
    return out;
  }
  private static toward([x, y]: Point, [u, v]: Point): Side { return u > x ? 0 : v > y ? 1 : u < x ? 2 : 3; }
  // over: how far past the middle of its first square and its last it goes.
  private static leg([[ax, ay], [bx, by]]: readonly [Point, Point], d: Side, over: Point, half: number): Point[] {
    const [dx, dy] = [Ground.dx[d], Ground.dy[d]], [hx, hy] = [Math.abs(dy) * half, Math.abs(dx) * half];
    const [px, qx, py, qy] = [ax + 0.5 - dx * over[0], bx + 0.5 + dx * over[1], ay + 0.5 - dy * over[0],
      by + 0.5 + dy * over[1]];
    const [l, t] = [Math.min(px, qx) - hx, Math.min(py, qy) - hy];
    return StoodLines.box([l, t, Math.max(px, qx) + hx - l, Math.max(py, qy) + hy - t])
      .map(([x, y]): Point => [StoodLines.near(x), StoodLines.near(y)]);
  }
  static stair({ way: { id, name, a, b, crawl, state, seen }, at, down }: StoodStair): StructureWay {
    const line = StoodLines.box(at);
    return { id, name, a, ...b !== undefined && { b }, kind: crawl ? 'crawl' : 'steps', mouth: [line, line], down, ...state && { state }, ...seen && { seen } };
  }
  // The way in, at the foot of the first room.
  static gate(name: string, room: string, [x, y, w, h]: readonly [number, number, number, number]): StructureWay {
    const middle = x + (w >> 1) + 0.5;
    return { id: 'way_in', name, a: room, kind: 'gate', mouth: [StoodLines.box([middle - 0.95, y + h - 0.45, 1.9, 2.05])] };
  }
}
