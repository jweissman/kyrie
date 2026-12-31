import type { Box, Point } from '../plan-types';
import type { Dice } from '../relief/dice';
import { BlockRanges } from './block-ranges';
import { BlockSketch } from './block-sketch';
import { BlockTurn } from './block-turn';
import { Most } from './most';
import { Plot } from './plot';
import type { StandGraph } from './stand-graph';
import type { Block } from './stand-types';

// What the last ward is come to by, as it goes out from it: how far along the wall it stands and is broad there, and
// how deep that part of it is, beside which something else may stand.
// beside: how many others there is room for on either hand of it.
interface Way { block: Block; from: number; wide: number; deep: number; beside: number }

// A castle: the strong place at the head of a ward, what the household needs built against the ward's wall, and before
// it whatever is gone through to come so far: a bridge and another ward, or a gatehouse with a walk on the wall before
// it; and last the gate. Each ward has one wall about it, and all that is built in it is within that.
export class BlockWards {
  // How much of a ditch there is.
  private static readonly ditch = 4;
  // How broad the ward is that the household lives about.
  private readonly broad: number;
  private readonly ranges: BlockRanges;
  // From the way in to the strong place.
  private readonly line: readonly string[];
  private constructor(private readonly graph: StandGraph, private readonly dice: Dice, strong: string) {
    this.ranges = new BlockRanges(graph); this.broad = 26 + 4 * Math.floor(dice.next() * 3);
    const line = [strong];
    for (let id = graph.up(strong); id !== undefined; id = graph.up(id)) { line.push(id); }
    this.line = line.reverse();
  }
  static of(graph: StandGraph, dice: Dice): Block | undefined {
    const strong = graph.order.find(id => graph.room.get(id)!.keep);
    if (strong === undefined || strong === graph.root) { return undefined; }
    for (let i = 0; i < 16; i++) {
      const block = new BlockWards(graph, dice, strong).whole(), boxes = [...block.at.values()];
      if (boxes.every((p, n) => boxes.slice(n + 1).every(q => Plot.apart(p, q) >= 1))) { return block; }
    }
    return undefined;
  }
  private ward(id: string): boolean {
    const { open, walk } = this.graph.room.get(id)!;
    return !!open && !walk && this.graph.kids(id).length > 1;
  }
  private kids(id: string): readonly string[] { return this.graph.kids(id).filter(k => !this.line.includes(k)); }
  private whole(): Block {
    const { graph, line, ranges, dice } = this, last = line.findLastIndex(id => this.ward(id)), id = line[last]!;
    const all = this.kids(id).map(k => ({ ...ranges.of(k), is: graph.room.get(k)! }));
    const hall = all.find(b => b.at.size > 6 && !b.is.open)!, chapel = all.find(b => b.is.apse)!;
    const walk = all.find(b => [...b.at.keys()].some(k => graph.room.get(k)!.walk))!;
    const rest = all.filter(b => b !== hall && b !== chapel && b !== walk).sort((p, q) => q.size[0] - p.size[0]);
    const way = this.way(last - 1), keep = ranges.keep(line.at(-1)!), sides = [[hall], [walk]], foot: Block[] = [];
    // Each of the rest where there is the most room for it: beside the way in, if it is no deeper than that is.
    for (const block of rest) {
      const corner = block.at.get(block.first)![0] === 0 && block.size[1] < way.deep;
      const at = foot.length < way.beside && corner ? foot
        : sides.reduce((a, b) => this.long(b) < this.long(a) ? b : a);
      if (at === foot || dice.next() < 0.5) { at.push(block); } else { at.unshift(block); }
    }
    const out = new BlockSketch(graph), tall = Most.of(20, sides.map(s => this.long(s)));
    out.room(id, [0, 0, this.broad, tall]).limbs(id, sides[0]!, 2).limbs(id, sides[1]!, 0);
    this.within(out);
    this.head(out, id, [keep, chapel]);
    this.foot(out, id, { way, foot });
    return dice.next() < 0.5 ? out.done(graph.root) : BlockTurn.of(out.done(graph.root), 3, true);
  }
  private long(blocks: readonly Block[]): number { return Most.row(blocks.map(b => b.size[0])); }
  // Over the head of a ward the strong place and the chapel, each with as much of the ward's wall as its door needs;
  // and where one goes to the strong place by a bridge, the ditch all about it.
  private head(out: BlockSketch, id: string, [keep, chapel]: readonly [Block, Block]): void {
    const { broad } = this, first = keep.at.get(keep.first)!, [w, h] = keep.size;
    const flip = this.dice.next() < 0.5, x = 6 - first[0] - (first[2] >> 1), [cw, ch] = chapel.size;
    const at = flip ? broad - x - w : x, next = flip ? x < 0 ? at - cw - 1 : 0 : at + w + 1;
    this.against(out, id, flip ? BlockTurn.of(keep, 3, true) : keep, { side: 3, at });
    this.against(out, id, flip ? BlockTurn.of(chapel, 3, true) : chapel, { side: 3, at: next });
    const { open } = this.graph.room.get(keep.first)!, about = open ? BlockWards.ditch : 0;
    const [l, r] = [Math.min(at - (flip ? 0 : about), next), Math.max(at + w + (flip ? about : 0), next + cw)];
    const top = Math.max(h, ch);
    out.wall([l, -1 - top, r - l, top]);
  }
  // What stands on either hand of the way in, and the way in between.
  private foot(out: BlockSketch, id: string, { way, foot }: { way: Way; foot: readonly Block[] }): void {
    const { broad } = this, { ditch } = BlockWards, [, , , tall] = out.at.get(id)!, turned = BlockTurn.of(way.block, 1);
    const [l, r] = this.reach(out), [W] = way.block.size, x = (broad - way.wide) >> 1;
    out.with(BlockTurn.moved(turned, [x - (W - way.from - way.wide), tall + 1]));
    this.door(out, id, { to: way.block.first, side: 1 });
    for (const [i, block] of foot.entries()) {
      const [w, h] = block.size, at = i ? x - ditch - w : x + way.wide + ditch;
      this.against(out, id, i ? BlockTurn.of(block, 3, true) : block, { side: 1, at });
      if (way.deep > h + 2 && !this.graph.room.get(way.block.first)!.open) { out.wall([at, tall + 1, w, h]); }
    }
    if (this.graph.room.get(way.block.first)!.open) { out.wall([l, tall + 1, r - l, way.deep]); }
  }
  // Against a side of a ward, with its door in what the two have of the wall in common.
  private against(out: BlockSketch, id: string, block: Block, { side, at }: { side: 1 | 3; at: number }): void {
    const [, , , h] = out.at.get(id)!, turned = side === 3 ? block : BlockTurn.of(BlockTurn.of(block, 3, true), 1);
    out.with(BlockTurn.moved(turned, [at, side === 3 ? -1 - turned.size[1] : h + 1]));
    this.door(out, id, { to: block.first, side });
  }
  private door(out: BlockSketch, from: string, { to, side }: { to: string; side: 1 | 3 }): void {
    const [x, y, w, h] = out.at.get(from)!, [u, , p] = out.at.get(to)!, round = this.graph.room.get(to)!.round;
    const m = round ? u + (p >> 1) : (Math.max(x, u) + Math.min(x + w, u + p)) >> 1;
    out.door(from, to, [m, side === 3 ? y - 1 : y + h]);
  }
  private reach(out: BlockSketch): readonly [l: number, r: number, t: number, f: number] {
    return [...out.at.values()].reduce<[number, number, number, number]>(([l, r, t, f], [x, y, w, h]) =>
      [Math.min(l, x), Math.max(r, x + w), Math.min(t, y), Math.max(f, y + h)],
    [Infinity, -Infinity, Infinity, -Infinity]);
  }
  // One wall about all that has been put down so far.
  private within(out: BlockSketch): void {
    const [l, r, t, f] = this.reach(out);
    out.wall([l, t, r - l, f - t]);
  }
  // What a ward is come to by, out to the way in.
  private way(i: number): Way {
    const { graph, line } = this, id = line[i]!, { open, walk } = graph.room.get(id)!;
    if (!open || !walk) { return this.gatehouse(i); }
    const deep = graph.size(id)[0], out = new BlockSketch(graph).room(id, [0, -deep, 3, deep]);
    const ward = line[i - 1]!, [w, h] = graph.size(ward), sides: Block[][] = [[], []];
    for (const k of this.kids(ward)) { sides[this.dice.next() < 0.5 ? 0 : 1]!.push(this.ranges.of(k)); }
    const tall = Most.of(h, sides.map(s => this.long(s))), yard = new BlockSketch(graph).room(ward, [0, 0, w, tall]);
    yard.limbs(ward, sides[0]!, 2).limbs(ward, sides[1]!, 0);
    this.within(yard);
    const gate = this.way(i - 2), [at] = [(w - gate.wide) >> 1];
    yard.with(BlockTurn.moved(gate.block, [at - gate.from, -gate.block.size[1] - 1])).door(ward, gate.block.first,
      [at + (gate.wide >> 1), -1]);
    const block = yard.done(ward), [x, y, wide, high] = block.at.get(ward)!;
    const down: Point = [1 - x - (wide >> 1), -deep - 1 - y - high];
    out.with(BlockTurn.moved(block, down)).door(id, ward, [1, -deep - 1]);
    return this.told(out, id, { wide: 3, deep, beside: 2 });
  }
  private told(out: BlockSketch, first: string, { wide, deep, beside }: Omit<Way, 'block' | 'from'>): Way {
    const block = out.done(first), [x] = block.at.get(first)!;
    return { block, from: x, wide, deep, beside };
  }
  // From its hall out: the rooms of the hall on either hand of it, what is gone through to come to that, and the gate;
  // and whatever is before the gate.
  private gatehouse(i: number): Way {
    const { graph, line } = this, hall = line[i]!, out = new BlockSketch(graph), [one, two] = this.kids(hall);
    const [w, h] = graph.size(hall), before = line.slice(0, i).reverse();
    let foot = -h;
    out.room(hall, [0, -h, w, h]);
    for (const [k, at] of [[one, w + 1], [two, -6]] as const) {
      if (k) { out.room(k, [at, -h, 5, h]).door(hall, k, [at > 0 ? w : -1, -(h >> 1) - 1]); }
    }
    let last = hall;
    for (const [n, id] of before.entries()) {
      if (graph.room.get(id)!.walk) {
        this.wall(out, last, [i - n - 1, foot]);
        break;
      }
      const [wide, deep] = graph.size(id), x = (w - wide) >> 1;
      out.room(id, [x, foot - deep - 1, wide, deep]).door(last, id, [w >> 1, foot - 1]);
      last = id; foot -= deep + 1;
    }
    return this.hand(out, hall, { two, deep: -foot });
  }
  private hand(out: BlockSketch, hall: string, { two, deep }: { two: string | undefined; deep: number }): Way {
    const [w] = this.graph.size(hall), wide = w + (two ? 12 : 6);
    const told = this.told(out, hall, { wide, deep, beside: two ? 0 : 1 });
    return { ...told, from: told.from - (two ? 6 : 0) };
  }
  // The walks on the wall before a gate: one that goes by the gate, and two that go off from it, one behind the other,
  // each with a tower at its end; and before them the outer gate.
  private wall(out: BlockSketch, gate: string, [i, foot]: readonly [number, number]): void {
    const { graph } = this, id = this.line[i]!, [x, , w] = out.at.get(gate)!, mid = x + (w >> 1), long = 26;
    const walks = this.kids(id), box: Box = [mid - 1, foot - 10, 3, 9];
    out.room(id, box).door(gate, id, [mid, foot - 1]);
    for (const [n, walk] of walks.entries()) {
      const y = foot - 4 - 4 * n, [tower] = this.kids(walk);
      out.room(walk, [mid + 3, y, long, 3]).door(id, walk, [mid + 2, y + 1]);
      if (tower) {
        const s = graph.deep(tower);
        out.room(tower, n ? [mid + long - s, y - s - 1, s, s] : [mid + 4 + long, y + 1 - (s >> 1), s, s])
          .door(walk, tower, n ? [mid + long - s + (s >> 1), y - 1] : [mid + 3 + long, y + 1]);
      }
    }
    out.wall([mid + 3, foot, long, 4]);
    if (walks.length === 2) { out.door(walks[0]!, walks[1]!, [mid + 16, foot - 5]); }
    const { block } = this.gatehouse(i - 1), [bx, , bw] = block.at.get(block.first)!;
    out.with(BlockTurn.moved(block, [mid - bx - (bw >> 1), foot - 11 - block.size[1]]))
      .door(id, block.first, [mid, foot - 11]);
  }
}
