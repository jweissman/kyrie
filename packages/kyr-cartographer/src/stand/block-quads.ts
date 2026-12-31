import type { Point } from '../plan-types';
import type { Dice } from '../relief/dice';
import { BlockCourts } from './block-courts';
import { BlockSketch } from './block-sketch';
import { BlockTurn } from './block-turn';
import { Most } from './most';
import { Plot } from './plot';
import type { StandGraph } from './stand-graph';
import type { Block } from './stand-types';

// Courts that stand together: two that share a wall over the head of a great one, with a third at its side; and courts
// in a row along a walk, or on either hand of one. Each has its ranges about it, or about two sides of it alone.
export class BlockQuads {
  private static readonly deep = 3;
  constructor(private readonly graph: StandGraph, private readonly rings: ReadonlyMap<string, readonly string[]>,
    private readonly dice: Dice) {}
  // One in which every room has its own ground: another is drawn where two of them would stand on the same.
  whole(draw: () => Block): Block | undefined {
    for (let i = 0; i < 16; i++) {
      const block = draw(), boxes = [...block.at.values()];
      if (boxes.every((p, n) => boxes.slice(n + 1).every(q => Plot.apart(p, q) >= 1))) { return block; }
    }
    return undefined;
  }
  // A great court: the two that have a way between them over the head of it, the rest of what is come to from it on
  // either hand.
  square(great: string, [one, two]: readonly [string, string]): Block {
    const { graph, dice } = this, a = this.ell(one), b = BlockTurn.of(this.ell(two), 3, true);
    const out = new BlockSketch(graph);
    const [ax, ay, aw, ah] = a.at.get(one)!, [bx, by, bw, bh] = b.at.get(two)!;
    out.with(BlockTurn.moved(a, [-ax, -1 - ay - ah])).with(BlockTurn.moved(b, [aw + 1 - bx, -1 - by - bh]));
    const wide = aw + 1 + bw, rest = graph.kids(great).filter(id => id !== one && id !== two);
    const sides = rest.map(id => this.limb(id)).sort((p, q) => q.size[0] - p.size[0]);
    const tall = Most.of(13, sides.map(s => s.size[0])), left = dice.next() < 0.5;
    out.room(great, [0, 0, wide, tall]).door(great, one, [aw >> 1, -1]).door(great, two, [aw + 1 + (bw >> 1), -1])
      .door(one, two, [aw, -1 - (Math.min(ah, bh) >> 1)]);
    for (const [i, limb] of sides.entries()) { if (i < 2) { out.limbs(great, [limb], left === (i === 0) ? 2 : 0); } }
    return out.done(great);
  }
  // Courts in a row over a walk, or on either hand of it.
  row(walks: readonly string[]): Block {
    return this.dice.next() < 0.55 ? this.along(walks) : this.spine(walks);
  }
  private others(walks: readonly string[], id: string): readonly string[] {
    return this.graph.kids(id).filter(k => !walks.includes(k));
  }
  private along(walks: readonly string[]): Block {
    const { graph } = this, { deep } = BlockQuads, out = new BlockSketch(graph);
    let x = 0;
    for (const [i, walk] of walks.entries()) {
      const [first, ...more] = this.others(walks, walk).map(id => this.limb(id)).sort((p, q) => q.at.size - p.at.size);
      const wide = Math.max(12, first?.size[0] ?? 0);
      out.room(walk, [x, 0, wide, deep]);
      if (i) { out.door(walks[i - 1]!, walk, [x - 1, 1]); }
      if (first) { out.limbs(walk, [first], 3); }
      const end = more[0];
      if (end) {
        const turned = BlockTurn.of(end, 0), [, v, , q] = turned.at.get(end.first)!;
        out.with(BlockTurn.moved(turned, [x + wide + 1, deep - v - q])).door(walk, end.first, [x + wide, 1]);
      }
      x += wide + 1;
    }
    return out.done(walks[0]!);
  }
  // A walk straight on from whoever comes, with a court on the one hand of it, and then on the other; and whatever else
  // is come to from it across from the last of them.
  private spine(walks: readonly string[]): Block {
    const { graph } = this, { deep } = BlockQuads, out = new BlockSketch(graph), sides = [0, 0];
    let y = 0, s = this.dice.next() < 0.5 ? 0 : 1;
    for (const [i, walk] of walks.entries()) {
      const limbs = this.others(walks, walk).map(id => this.limb(id)).sort((p, q) => q.at.size - p.at.size);
      let head = y - 8;
      for (const limb of limbs) {
        const turned = BlockTurn.of(limb, s ? 0 : 2), [, v, , q] = turned.at.get(limb.first)!, half = v + (q >> 1);
        // It has its door on this stretch of the walk: as low as what stands on that side lets it.
        const top = Math.min(sides[s]! - turned.size[1], y - 6 - half);
        out.with(BlockTurn.moved(turned, [s ? deep + 1 : -1 - turned.size[0], top]))
          .door(walk, limb.first, [s ? deep : -1, top + half]);
        head = Math.min(head, top + half - 3); sides[s] = top - 1; s = 1 - s;
      }
      out.room(walk, [0, head, deep, y - head]);
      if (i) { out.door(walks[i - 1]!, walk, [1, y]); }
      y = head - 1;
    }
    return out.done(walks[0]!);
  }
  // What goes out from a court or a walk: a court with its ranges, or a room and what is beyond it.
  private limb(id: string): Block {
    if (this.rings.has(id)) { return this.dice.next() < 0.5 ? this.ell(id) : this.closed(id); }
    const [long, wide] = this.graph.size(id);
    return new BlockSketch(this.graph).room(id, [0, -wide, long, wide]).beyond(id, 3).done(id);
  }
  // A court with ranges about it on three sides.
  private closed(id: string): Block {
    const { graph } = this, block = BlockCourts.court(graph, this.rings.get(id)!, new Map());
    const out = new BlockSketch(graph).with(block);
    const [x, y] = block.at.get(id)!;
    for (const [k, [u, v]] of block.at) { if (k !== id) { out.beyond(k, v < y ? 3 : u < x ? 2 : 0); } }
    return out.done(id);
  }
  // How much of the side of a court a room is along.
  private long(id: string): number {
    const { graph } = this;
    return graph.room.get(id)!.open ? graph.deep(id) + 2 : graph.size(id)[0];
  }
  // A court with ranges on its left and over the head of it, and open on the right: up the left what is come to first;
  // the greatest room in the corner; and along the head the long one that has others along it.
  private ell(id: string): Block {
    const { graph } = this, [, ...rest] = this.rings.get(id)! as [string, ...string[]];
    const [head, foot, ...side] = graph.room.get(rest[0]!)!.per ? rest : rest.reverse(), out = new BlockSketch(graph);
    const [long, broad] = graph.size(foot!), { round } = graph.room.get(foot!)!, column = [...side].reverse();
    const deep = Math.min(7, Most.of(5, column.map(k => graph.deep(k)))), up = round ? 5 : 3;
    const cells = Most.row(graph.kids(head!).filter(k => graph.alone(k)).map(k => graph.size(k)[0]));
    const from = broad - deep, wide = Math.max(9, from + Math.max(8, cells));
    const tall = Most.of(9, [Most.row(column.map(k => this.long(k)))]);
    out.room(id, [0, 0, wide, tall]).room(foot!, [-deep - 1, -long - 1, broad, long])
      .room(head!, [from, -up - 1, wide - from, up]);
    const at: Point = [-(deep >> 1) - 1, 0];
    let last: string | undefined;
    for (const [k, y, h] of BlockSketch.row([...column].reverse(), tall, k => this.long(k))) {
      const x = round && last === undefined ? -deep - 1 + (broad >> 1) : at[0];
      out.room(k, [-deep - 1, y, deep, h]).door(last ?? foot!, k, [x, y - 1]);
      last = k;
    }
    const [, y, , h] = out.at.get(column[0]!)!, left = Math.max(0, from);
    out.door(id, column[0]!, [-1, y + (h >> 1)]).door(id, head!, [left + ((wide - left) >> 1), -1])
      .door(head!, foot!, [from - 1, round ? -1 - (long >> 1) - 1 : -1 - (up >> 1) - 1]);
    out.beyond(head!, 3).beyond(foot!, 3);
    for (const k of column) { out.beyond(k, 2); }
    return out.done(id);
  }
}
