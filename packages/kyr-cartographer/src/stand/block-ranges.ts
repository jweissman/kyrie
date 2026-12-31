import { BlockCourts } from './block-courts';
import { BlockSketch } from './block-sketch';
import { Most } from './most';
import type { StandGraph } from './stand-graph';
import type { Block } from './stand-types';

// What is built against the wall of a ward, each drawn as it goes out from the ward: the room that is come to first is
// at the foot of it.
export class BlockRanges {
  constructor(private readonly graph: StandGraph) {}
  of(id: string): Block {
    const { graph } = this, { open, round, apse } = graph.room.get(id)!, line = this.line(id);
    const rings = graph.rings().filter(r => r[0] === id);
    if (open && rings.length) { return BlockCourts.court(graph, rings[0]!, new Map()); }
    if (rings.length > 1) { return this.hall(id, new Set(rings.flat())); }
    if (apse) { return this.chapel(id); }
    if (open || round || !line) { return new BlockSketch(graph).room(id, this.lying(id)).beyond(id, 3).done(id); }
    return this.row(line);
  }
  private lying(id: string): [number, number, number, number] {
    const [long, wide] = this.graph.size(id);
    return [0, -wide, long, wide];
  }
  // A room and what is beyond it, each come to from the last alone; none, where more than one is come to from any.
  private line(id: string): string[] | undefined {
    const line = [id];
    for (let k = this.graph.kids(id); k.length; k = this.graph.kids(k[0]!)) {
      if (k.length > 1) { return undefined; }
      line.push(k[0]!);
    }
    return line;
  }
  // One after another along the wall, as deep as each other; and the walk on the wall, where one goes up to it, behind
  // them all.
  private row(line: readonly string[]): Block {
    const { graph } = this, walk = line.find(id => graph.room.get(id)!.walk), own = line.filter(id => id !== walk);
    const deep = Most.of(0, own.map(id => graph.deep(id))), out = new BlockSketch(graph);
    let x = 0;
    for (const [i, id] of own.entries()) {
      const { round } = graph.room.get(id)!, wide = round ? graph.deep(id) : Math.max(graph.size(id)[0], 4);
      const h = round ? wide : deep;
      out.room(id, [x, -deep + ((deep - h) >> 1), wide, h]);
      if (i) { out.door(own[i - 1]!, id, [x - 1, round ? -deep + (deep >> 1) : -(deep >> 1) - 1]); }
      x += wide + 1;
    }
    if (walk) {
      const [u, , w] = out.at.get(own.at(-1)!)!;
      out.room(walk, [0, -deep - 4, x - 1, 3]).door(own.at(-1)!, walk, [u + (w >> 1), -deep - 1]);
    }
    return out.done(line[0]!);
  }
  // End on, with its vestry beside it and clear of its round end.
  private chapel(id: string): Block {
    const { graph } = this, [long, wide] = graph.size(id);
    const out = new BlockSketch(graph).room(id, [0, -long, wide, long]);
    const [vestry] = graph.kids(id);
    if (vestry) { out.room(vestry, [wide + 1, -6, 4, 6]).door(id, vestry, [wide, -4]); }
    return out.done(id);
  }
  // A passage from the ward with the hall on the one hand of it, and at the hall's far end the high table and the
  // steward; behind the hall the buttery and the kitchen, so that what is cooked comes to either end of it; and over
  // those a yard with the stores.
  private hall(screens: string, round: ReadonlySet<string>): Block {
    const { graph } = this, [yard, hall] = [true, false].map(open =>
      graph.kids(screens).find(id => !!graph.room.get(id)!.open === open)) as [string, string];
    const kitchen = graph.kids(yard).find(id => round.has(id))!, own = graph.kids(hall);
    const steward = own.find(id => !round.has(id)), [dais, buttery] = own.filter(id => round.has(id))
      .sort((p, q) => graph.size(q)[0] - graph.size(p)[0]) as [string, string];
    const [well, cellar] = [true, false].map(is => graph.kids(kitchen).find(id => !!graph.room.get(id)!.round === is));
    const out = new BlockSketch(graph).room(screens, [0, -16, 3, 16]).room(hall, [4, -9, 20, 9])
      .room(buttery, [4, -16, 6, 6]).room(kitchen, [11, -16, 13, 6]).room(dais, [25, -16, 6, 10])
      .room(yard, [0, -24, 14, 7])
      .door(screens, hall, [3, -5]).door(hall, buttery, [7, -10]).door(hall, dais, [24, -8])
      .door(buttery, kitchen, [10, -13]).door(kitchen, dais, [24, -13])
      .door(screens, yard, [1, -17]).door(yard, kitchen, [12, -17]);
    if (steward) { out.room(steward, [25, -5, 6, 5]).door(hall, steward, [24, -3]); }
    if (cellar) { out.room(cellar, [15, -22, 4, 5]).door(kitchen, cellar, [17, -17]); }
    if (well) { out.room(well, [20, -22, 5, 5]).door(kitchen, well, [22, -17]); }
    return out.done(screens);
  }
  // The strong place that all the rest is before: its foot, a room on either hand of that, and a kitchen behind it with
  // its well. What it is come to by over a ditch stands before it.
  keep(id: string): Block {
    const { graph } = this, [w, h] = graph.size(id), before = graph.up(id)!, { open, walk } = graph.room.get(before)!;
    const back = graph.kids(id).find(k => graph.kids(k).length), sides = graph.kids(id).filter(k => k !== back);
    const out = new BlockSketch(graph).room(id, [0, 0, w, h]);
    for (const [i, k] of sides.entries()) {
      const wide = graph.deep(k);
      out.room(k, [i ? w + 1 : -wide - 1, 0, wide, h]).door(id, k, [i ? w : -1, h >> 1]);
    }
    if (back) {
      const [long, deep] = graph.size(back), [well] = graph.kids(back);
      const at = -Most.of(0, sides.map(k => graph.deep(k))) - 1;
      out.room(back, [at, -deep - 1, long + 4, deep]).door(id, back, [Math.max(1, (long + 4 + at) >> 1), -1]);
      if (well) {
        const s = graph.deep(well);
        out.room(well, [at + long + 5, -s - 1, s, s]).door(back, well, [at + long + 4, -(s >> 1) - 2]);
      }
    }
    if (!open || !walk) { return out.done(id); }
    return out.room(before, [(w >> 1) - 1, h + 1, 3, graph.size(before)[0]]).door(before, id, [w >> 1, h]).done(before);
  }
}
