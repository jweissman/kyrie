import type { Cell } from './graph-solver';
import type { GraphWay, PlaceGraph } from './place-graph';

// A room as it stands: the first of its cells, and how many it takes across and down.
interface Room { id: string; x: number; y: number; w: number; h: number }
type Block = readonly Room[];
// A part of a floor as its form has it: the place it is come in by, where that is its own, and its parts by name.
interface Part { own?: string; parts: Map<string, Part> }
// weight: how dear it is that the two do not stand side by side.
interface Tie { a: string; b: string; weight: number }
// Rooms that stand, with the cells they take and the bounds of them all.
interface Laid { rooms: Map<string, Room>; taken: Set<number>; box: Box }
type Box = readonly [left: number, top: number, right: number, bottom: number];
// A block turned one of eight ways, the ties between it and what stands by the two rooms of each, and its cells.
interface Turned { block: Block; pairs: { to: Room; from: Room; weight: number }[]; cells: Cell[]; box: Box }
interface Spot { turned: Turned; at: Cell; cost: number }
export interface LaidOut { cells: Map<string, Cell>; spans: Map<string, Cell> }

// Where the rooms of a large floor stand (DR-664, OR-13971): laid by its parts, as whoever wrote it made it of parts
// within parts. The innermost are laid first, each one block; a block is then turned (eight ways) and set down whole,
// where its ways are shortest and all that stands is most compact; and when all are down each is taken up and set down
// once more. A quarter is therefore seen as a quarter, and no floor is too large. A great room takes several cells.
// The same graph always has the same answer. A small floor is GraphSolver's (PlaceLaying).
export class PartLayout {
  // The first blocks a part may be begun from, and how often each is set down again.
  static readonly begun = 4;
  static readonly again = 2;
  // What a way costs by how far it goes past the next cell, squared; one gone one way, or opened from one end alone,
  // may be long; and rooms no way joins are kept near by next to nothing.
  static readonly price = { way: 2, loose: 0.2, apart: 0.02, bend: 0.5, area: 0.35, square: 0.3 };
  // A floor is best somewhat wider than it is high.
  static readonly wide = 1.5;
  private readonly rooms: ReadonlyMap<string, Room>;
  private constructor(private readonly graph: PlaceGraph, spans: ReadonlyMap<string, Cell>) {
    this.rooms = new Map(graph.places.map(({ id }) => {
      const [w, h] = spans.get(id) ?? [1, 1];
      return [id, { id, x: 0, y: 0, w, h }];
    }));
  }
  // spans: how many cells across and down a great room takes; it may be turned.
  static lay(graph: PlaceGraph, spans: ReadonlyMap<string, Cell> = new Map(), up = true): LaidOut {
    const layout = new PartLayout(graph, spans), block = layout.block(layout.tree());
    const [left, top, , bottom] = this.box(block);
    return { cells: new Map(block.map(r => [r.id, [r.x - left, up ? r.y - top : bottom - r.y - r.h + 1]])),
      spans: new Map(block.filter(r => r.w * r.h > 1).map(r => [r.id, [r.w, r.h]])) };
  }

