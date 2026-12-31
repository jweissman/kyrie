import type { Box, Point, Side } from '../plan-types';
import type { Dice } from '../relief/dice';
import { BlockQuarters } from './block-quarters';
import { BlockSketch } from './block-sketch';
import { BlockTurn } from './block-turn';
import { Most } from './most';
import { Plot } from './plot';
import type { StandGraph } from './stand-graph';
import type { Block } from './stand-types';

// A square or a street of the town, from its gate up; the gate and the hall that it is come to by, where there are
// some; and what is come to from it.
interface Stretch { id: string; gates?: readonly [gate: string, hall: string]; own: readonly string[] }

// A walled town: its squares and streets in a line from the gate, with what is come to from each on either hand of it,
// the great house at the head of the last where that is its place, and one wall about it all. Two quarters that have a
// way between them, besides the streets, stand next to one another.
export class BlockTowns {
  private readonly line: readonly Stretch[];
  private readonly parts: BlockQuarters;
  // The quarters with a way between them, the one that is come to first before the other.
  private readonly link: readonly [string, string] | undefined;
  // On which hand of the streets those stand: the squares and the streets are in line with one another on that side.
  private readonly side: 0 | 2;
  private readonly out: BlockSketch;
  private constructor(private readonly graph: StandGraph, private readonly dice: Dice, first: string) {
    this.line = BlockTowns.walked(graph, first); this.out = new BlockSketch(graph);
    this.side = dice.next() < 0.5 ? 0 : 2;
    const own = this.line.flatMap(s => s.own);
    this.parts = new BlockQuarters(graph, dice, new Set(own));
    this.link = own.flatMap(a => own.filter(b => own.indexOf(b) > own.indexOf(a)
      && graph.near(a).some(n => n.to === b)).map(b => [a, b] as const))[0];
  }
  static of(graph: StandGraph, dice: Dice): Block | undefined {
    const first = graph.order.find(id => graph.room.get(id)!.town === 'street');
    if (first === undefined) { return undefined; }
    for (let i = 0; i < 16; i++) {
      const block = new BlockTowns(graph, dice, first).whole(), boxes = [...block.at.values()];
      if (boxes.every((p, n) => boxes.slice(n + 1).every(q => Plot.apart(p, q) >= 1))) { return block; }
    }
    return undefined;
  }
  // The streets as they are gone along: from one to the next, or through a gate that has its guards.
  private static walked(graph: StandGraph, first: string): Stretch[] {
    const near = (id: string) => graph.near(id).map(n => n.to), street = (id: string) => graph.room.get(id)!.town === 'street';
    const hall = graph.up(first)!, line: Stretch[] = [], done = new Set([hall]);
    let gates: Stretch['gates'] = [graph.up(hall)!, hall];
    for (let id: string | undefined = first; id !== undefined;) {
      done.add(id);
      const here: string = id, on = near(id).filter(k => !done.has(k)), next = on.find(street);
      const through = next === undefined ? on.flatMap(gate => near(gate).filter(h => h !== here && near(h).filter(k =>
        graph.alone(k)).length > 1).flatMap(h => near(h).filter(u => street(u) && !done.has(u)).map(to => ({ gate, h, to }))))[0] : undefined;
      line.push({ id, ...gates && { gates }, own: on.filter(k => k !== next && k !== through?.gate) });
      gates = through && [through.gate, through.h]; id = next ?? through?.to;
      if (through) { done.add(through.gate).add(through.h); }
    }
    return line;
  }
  private whole(): Block {
    const { out, line, graph } = this, great = this.great(line.at(-1)!);
    let y = 0, foot = 0;
    for (const [i, s] of line.entries()) {
      if (s.gates) { y = this.gate(s, y, line[i - 1]?.id); }
      if (!i) { foot = y; }
      y = this.stretch(s, y, great);
      const next = line[i + 1];
      if (next && !next.gates) {
        out.door(s.id, next.id, [this.middle(this.broad(s.id) < this.broad(next.id) ? s.id : next.id), y]);
      }
    }
    if (great !== undefined) { out.limbs(line.at(-1)!.id, [this.parts.of(great)], 3); }
    if (this.link) { this.joined(this.link); }
    const [l, t, r] = [...out.at.values()].reduce(([a, b, c], [u, v, w]) => [Math.min(a, u), Math.min(b, v), Math.max(c, u + w)],
      [Infinity, Infinity, -Infinity] as [number, number, number]);
    return out.wall([l, t, r - l, foot - t]).done(graph.root);
  }
  // How broad a square or a street is; and the middle of it, by the side it is in line on.
  private broad(id: string): number { return this.graph.room.get(id)!.size[0]; }
  private left(id: string): number { return this.side === 2 ? 0 : -this.broad(id); }
  private middle(id: string): number { return this.left(id) + (this.broad(id) >> 1); }
  // A gate with its hall behind it and the guards on either hand of that; and how far up it all goes.
  private gate({ id, gates }: Stretch, y: number, from: string | undefined): number {
    const { graph, out } = this, [gate, hall] = gates!, [w, h] = graph.size(gate), [hw, hh] = graph.size(hall);
    const x = this.middle(id), top = y - h - 1 - hh;
    out.room(gate, [x - (w >> 1), y - h, w, h]).room(hall, [x - (hw >> 1), top, hw, hh]).door(gate, hall, [x, y - h - 1]);
    for (const [i, k] of graph.kids(hall).filter(b => graph.alone(b)).entries()) {
      const deep = graph.deep(k), left = x - (hw >> 1);
      out.room(k, [i ? left + hw + 1 : left - deep - 1, top, deep, hh]).door(hall, k, [i ? left + hw : left - 1, top + (hh >> 1)]);
    }
    if (from !== undefined) { out.door(from, gate, [x, y]); }
    out.door(hall, id, [x, top - 1]);
    return top - 1;
  }
  // The greatest house, at the head of the last of the streets.
  private great({ own }: Stretch): string | undefined {
    const { graph } = this;
    return own.find(k => !graph.room.get(k)!.town && graph.under(k) > 4)
      ?? own.find(k => !this.link?.includes(k) && graph.under(k) > 1);
  }
  // A square or a street, as long as what is on either hand of it; and how far up it goes.
  private stretch({ id, own }: Stretch, foot: number, great: string | undefined): number {
    const { graph, out, side, link } = this, other = side ? 0 : 2, linked = own.filter(k => link?.includes(k));
    const sides = new Map<Side, string[]>([[side, linked], [other, []]]), long = new Map<string, number>();
    const parts = new Map(own.filter(k => k !== great).map(k => [k, this.parts.of(k)] as const));
    for (const [k, b] of parts) { long.set(k, b.size[0]); }
    const sum = (ids: readonly string[]) => Most.row(ids.map(k => long.get(k)!));
    for (const k of [...parts.keys()].filter(b => !linked.includes(b)).sort((p, q) => long.get(q)! - long.get(p)!)) {
      const to = sides.get(sum(sides.get(other)!) <= sum(sides.get(side)!) ? other : side)!;
      // What is joined to a quarter farther on is at the top of its side, and what is joined to one before, at the foot.
      if (linked.length === 1 && k !== linked[0] && to[0] === link![0]) { to.unshift(k); } else { to.push(k); }
    }
    const tall = Most.of(graph.room.get(id)!.size[1], [...sides.values()].map(sum));
    out.room(id, [this.left(id), foot - tall, this.broad(id), tall]);
    for (const [to, ids] of sides) {
      let y = foot;
      const spare = tall - sum(ids), gap = ids.length === 1 && ids[0] === link?.[0] && linked.length === 1 ? 0
        : ids.indexOf(link?.[0] ?? '') === ids.length - 1 && ids.length > 1 ? ids.length - 1 : ids.length;
      for (const [i, k] of ids.entries()) {
        if (i === gap) { y -= spare; }
        this.put(id, parts.get(k)!, { side: to, foot: y });
        y -= long.get(k)! + 1;
      }
    }
    return foot - tall - 1;
  }
  // On a side of a street, its lane toward the quarter that it has a way to.
  private put(id: string, block: Block, { side, foot }: { side: Side; foot: number }): void {
    const { out, link } = this, [x, , w] = out.at.get(id)!, one = BlockTurn.of(block, side);
    const [, v, , q] = one.at.get(block.first)!, low = one.size[1] - v - q > v ? 'head' : 'foot';
    const want = block.first === link?.[0] ? 'head' : block.first === link?.[1] ? 'foot' : low;
    const turned = want === low ? one : BlockTurn.of(BlockTurn.of(block, 3, true), side);
    const left = side ? x - 1 - turned.size[0] : x + w + 1, top = foot - turned.size[1];
    out.with(BlockTurn.moved(turned, [left, top]));
    const [, t, , h] = out.at.get(block.first)!;
    out.door(id, block.first, [side ? x - 1 : x + w, t + (h >> 1)]);
  }
  // The way between two quarters, from the lane of the one straight up to the lane of the other.
  private joined([a, b]: readonly [string, string]): void {
    const { out, side } = this, [x, y, w] = out.at.get(a)!, [u, v, p, q] = out.at.get(b)! as Box;
    const m = side ? Math.min(x + w, u + p) - 3 : Math.max(x, u) + 2, squares: Point[] = [];
    for (let j = y - 1; j >= v + q; j--) { squares.push([m, j]); }
    if (squares.length) { out.door(a, b, squares[0]!, squares.slice(1)); }
  }
}
