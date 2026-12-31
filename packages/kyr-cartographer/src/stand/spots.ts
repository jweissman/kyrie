import type { Box, Point, Side } from '../plan-types';
import { Plot } from './plot';
import type { Dice } from '../relief/dice';
import type { StandRoom, Block } from './stand-types';
import type { Standing } from './standing';

// A room, or a block of them, turned one way: how large it is; of a block, where along its near edge the room that is
// come to is, and the side it is come to from.
export interface Shape { size: Point; face?: Point; block?: Block; side?: Side }
export interface Spot { at: Box; side: Side; door: readonly Point[]; cost: number; block?: Block }
interface Asked { id: string; from: string; shape: Shape; gap: number }

// The ground beside a room where another could stand, wall to wall with it or a little way off, and how good each is.
export class Spots {
  constructor(private readonly standing: Standing, private readonly chance: Dice) {}
  beside(asked: Asked): Spot[] {
    const { standing: { plot, at: stood } } = this, { from, gap, shape: { size: [w, h], side: only } } = asked;
    const [X, Y, W, H] = stood.get(from)!, out: Spot[] = [];
    for (const side of [0, 1, 2, 3] as const) {
      if (only !== undefined && only !== side) { continue; }
      const up = side % 2 === 1, least = Math.min(3, up ? w : h, up ? W : H);
      for (let o = (up ? X - w : Y - h) + least; o <= (up ? X + W : Y + H) - least; o++) {
        const at: Box = side === 0 ? [X + W + gap, o, w, h] : side === 1 ? [o, Y + H + gap, w, h]
          : side === 2 ? [X - gap - w, o, w, h] : [o, Y - gap - h, w, h];
        if (!this.standing.behind(at) || !plot.free(at)) { continue; }
        const door = this.door(asked, at, side);
        if (door) { out.push(this.spot(asked, { at, side, door })); }
      }
    }
    return out.sort((p, q) => p.cost - q.cost);
  }
  // The squares of wall between two rooms that a door goes through, in the middle of what they have in common; none,
  // where something is in the way of it or another door is by it.
  private door({ id, from, gap, shape: { face, block, size: [w, h] } }: Asked, at: Box,
    side: Side): Point[] | undefined {
    const { plot, graph: { room }, at: stood } = this.standing, [X, Y, W, H] = stood.get(from)!, up = side % 2 === 1;
    const o = up ? at[0] : at[1], [q0, q1] = face ?? [0, up ? w : h];
    const [lo, hi] = [Math.max(up ? X : Y, o + q0), Math.min(up ? X + W : Y + H, o + q1)];
    const m = hi - lo < 2 ? undefined
      : Spots.middle([lo, hi], [[room.get(id)!, at], [room.get(from)!, [X, Y, W, H]]], up);
    if (m === undefined) { return undefined; }
    const door = Array.from({ length: gap }, (_, i): Point => side === 0 ? [X + W + i, m] : side === 1 ? [m, Y + H + i]
      : side === 2 ? [X - 1 - i, m] : [m, Y - 1 - i]), own = this.standing.no(from);
    if (door.some(([x, y], i) => plot.at(x, y) !== 0 || ((i || gap > 1) && !plot.free([x, y, 1, 1], 1, own)))) {
      return undefined;
    }
    const [end, by] = [door.at(-1)!, [-2, -1, 1, 2]];
    if ([door[0]!, end].some(([x, y]) => by.some(k => plot.at(x + (up ? k : 0), y + (up ? 0 : k)) === Plot.way))) {
      return undefined;
    }
    const near = block?.doors.some(d => Math.abs(at[0] + d.at[0] - end[0]) + Math.abs(at[1] + d.at[1] - end[1]) < 5);
    return near ? undefined : door;
  }
  // The square a door between two is on: in the middle of what they have in common, and of the side of a round one.
  static middle([lo, hi]: Point, of: readonly (readonly [StandRoom, Box])[], up: boolean): number | undefined {
    const round = new Set(of.filter(([r]) => r.round).map(([, [x, y, w, h]]) =>
      up ? x + Math.floor(w / 2) : y + Math.floor(h / 2)));
    if (!round.size) { return Math.floor((lo + hi) / 2); }
    const [m] = round;
    return round.size === 1 && m! >= lo && m! < hi ? m : undefined;
  }
  // The least cost is the best: that the whole is small and near to a square, that what is joined to it stands near,
  // and that what is still to come has somewhere to go.
  private spot({ id, from, gap, shape: { block } }: Asked, { at, side, door }: Omit<Spot, 'cost'>): Spot {
    const { graph, at: stood, plot, box: [l, t, r, f] } = this.standing, need = graph.under(id), [x, y, w, h] = at;
    const [L, T] = [Math.min(l, x), Math.min(t, y)], [wide, tall] = [Math.max(r, x + w) - L, Math.max(f, y + h) - T];
    const near = Math.hypot(x + w / 2 - L - wide / 2, y + h / 2 - T - tall / 2), up = side % 2 === 1;
    const [X, Y, W, H] = stood.get(from)!, of = graph.room.get(from)!, own = graph.room.get(id)!, m = door[0]!;
    const off = Math.abs(up ? m[0] + 0.5 - X - W / 2 : m[1] + 0.5 - Y - H / 2);
    const ahead = need > 4 && !plot.free(Plot.strip(at, side, 12), 0) ? 40 : 0;
    const apart = graph.near(id).filter(n => n.to !== from && stood.has(n.to)).reduce((sum, n) => {
      const [u, v, p, q] = stood.get(n.to)!;
      return sum + Math.max(0, u - x - w, x - u - p) + Math.max(0, v - y - h, y - v - q);
    }, 0);
    const cost = Math.max(wide, tall) * 1.7 + Math.sqrt(wide * tall) * 0.8 + near * (need < 6 ? 0.35 : -0.25) + gap * 7
      + ahead + (own.apse || need > 8 ? off * 1.6 : 0) + apart * 2 + this.chance.next() * 4
      + (own.open && side === 1 && need > 3 ? 4 : 0)
      // Nothing stands against the round end of a room.
      + (of.apse && (W > H ? !up : up) ? 30 : 0);
    return { at, side, door, cost, ...block && { block } };
  }
}
