import type { Box, Point } from '../plan-types';
import { BlockSketch } from './block-sketch';
import { BlockTurn } from './block-turn';
import { Most } from './most';
import type { StandGraph } from './stand-graph';
import type { Block } from './stand-types';

// What stands beside a court, from the foot of it up: a room; or a court of its own, already turned to it. ring:
// whether it is one of the ranges, and not only come to from the court.
interface Beside { id: string; long: number; block?: Block; ring: boolean }

// Rooms that stand with their walls against one another: ranges about a court, a gatehouse, and a room with others in a
// row along it.
export class BlockCourts {
  // A court open to whoever comes, with a range on either side of it and one across its end. within: the courts that
  // are come to from this one alone, which stand in its sides.
  static court(graph: StandGraph, ring: readonly string[], within: ReadonlyMap<string, Block>): Block {
    const [court, ...rest] = ring as [string, ...string[]];
    // What stands across the end is the greatest that has a room on either side of it.
    const foot = rest.slice(1, -1).reduce((p, q) =>
      this.long(graph, q) * graph.deep(q) > this.long(graph, p) * graph.deep(p) ? q : p);
    const i = rest.indexOf(foot), ranges = [rest.slice(0, i), rest.slice(i + 1).reverse()]
      .map(ids => ids.map((id): Beside => ({ id, long: this.long(graph, id), ring: true })));
    for (const id of graph.kids(court).filter(k => !ring.includes(k) && graph.room.get(k)!.open)) {
      const [a, b] = ranges.map(r => this.sum(r)) as [number, number], side = a > b ? 1 : 0, own = within.get(id);
      const block = own && BlockTurn.of(own, side ? 0 : 2);
      ranges[side]!.unshift({ id, long: block?.size[1] ?? this.long(graph, id), ring: false, ...block && { block } });
    }
    const [dl, dr, df] = [ranges[0]!.filter(b => !b.block), ranges[1]!.filter(b => !b.block), [{ id: foot }]]
      .map(own => Math.min(7, Most.of(5, own.map(b => graph.deep(b.id))))) as [number, number, number];
    const [cw, ch] = graph.size(court), tall = Most.of(ch, ranges.map(r => this.sum(r)));
    const wide = Math.max(cw, this.long(graph, foot) - dl - dr - 2), out = new BlockSketch(graph);
    out.room(court, [0, 0, wide, tall]).room(foot, [-dl - 1, -df - 1, dl + dr + wide + 2, df]);
    this.side(out, ranges[0]!, { court, foot, x: -dl - 1, deep: dl, wall: -1, tall });
    this.side(out, ranges[1]!, { court, foot, x: wide + 1, deep: dr, wall: wide, tall });
    return out.done(court);
  }
  private static long(graph: StandGraph, id: string): number {
    return graph.room.get(id)!.open ? graph.deep(id) : graph.size(id)[0];
  }
  private static sum(row: readonly Beside[]): number { return Most.row(row.map(b => b.long)); }
  // One side of a court, from its foot up: the ranges joined each to the next, and the last of them to what is across.
  private static side(out: BlockSketch, row: readonly Beside[], { court, foot, x, deep, wall, tall }:
  { court: string; foot: string; x: number; deep: number; wall: number; tall: number }): void {
    const plain = row.filter(b => !b.block).length, spare = tall - this.sum(row);
    let bottom = tall, last: string | undefined, n = 0;
    for (const { id, long, block, ring } of row) {
      const h = long + (block ? 0 : Math.floor(spare / plain) + (n++ < spare % plain ? 1 : 0)), y = bottom - h;
      if (block) {
        out.with(BlockTurn.moved(block, [x < 0 ? wall - block.size[0] : x, y]));
        const [, v, , tall_] = out.at.get(id)!;
        out.door(court, id, [wall, v + (tall_ >> 1)]);
      } else { out.room(id, [x, y, deep, h]); }
      if (!block && last === undefined) { out.door(court, id, [wall, y + (h >> 1)]); }
      if (ring && last !== undefined) { out.door(last, id, [x + (deep >> 1), bottom]); }
      if (ring) { last = id; }
      bottom = y - 1;
    }
    if (last !== undefined) { out.door(last, foot, [x + (deep >> 1), -1]); }
  }
  // Four fronts, each by where the gate, its hall and the two rooms of that are: the gate stands out from between the
  // rooms; the rooms come forward on either hand of it; it is as broad as all that is behind it; or both rooms are on
  // the one hand. And how far down each lets anything else come.
  private static readonly fronts: readonly { at: readonly Box[]; doors: readonly Point[]; front: number }[] = [
    { at: [[6, 7, 7, 4], [6, 0, 7, 6], [0, 0, 5, 6], [14, 0, 5, 6]], doors: [[9, 6], [5, 3], [13, 3]], front: 6 },
    { at: [[7, 7, 7, 4], [7, 0, 7, 6], [0, 0, 6, 13], [15, 0, 6, 13]], doors: [[10, 6], [6, 3], [14, 3]], front: 6 },
    { at: [[0, 7, 21, 4], [7, 0, 7, 6], [0, 0, 6, 6], [15, 0, 6, 6]], doors: [[10, 6], [6, 3], [14, 3]], front: 6 },
    { at: [[0, 12, 7, 4], [0, 0, 7, 11], [8, 0, 6, 5], [8, 6, 6, 5]], doors: [[3, 11], [7, 2], [7, 8]], front: 11 }];
  // What is come in by, the hall behind it, and the two rooms of that.
  static gatehouse(graph: StandGraph, ids: readonly [string, string, string, string], n = 0): Block {
    const { at, doors: [in_, a, b], front } = this.fronts[n]!, [gate, hall, one, two] = ids;
    const out = new BlockSketch(graph);
    for (const [i, id] of ids.entries()) { out.room(id, at[i]!); }
    return { ...out.door(gate, hall, in_!).door(hall, one, a!).door(hall, two, b!).done(gate), front };
  }
  // A room with others in a row along it that are come to from it alone.
  static suite(graph: StandGraph, hub: string, ids: readonly string[]): Block {
    const [own, h] = graph.room.get(hub)!.size, deep = Most.of(0, ids.map(id => graph.size(id)[1]));
    const long = Math.max(own, Most.row(ids.map(id => graph.size(id)[0])));
    const out = new BlockSketch(graph).room(hub, [0, deep + 1, long, h]);
    for (const [id, x, w] of BlockSketch.row(ids, long, k => graph.size(k)[0])) {
      out.room(id, [x, 0, w, deep]).door(hub, id, [x + (w >> 1), deep]);
    }
    return out.done(hub);
  }
}
