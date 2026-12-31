import type { Box, Point } from '../plan-types';
import type { Dice } from '../relief/dice';
import { BlockCourts } from './block-courts';
import { BlockQuads } from './block-quads';
import { BlockSketch } from './block-sketch';
import { BlockTurn } from './block-turn';
import { Most } from './most';
import { Plot } from './plot';
import type { StandGraph } from './stand-graph';
import type { Block } from './stand-types';

// What stands about the squares and streets of a town, each drawn as it goes out from the street: what is come to
// first is at the foot of it.
export class BlockQuarters {
  private readonly courts: BlockQuads;
  // own: the rooms that are come to from the streets themselves, and so are no part of one another.
  constructor(private readonly graph: StandGraph, dice: Dice, private readonly own: ReadonlySet<string>) {
    const rings = new Map(graph.rings().filter(r => r.length > 3).map(r => [r[0]!, r] as const));
    this.courts = new BlockQuads(graph, rings, dice);
  }
  of(id: string): Block {
    const { graph } = this, { town } = graph.room.get(id)!, kids = this.kids(id);
    if (town && kids.length > 1) { return this.close(id, kids); }
    return town && kids[0] ? this.lane(id, kids[0]) : this.beyond(id);
  }
  // The rooms that are come to from one, and are no quarter by themselves.
  kids(id: string): string[] { return this.graph.kids(id).filter(k => !this.own.has(k)); }
  // A lane with all that is come to from it on the right hand.
  private lane(id: string, to: string): Block {
    const { graph } = this, block = BlockTurn.of(this.beyond(to), 0), [, high] = block.size, wide = graph.deep(id);
    const long = Math.max(high, 8), [, y, , h] = block.at.get(to)!, up = (long - high) >> 1;
    return new BlockSketch(graph).room(id, [0, -long, wide, long])
      .with(BlockTurn.moved(block, [wide + 1, -long + up])).door(id, to, [wide, -long + up + y + (h >> 1)]).done(id);
  }
  // Open ground with a house on either hand of it, and whatever else there is at the end.
  private close(id: string, kids: readonly string[]): Block {
    const { graph } = this, [wide, long] = [graph.deep(id), graph.size(id)[0]], out = new BlockSketch(graph);
    const houses = kids.filter(k => !graph.room.get(k)!.open), rest = kids.filter(k => !houses.includes(k));
    out.room(id, [0, -long, wide, long]);
    for (const [i, k] of houses.entries()) {
      const deep = graph.deep(k);
      out.room(k, [i ? wide + 1 : -deep - 1, -long, deep, long]).door(id, k, [i ? wide : -1, -(long >> 1) - 1]);
    }
    return out.limbs(id, rest.map(k => this.beyond(k)), 3).done(id);
  }
  private beyond(id: string): Block {
    const { graph } = this, { open, apse, walk } = graph.room.get(id)!, kids = this.kids(id), [w, h] = graph.size(id);
    const out = new BlockSketch(graph);
    if (!kids.length) { return out.room(id, [0, -h, w, h]).done(id); }
    if (graph.rings().some(r => r[0] === id && r.length > 3)) { return this.whole(this.courts.closed(id)); }
    if (apse) { return this.church(id, kids); }
    const line = this.line(id);
    if (open && line.length === 4) { return this.about(line as [string, string, string, string]); }
    if (open && kids.length === 1) {
      return out.room(id, [0, -h, w, h]).limbs(id, [this.beyond(kids[0]!)], 3).done(id);
    }
    if (kids.some(k => graph.room.get(k)!.walk)) { return this.strand(id, kids); }
    if (walk) { return this.row(id, kids); }
    return kids.every(k => graph.alone(k)) ? BlockCourts.suite(graph, id, kids) : this.house(id, kids);
  }
  // With the rooms that a court had no wall for, each against the room that it is come to from.
  private whole(block: Block): Block {
    const { graph } = this, out = new BlockSketch(graph).with(block);
    for (const id of block.at.keys()) {
      for (const k of this.kids(id)) { if (!out.at.has(k) && graph.alone(k)) { this.against(out, id, k); } }
    }
    return out.done(block.first);
  }
  private against(out: BlockSketch, id: string, k: string): void {
    const { graph } = this, [long, deep] = graph.size(k), at = out.at.get(id)!;
    for (const side of [3, 0, 2, 1] as const) {
      const up = side % 2 === 1, [x, y, w, h] = Plot.strip(at, side, deep, 1), all = up ? w : h;
      for (const o of [all - long, 0, (all - long) >> 1, 2 - long, all - 2]) {
        const box: Box = up ? [x + o, y, long, deep] : [x, y + o, deep, long];
        const m = (Math.max(0, o) + Math.min(all, o + long)) >> 1, [u, v] = Plot.strip(at, side, 1);
        const door: Point = up ? [u + m, v] : [u, v + m];
        if ([...out.at.values()].every(b => Plot.apart(box, b) >= 1)
          && out.doors.every(d => Math.abs(d.at[0] - door[0]) + Math.abs(d.at[1] - door[1]) > 2)) {
          out.room(k, box).door(id, k, door);
          return;
        }
      }
    }
  }
  // A room, and what is beyond it for as long as it is one after another.
  private line(id: string): string[] {
    const line = [id];
    for (let k = this.kids(id); k.length === 1; k = this.kids(k[0]!)) { line.push(k[0]!); }
    return line;
  }
  // A yard with three rooms about it, each come to from the one before.
  private about([yard, one, two, three]: readonly [string, string, string, string]): Block {
    const { graph } = this, [w, own] = graph.size(yard), h = Most.of(own, [one, three].map(k => graph.size(k)[0]));
    const [l, t, r] = [one, two, three].map(k => graph.deep(k)) as [number, number, number], left = -1 - ((l + 1) >> 1);
    return new BlockSketch(graph).room(yard, [0, -h, w, h]).room(one, [-l - 1, -h, l, h])
      .room(two, [-l - 1, -h - t - 1, l + w + r + 2, t]).room(three, [w + 1, -h, r, h])
      .door(yard, one, [-1, -(h >> 1) - 1]).door(one, two, [left, -h - 1]).door(two, three, [w + 1 + (r >> 1), -h - 1])
      .done(yard);
  }
  // A row of workshops: a narrow way with a court on either hand of it.
  private row(id: string, kids: readonly string[]): Block {
    const { graph } = this, wide = graph.deep(id), blocks = kids.map(k => this.beyond(k));
    const out = new BlockSketch(graph), long = Most.of(8, blocks.map(b => b.size[0]));
    out.room(id, [0, -long, wide, long]);
    for (const [i, block] of blocks.entries()) { out.limbs(id, [block], i ? 0 : 2); }
    return out.done(id);
  }
  // The street along the water, with a house at either end of it and the pier straight out.
  private strand(id: string, kids: readonly string[]): Block {
    const { graph } = this, long = Math.max(...graph.room.get(id)!.size), wide = graph.deep(id), out = new BlockSketch(graph);
    out.room(id, [0, -wide, long, wide]);
    let n = 0;
    for (const k of kids) {
      const [w, h] = graph.size(k), mid = long >> 1;
      if (graph.room.get(k)!.walk) { out.room(k, [mid - (h >> 1), -wide - 1 - w, h, w]).door(id, k, [mid, -wide - 1]); }
      else {
        out.room(k, [n ? long + 1 : -h - 1, -w, h, w]).door(id, k, [n ? long : -1, -(wide >> 1) - 1]);
        n++;
      }
    }
    return out.done(id);
  }
  // A church end on, with what is come to from it on either hand and clear of its round end.
  private church(id: string, kids: readonly string[]): Block {
    const { graph } = this, [long, wide] = graph.size(id), out = new BlockSketch(graph).room(id, [0, -long, wide, long]);
    for (const [i, k] of kids.entries()) {
      const deep = graph.deep(k), own = graph.size(k)[0];
      out.room(k, [i ? -deep - 1 : wide + 1, -own - 1, deep, own]).door(id, k, [i ? -1 : wide, -(own >> 1) - 2]);
    }
    return out.done(id);
  }
  // A great house behind its court: the hall across, a room at either end of it, and a yard behind with the kitchen on
  // that, and the kitchen's own beyond it.
  private house(id: string, kids: readonly string[]): Block {
    const { graph } = this, [w, h] = graph.size(id), out = new BlockSketch(graph).room(id, [0, -h, w, h]);
    const yard = kids.find(k => !graph.alone(k))!, [kitchen] = this.kids(yard), [long, deep] = graph.size(yard);
    for (const [i, k] of kids.filter(b => b !== yard).entries()) {
      out.room(k, [i ? w + 1 : -graph.deep(k) - 1, -h, graph.deep(k), h]).door(id, k, [i ? w : -1, -(h >> 1) - 1]);
    }
    out.room(yard, [0, -h - 1 - deep, long, deep]).door(id, yard, [long >> 1, -h - 1]);
    if (!kitchen) { return out.done(id); }
    const [kl] = graph.size(kitchen), x = long + 1;
    out.room(kitchen, [x, -h - 1 - deep, kl, deep]).door(yard, kitchen, [x - 1, -h - 1 - (deep >> 1)]);
    for (const [i, k] of this.kids(kitchen).entries()) {
      const [a, b] = graph.size(k);
      if (i) { out.room(k, [x + ((kl - a) >> 1), -h - 2 - deep - b, a, b]).door(kitchen, k, [x + (kl >> 1), -h - 2 - deep]); }
      else { out.room(k, [x + kl + 1, -h - 1 - deep, b, deep]).door(kitchen, k, [x + kl, -h - 1 - (deep >> 1)]); }
    }
    return out.done(id);
  }
}
