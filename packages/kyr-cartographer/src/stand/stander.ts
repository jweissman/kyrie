import { Ground } from '../ground';
import type { Box, Point, Side } from '../plan-types';
import { BlockTurn } from './block-turn';
import { Blocks } from './blocks';
import { Closing, type Yard } from './closing';
import { Passages } from './passages';
import { Plot } from './plot';
import { Spots, type Shape, type Spot } from './spots';
import type { StandGraph } from './stand-graph';
import type { Block, Lane, StandWay } from './stand-types';
import { Standing } from './standing';

// A place that stands: where each of its rooms is, the squares each way goes over, and the yards between; and how good
// a stand of it that is, the least the best.
export interface Stood { at: ReadonlyMap<string, Box>; lanes: readonly Lane[]; yards: readonly Yard[]; cost: number;
  // The ways there was no ground for, and the longest passage.
  undone: readonly StandWay[]; far: number }

// Rooms and the ways between them stood up on the ground as builders would: each against the wall of the one it is come
// to from, with a door between; those that belong together about their court or their garth; and a passage only where
// nothing else will do.
export class Stander {
  private readonly standing: Standing;
  private readonly spots: Spots;
  private constructor(private readonly graph: StandGraph, blocks: ReadonlyMap<string, Block>, chance: () => number) {
    this.standing = new Standing(graph, blocks); this.spots = new Spots(this.standing, chance);
  }
  // As many tries as are asked for, or until one is good enough; none, where none stood.
  // root: where the first room stands, of a floor that is come to from another.
  static of(graph: StandGraph, seed: number, { tries, root }: { tries: number; root?: Box }): Stood | undefined {
    const blocks = Blocks.of(graph);
    let best: Stood | undefined;
    for (let t = 0, good = 0; t < tries && good < 3; t++) {
      const stood = new Stander(graph, blocks, this.chances(seed * 1000 + t)).stood(root);
      if (!stood) { continue; }
      if (!stood.undone.length && stood.far <= Stander.far) { good++; }
      if (!best || stood.cost < best.cost) { best = stood; }
    }
    return best;
  }
  // A passage no longer than this is one that would be built.
  static readonly far = 14;
  private static chances(seed: number): () => number {
    let n = seed;
    return () => {
      n = (n + 0x6d2b79f5) | 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
    };
  }
  private stood(at?: Box): Stood | undefined {
    const { graph, standing } = this, stack = [graph.root];
    if (at) { standing.put(graph.root, at); } else { this.root(); }
    for (let id = stack.pop(); id !== undefined; id = stack.pop()) {
      const own = [...graph.kids(id)].sort((p, q) => graph.under(q) - graph.under(p));
      for (const k of own) { if (!standing.at.has(k) && !this.place(k, id)) { return undefined; } }
      stack.push(...own);
    }
    for (const way of graph.ways) { if (!standing.made(way) && !this.link(way)) { standing.undone.push(way); } }
    const yards = Closing.of(standing), { lanes, undone } = standing;
    return { at: standing.at, lanes, undone, yards, cost: this.cost(), far: lanes.reduce((n, l) => Math.max(n, l.squares.length), 0) };
  }
  // What is come in by stands first, at the foot of the page, and nothing before it.
  private root(): void {
    const { graph, standing } = this, block = standing.blocks.get(graph.root), [w, h] = graph.size(graph.root);
    const y = Plot.across - 25 - (block?.size[1] ?? h), x = Plot.across >> 1;
    if (block) { standing.raise(block, [x, y]); } else { standing.put(graph.root, [x, y, w, h]); }
    if (block?.front !== undefined) { standing.front = y + block.front; }
    const [l, t, wide, tall] = standing.at.get(graph.root)!;
    standing.plot.lay([l + (wide >> 1) - 1, t + tall, 3, 8], Plot.way);
    this.about(block?.at.keys() ?? [graph.root]);
  }
  // Stood up on the nearest and best ground by the room it is come to from; whether there was any.
  private place(id: string, from: string): boolean {
    const { graph, standing, spots } = this, block = standing.blocks.get(id), had = standing.wanted(id);
    const shapes = this.shapes(id, block), crowd = block && graph.near(from).length > 4;
    for (const [gaps, strict] of [[[1, 3, 4, 6, 9, 13], true], [[1, 3, 5, 8], false]] as const) {
      if (!strict && this.farther(id, from, shapes)) { return true; }
      for (const gap of gaps) {
        // One that others are to be joined to on the same side leaves them a lane.
        if (crowd && gap < 4) { continue; }
        const best = shapes.flatMap(shape => spots.beside({ id, from, shape, gap })).sort((p, q) => p.cost - q.cost)
          .slice(0, 60).find(s => !strict || standing.room(id, s.at, { ...s, had }));
        if (best) { this.set(id, from, best); return true; }
      }
    }
    if (standing.forward || standing.front === Infinity) { return false; }
    standing.forward = true;
    return this.place(id, from);
  }
  private set(id: string, from: string, { at, block, door, side }: Spot): void {
    const { standing, graph } = this;
    if (block) { standing.raise(block, at); } else { standing.put(id, at); }
    standing.lay(graph.way(id, from), door, { side, from });
    this.about(block?.at.keys() ?? [id]);
  }
  // The ways each may be turned.
  private shapes(id: string, block: Block | undefined): Shape[] {
    const [a, b] = this.graph.size(id);
    if (!block) { return a === b ? [{ size: [a, b] }] : [{ size: [a, b] }, { size: [b, a] }]; }
    return Ground.sides.flatMap(turn => [false, true].flatMap(mirror => {
      const turned = BlockTurn.of(block, turn, mirror), [x, y, w, h] = turned.at.get(id)!;
      return Ground.sides.filter(side => BlockTurn.near(turned, side)).map((side): Shape =>
        ({ size: turned.size, face: side % 2 ? [x, x + w] : [y, y + h], block: turned, side }));
    }));
  }
  // Once some rooms stand: the ways round to what stands already, before anything is put between; and what is come to
  // from a block and goes no farther, set about it.
  private about(ids: Iterable<string>): void {
    const { graph, standing } = this, own = [...ids];
    for (const id of own) {
      for (const { to, way } of graph.near(id)) {
        if (standing.at.has(to) && !standing.made(way) && !graph.first.has(way.id)) { this.link(way, 14); }
      }
    }
    if (own.length < 2) { return; }
    for (const id of own) {
      for (const { to } of graph.near(id)) { if (!standing.at.has(to) && graph.alone(to)) { this.place(to, id); } }
    }
  }
  // Farther off, with a passage to it.
  private farther(id: string, from: string, shapes: readonly Shape[]): boolean {
    const { graph, standing, standing: { plot } } = this, of = standing.at.get(from)!;
    const [X, Y, W, H] = of, [l, t, r, f] = standing.box, out: { at: Box; cost: number; block?: Block }[] = [];
    const [far, step, most] = standing.blocks.has(id) ? [44, 3, 120] : [26, 2, 14], [mx, my] = Plot.middle(of);
    plot.count();
    for (const { size: [w, h], block } of shapes) {
      for (let x = X - w - far; x < X + W + far; x += step) {
        for (let y = Y - h - far; y < Y + H + far; y += step) {
          if (!standing.behind([x, y, w, h]) || !plot.none([x, y, w, h], 3)) { continue; }
          const [u, v] = Plot.middle(block?.at.get(id) ?? [0, 0, w, h]);
          out.push({ at: [x, y, w, h], ...block && { block }, cost: Math.hypot(x + u - mx, y + v - my)
            + 1.5 * Math.max(Math.max(r, x + w) - Math.min(l, x), Math.max(f, y + h) - Math.min(t, y)) });
        }
      }
    }
    const had = standing.wanted(id), way = graph.way(id, from);
    for (const { at, block } of out.sort((p, q) => p.cost - q.cost).slice(0, most)) {
      if (block && !standing.room(id, at, { had, block })) { continue; }
      const was = { lanes: standing.lanes.length, box: standing.box }, ids = [...block?.at.keys() ?? [id]];
      if (block) { standing.raise(block, at); } else { standing.put(id, at); }
      if (this.link(way, 90)) { this.about(ids); return true; }
      standing.clear(at, ids, was);
    }
    return false;
  }
  // A way between two that stand: a door where they stand together, and a passage through what ground is left where they
  // do not. most: how far it may go.
  private link(way: StandWay, most = Infinity): boolean {
    const door = this.beside(way);
    if (door) { this.standing.lay(way, [door.at], { side: door.side, from: way.a }); return true; }
    const path = Passages.between(this.standing, way, most);
    if (path) { this.standing.pass(way, path); }
    return path !== undefined;
  }
  // Where a door goes between two that have a wall in common.
  private beside({ a, b }: StandWay): { at: Point; side: Side } | undefined {
    const { standing: { at, plot }, graph: { room } } = this, [one, two] = [at.get(a)!, at.get(b)!];
    for (const side of Ground.sides) {
      const up = side % 2 === 1, i = up ? 0 : 1, wall = Plot.strip(one, side, 1), past = Plot.strip(one, side, 1, 1);
      const [lo, hi] = [Math.max(one[i], two[i]), Math.min(one[i] + one[i + 2 as 2], two[i] + two[i + 2 as 2])];
      const j = 1 - i as 0 | 1, meets = side < 2 ? two[j] === past[j] : two[j] + two[j + 2 as 2] === past[j] + 1;
      if (hi - lo < 2 || !meets) { continue; }
      const m = Spots.middle([lo, hi], [[room.get(a)!, one], [room.get(b)!, two]], up);
      const round = room.get(a)!.round ?? room.get(b)!.round;
      const tries = m === undefined ? [] : round ? [m] : [m, ...Array.from({ length: hi - lo }, (_, k) => lo + k)];
      const k = tries.find(q => plot.free(up ? [q - 2, wall[1], 5, 1] : [wall[0], q - 2, 1, 5], 0));
      if (k !== undefined) { return { at: up ? [k, wall[1]] : [wall[0], k], side }; }
    }
    return undefined;
  }
  // The ground it takes, for what of it is rooms; its passages, and most of all the long ones; and what it could not do.
  private cost(): number {
    const { at, box: [l, t, r, f], undone, lanes } = this.standing;
    const squares = [...at.values()].reduce((n, [, , w, h]) => n + w * h, 0);
    return undone.length * 1000 + (r - l) * (f - t) / squares * 40 + lanes.reduce((n, { squares: { length } }) =>
      n + (length > 3 ? length * 1.5 + Math.max(0, length - 8) * 6 + (length > Stander.far ? 200 : 0) : 0), 0);
  }
}
