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
  // What is come in by, the hall behind it, and a room on either hand of that.
  static gatehouse(graph: StandGraph, [gate, hall, a, b]: readonly [string, string, string, string]): Block {
    const block = new BlockSketch(graph).room(gate, [6, 7, 7, 4]).room(hall, [6, 0, 7, 6]).room(a, [0, 0, 5, 6])
      .room(b, [14, 0, 5, 6]).door(gate, hall, [9, 6]).door(hall, a, [5, 3]).door(hall, b, [13, 3]).done(gate);
    return { ...block, front: 6 };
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