  // The floor's places by where they stand in the whole (GraphPlace.part).
  private tree(): Part {
    const whole: Part = { parts: new Map() };
    for (const { id, part = id } of this.graph.places) {
      let at = whole;
      for (const name of part.split('.')) {
        const next = at.parts.get(name) ?? { parts: new Map() };
        at.parts.set(name, next); at = next;
      }
      at.own = id;
    }
    return whole;
  }
  private static ids(part: Part): string[] {
    return [...part.own === undefined ? [] : [part.own], ...[...part.parts.values()].flatMap(p => this.ids(p))];
  }
  private block(part: Part): Block {
    const own = part.own === undefined ? [] : [[this.rooms.get(part.own)!]];
    const blocks = [...own, ...[...part.parts.values()].flatMap(p => this.whole(p)).map(p => this.block(p))];
    if (blocks.length === 1) { return blocks[0]!; }
    const ties = this.ties(blocks);
    return Array.from({ length: Math.min(blocks.length, PartLayout.begun) }, (_, i) => this.begun(blocks, i, ties))
      .reduce((a, b) => b.cost < a.cost ? b : a).block;
  }
  // A part is a block where its own ways join it; else its parts are blocks of what it stands in, for they are joined
  // only by way of that (the arms about the place that a part is come in by).
  private whole(part: Part): Part[] {
    const [first, ...rest] = PartLayout.ids(part), left = new Set(rest), reached = [first!];
    for (const id of reached) {
      for (const { a, b } of this.graph.ways) {
        const to = a === id ? b : b === id ? a : undefined;
        if (to !== undefined && left.delete(to)) { reached.push(to); }
      }
    }
    if (!left.size) { return [part]; }
    return [...part.own === undefined ? [] : [{ own: part.own, parts: new Map<string, Part>() }],
      ...[...part.parts.values()].flatMap(p => this.whole(p))];
  }
  // The ways between two blocks; where a block has none, it is kept by the first.
  private ties(blocks: readonly Block[]): Tie[] {
    const { price } = PartLayout, of = new Map(blocks.flatMap((b, i) => b.map(r => [r.id, i] as const)));
    const out = this.graph.ways.filter(w => of.has(w.a) && of.has(w.b) && of.get(w.a) !== of.get(w.b))
      .map((w): Tie => ({ a: w.a, b: w.b, weight: PartLayout.loose(w) ? price.loose : price.way }));
    const alone = blocks.filter((_, i) => i && !out.some(t => of.get(t.a) === i || of.get(t.b) === i));
    return [...out, ...alone.map(b => ({ a: blocks[0]![0]!.id, b: b[0]!.id, weight: price.apart }))];
  }
  private static loose(w: GraphWay): boolean { return !!w.oneWay || !!w.openedAt; }

  // The blocks set down from one of them, each next the one most joined to what stands; and what it all costs.
  private begun(blocks: readonly Block[], first: number, ties: readonly Tie[]): { block: Block; cost: number } {
    let laid = PartLayout.laid(blocks[first]!);
    const left = new Set(blocks.keys());
    left.delete(first);
    while (left.size) {
      const next = [...left].map(i => ({ i, joined: this.joined(blocks[i]!, laid, ties) }))
        .reduce((a, b) => b.joined > a.joined
          || (b.joined === a.joined && blocks[b.i]!.length > blocks[a.i]!.length) ? b : a).i;
      left.delete(next);
      laid = this.set(laid, blocks[next]!, ties);
    }
    for (let n = 0; n < PartLayout.again; n++) {
      for (const block of blocks) {
        const own = new Set(block.map(r => r.id)), rest = [...laid.rooms.values()].filter(r => !own.has(r.id));
        laid = this.set(PartLayout.laid(rest), block.map(r => laid.rooms.get(r.id)!), ties);
      }
    }
    const cost = ties.reduce((sum, t) => sum + PartLayout.long(laid.rooms.get(t.a)!, laid.rooms.get(t.b)!, t.weight),
      PartLayout.sized(laid.box));
    return { block: [...laid.rooms.values()], cost };
  }
  private joined(block: Block, laid: Laid, ties: readonly Tie[]): number {
    const own = new Set(block.map(r => r.id));
    return ties.reduce((sum, t) => (own.has(t.a) && laid.rooms.has(t.b)) || (own.has(t.b) && laid.rooms.has(t.a))
      ? sum + t.weight : sum, 0);
  }
  private static laid(block: Block): Laid {
    return { rooms: new Map(block.map(r => [r.id, r])), box: this.box(block),
      taken: new Set(this.cells(block).map(([x, y]) => this.key(x, y))) };
  }
  // A block set down where it costs least: about the dearest of its ways, nearest first, till no spot further off could
  // cost less.
  private set(laid: Laid, block: Block, ties: readonly Tie[]): Laid {
    const all = Array.from({ length: block.length > 1 || block[0]!.w !== block[0]!.h ? 8 : 1 },
      (_, how) => this.turned(laid, block, how, ties)).filter(t => t.pairs.length);
    let best: Spot | undefined;
    for (let r = 1; !best || all[0]!.pairs[0]!.weight * (r - 1) ** 2 < best.cost; r++) {
      for (const turned of all) { best = this.about(laid, turned, r, best); }
    }
    const { at: [dx, dy], turned } = best;
    return PartLayout.laid([...laid.rooms.values(), ...turned.block.map(b => ({ ...b, x: b.x + dx, y: b.y + dy }))]);
  }
  // Every spot that puts the first of a block's ways so many cells long.
  private about(laid: Laid, turned: Turned, r: number, best?: Spot): Spot | undefined {
    const { to, from } = turned.pairs[0]!;
    let won = best;
    for (const [x, y] of PartLayout.ring(to, from, r)) {
      const at: Cell = [x - from.x, y - from.y], cost = this.cost(laid, turned, at, won?.cost);
      if (cost !== undefined) { won = { turned, at, cost }; }
    }
    return won;
  }
  // Every cell a room may be set on so that it is so many from another.
  private static ring(to: Room, { w, h }: Room, r: number): Cell[] {
    const out: Cell[] = [], [left, right] = [to.x - w + 1, to.x + to.w - 1];
    for (let y = to.y - h - r + 1; y <= to.y + to.h + r - 1; y++) {
      const past = r - Math.max(0, y - to.y - to.h + 1, to.y - y - h + 1);
      if (past) { out.push([left - past, y], [right + past, y]); continue; }
      for (let x = left; x <= right; x++) { out.push([x, y]); }
    }
    return out;
  }
  // What a spot costs, where it is free and costs less than another did.
  private cost(laid: Laid, { box, pairs, cells }: Turned, [dx, dy]: Cell, most = Infinity): number | undefined {
    const [l, t, r, b] = laid.box, over: Box = [Math.min(l, box[0] + dx), Math.min(t, box[1] + dy),
      Math.max(r, box[2] + dx), Math.max(b, box[3] + dy)];
    let cost = PartLayout.sized(over) - PartLayout.price.area * (r - l + 1) * (b - t + 1);
    for (const { to, from, weight } of pairs) {
      if (cost >= most) { return undefined; }
      cost += PartLayout.long(to, { id: '', x: from.x + dx, y: from.y + dy, w: from.w, h: from.h }, weight);
    }
    return cost < most && !cells.some(([x, y]) => laid.taken.has(PartLayout.key(x + dx, y + dy))) ? cost : undefined;
  }
  private turned(laid: Laid, block: Block, how: number, ties: readonly Tie[]): Turned {
    const turned = block.map(r => PartLayout.turn(r, how)), by = new Map(turned.map(r => [r.id, r]));
    const pairs = ties.flatMap(({ a, b, weight }) => {
      const [to, from] = laid.rooms.has(a) ? [laid.rooms.get(a), by.get(b)] : [laid.rooms.get(b), by.get(a)];
      return to && from ? [{ to, from, weight }] : [];
    }).sort((p, q) => q.weight - p.weight);
    return { block: turned, pairs, cells: PartLayout.cells(turned), box: PartLayout.box(turned) };
  }

