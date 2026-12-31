import type { Box, Point } from '../plan-types';
import { BlockSketch } from './block-sketch';
import type { StandGraph } from './stand-graph';
import type { Block } from './stand-types';

// Rooms that stand about open ground by the walks along it: a cloister; two houses with a garth between; and a garden
// with one walk over it and another over that.
export class BlockWalks {
  // How deep a walk is.
  private static readonly deep = 3;
  // How deep the terrace is between a walk and the one over it.
  private static readonly bank = 6;
  // Four walks, the first of them before whoever comes, and the garden they go round. What is come to from the other
  // three stands along the outside of them.
  static cloister(graph: StandGraph, ring: readonly string[]): Block {
    const { deep } = this, [s, w, n, e] = ring as [string, string, string, string];
    const garth = ring.flatMap(from => graph.kids(from).filter(id => graph.room.get(id)!.open && graph.alone(id))
      .map(id => ({ id, from })))[0];
    const limbs = [w, n, e].map(walk => graph.kids(walk).filter(id => !ring.includes(id) && id !== garth?.id)
      .map(id => this.limb(graph, id)));
    const [lw, ln, le] = limbs.map(own => own.reduce((k, b) => k + b.size[0] + 1, -1)) as [number, number, number];
    const wide = Math.max(14, 5 * graph.near(s).length - 6, ln - 8), tall = Math.max(9, lw, le);
    const all = wide + 2 * deep + 2, foot = tall + deep + 1, out = new BlockSketch(graph);
    out.room(s, [0, foot + 1, all, deep]).room(w, [0, deep + 1, deep, tall])
      .room(n, [0, 0, all, deep]).room(e, [all - deep, deep + 1, deep, tall])
      .door(s, w, [1, foot]).door(w, n, [1, deep]).door(n, e, [all - 2, deep]).door(e, s, [all - 2, foot])
      .limbs(w, limbs[0]!, 2).limbs(n, limbs[1]!, 3).limbs(e, limbs[2]!, 0);
    const inner: Box = [deep + 1, deep + 1, wide, tall];
    if (!garth) { return out.yard(inner).done(s); }
    const x = deep + 1 + (wide >> 1), y = deep + 1 + (tall >> 1), i = ring.indexOf(garth.from);
    return out.room(garth.id, inner)
      .door(garth.from, garth.id, ([[x, foot], [deep, y], [x, deep], [all - deep - 1, y]] as const)[i]!).done(s);
  }
  // A room as it goes out from a walk, with all that is come to from it: a long narrow one with its rooms along it; one
  // that has more beyond it end on, if it is long; or as broad as it is long.
  private static limb(graph: StandGraph, id: string): Block {
    const { per, walk } = graph.room.get(id)!, [long, wide] = graph.size(id), out = new BlockSketch(graph);
    if (per && !walk) { return out.wing(undefined, id, [0, 0]).done(id); }
    const [w, h] = long > 12 ? [wide, long] : [long, wide];
    return out.room(id, [0, -h, w, h]).beyond(id, 3).done(id);
  }
  // Two houses side by side, a wing for each with its cells along the outside of it, a walk across between the wings
  // and another at their feet: so the walks go round a garth, and what is common to both stands between the wings.
  static houses(graph: StandGraph, ring: readonly string[]): Block {
    const { deep } = this, [s, wl, l, n, r, wr] = ring as [string, string, string, string, string, string], tall = 11;
    const between = graph.kids(n).filter(id => !ring.includes(id));
    const wide = Math.max(15, between.reduce((k, id) => k + this.front(graph, id) + 1, -1));
    const cells = [l, r].map(id => graph.kids(id).filter(k => graph.alone(k) && !graph.room.get(k)!.open));
    const long = Math.max(19, ...cells.map(ids => ids.reduce((k, id) => k + graph.size(id)[0] + 1, -1)));
    const [all, foot] = [wide + 2 * deep + 2, long + tall + 2], out = new BlockSketch(graph);
    out.room(s, [0, foot, all, deep]).room(wl, [0, long + 1, deep, tall]).room(wr, [all - deep, long + 1, deep, tall])
      .room(l, [0, 0, deep, long]).room(r, [all - deep, 0, deep, long]).room(n, [deep + 1, long - deep, wide, deep])
      .yard([deep + 1, long + 1, wide, tall])
      .door(s, wl, [1, foot - 1]).door(wl, l, [1, long]).door(l, n, [deep, long - 2])
      .door(n, r, [all - deep - 1, long - 2]).door(r, wr, [all - 2, long]).door(wr, s, [all - 2, foot - 1]);
    for (const [i, ids] of cells.entries()) {
      for (const [id, y, h] of BlockSketch.row(ids, long, k => graph.size(k)[0])) {
        const side = graph.size(id)[1];
        out.room(id, [i ? all + 1 : -side - 1, y, side, h]).door(i ? r : l, id, [i ? all : -1, y + (h >> 1)]);
      }
    }
    // What else is come to from a wing stands over the end of it, and goes outward.
    for (const [i, id] of [l, r].entries()) {
      const more = graph.kids(id).find(k => !out.at.has(k) && !graph.alone(k));
      if (!more) { continue; }
      const [w, d] = graph.size(more);
      out.room(more, [i ? all - deep : deep - w, -d - 1, w, d]).door(id, more, [i ? all - 2 : 1, -1]).beyond(more, 3);
    }
    // The greatest of them goes out past the wings.
    for (const [id, x, all] of BlockSketch.row(between, wide, k => this.front(graph, k))) {
      const h = graph.size(id)[0], by = this.vestry(graph, id), w = by ? all - 5 : all, foot = long - deep - 2;
      if (by) { out.room(by, [deep + 1 + x + w + 1, foot - 7, 4, 8]).door(id, by, [deep + 1 + x + w, foot - 4]); }
      out.room(id, [deep + 1 + x, long - deep - 1 - h, w, h]).door(n, id, [deep + 1 + x + (w >> 1), long - deep - 1])
        .beyond(id, 3);
    }
    return out.done(s);
  }
  // A church has its vestry beside it, and open ground beyond that for its windows.
  private static vestry(graph: StandGraph, id: string): string | undefined {
    return graph.room.get(id)!.apse && graph.kids(id).find(k => graph.alone(k));
  }
  private static front(graph: StandGraph, id: string): number {
    return graph.deep(id) + (this.vestry(graph, id) ? 5 : 0);
  }
  // A garden with ranges on either side of it and a walk across the head of them all; above that a terrace of open
  // ground, with the long rooms on the one side of it and what else is come to from the walk on the other; and over
  // the terrace another walk, with the greatest room beyond it.
  static terraces(graph: StandGraph, [g, m, h]: readonly [string, string, string]): Block {
    const { deep, bank } = this, out = new BlockSketch(graph), sides: string[][] = [[], []], wide = 16;
    for (const [i, id] of graph.kids(g).filter(k => k !== m).entries()) { sides[i % 2]!.push(id); }
    const rows = sides.map(ids => ids.reduce((n, id) => n + graph.size(id)[0] + 1, -1));
    const [dl, dr] = sides.map(ids => Math.max(8, ...ids.map(id => graph.deep(id)))) as [number, number];
    const tall = Math.max(12, ...rows), cx = wide >> 1;
    const wing = graph.kids(m).find(id => graph.room.get(id)!.per && id !== h);
    const left = dl + 1 + (wing ? deep + 1 : 0);
    out.room(g, [0, 0, wide, tall]).room(m, [-left, -deep - 1, left + wide + dr + 1, deep])
      .room(h, [0, -2 * deep - bank - 3, wide, deep]).door(g, m, [cx, -1])
      .yard([0, -deep - bank - 2, cx - 1, bank]).yard([cx + 2, -deep - bank - 2, wide - cx - 2, bank])
      .door(m, h, [cx, -deep - 2], Array.from({ length: bank + 1 }, (_, i): Point => [cx, -deep - 3 - i]));
    for (const [i, ids] of sides.entries()) {
      for (const [id, y, long] of BlockSketch.row(ids, rows[i]!, k => graph.size(k)[0])) {
        const d = i ? dr : dl;
        out.room(id, [i ? wide + 1 : -d - 1, y, d, long])
          .door(g, id, [i ? wide : -1, y + (Math.min(long, tall - y) >> 1)]).beyond(id, i ? 0 : 2);
      }
    }
    if (wing) { out.wing(m, wing, [-left, -deep - 2]); }
    const [near, ...rest] = graph.kids(m).filter(id => id !== wing && id !== h)
      .sort((p, q) => +graph.alone(q) - +graph.alone(p));
    if (near) { out.room(near, [-dl - 1, -deep - bank - 2, dl, bank]).door(m, near, [-(dl >> 1) - 1, -deep - 2]); }
    if (rest[0]) {
      const [long, d] = graph.size(rest[0]);
      out.room(rest[0], [wide + 1, -deep - 2 - long, d, long])
        .door(m, rest[0], [wide + 1 + (d >> 1), -deep - 2]).beyond(rest[0], 0);
    }
    this.head(out, h, dl);
    return out.done(g);
  }
  // What is beyond the upper walk: the greatest room straight on, and open ground beside it.
  private static head(out: BlockSketch, h: string, side: number): void {
    const { graph } = out, foot = out.at.get(h)![1], great = graph.kids(h).find(id => !graph.room.get(id)!.open);
    const open = graph.kids(h).find(id => graph.room.get(id)!.open);
    if (great) {
      const [long, w] = graph.size(great);
      out.room(great, [0, foot - 1 - long, w, long]).door(h, great, [w >> 1, foot - 1]).beyond(great, 3);
    }
    if (open) { out.room(open, [-side - 1, foot - 11, side, 14]).door(h, open, [-1, foot + 1]); }
  }
}