  // A room turned with the whole of its block: over, and then so many quarters round.
  private static turn(room: Room, how: number): Room {
    let { x, y, w, h } = room;
    if (how & 4) { x = -x - w + 1; }
    for (let i = 0; i < (how & 3); i++) { [x, y, w, h] = [-y - h + 1, x, h, w]; }
    return { id: room.id, x, y, w, h };
  }
  private static key(x: number, y: number): number { return (x + 4096) * 8192 + y + 4096; }
  private static cells(block: Block): Cell[] {
    return block.flatMap(r => Array.from({ length: r.w * r.h }, (_, i): Cell =>
      [r.x + i % r.w, r.y + Math.floor(i / r.w)]));
  }
  private static box(block: Block): Box {
    return block.reduce<Box>(([l, t, r, b], { x, y, w, h }) =>
      [Math.min(l, x), Math.min(t, y), Math.max(r, x + w - 1), Math.max(b, y + h - 1)],
    [Infinity, Infinity, -Infinity, -Infinity]);
  }
  // How many cells one room is from another, across and down: 1 and 0 where they are neighbours.
  private static apart(a: Room, b: Room): Cell {
    return [Math.max(0, b.x - a.x - a.w + 1, a.x - b.x - b.w + 1),
      Math.max(0, b.y - a.y - a.h + 1, a.y - b.y - b.h + 1)];
  }
  private static long(a: Room, b: Room, weight: number): number {
    const [x, y] = this.apart(a, b);
    return weight * ((x + y - 1) ** 2 + (x && y ? this.price.bend : 0));
  }
  private static sized([l, t, r, b]: Box): number {
    const w = r - l + 1, h = b - t + 1;
    return this.price.area * w * h + this.price.square * Math.abs(w - this.wide * h);
  }
}
