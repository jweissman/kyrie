import { Ground } from '../ground';
import type { Box, Point, Side } from '../plan-types';
import { BlockTurn } from './block-turn';
import { Most } from './most';
import { Plot } from './plot';
import type { StandGraph } from './stand-graph';
import type { Block, BlockDoor } from './stand-types';

type Four = [number, number, number, number];

// A block being drawn: its rooms put where they go and the doors between them, on ground that may begin anywhere.
export class BlockSketch {
  readonly at = new Map<string, Box>();
  readonly doors: BlockDoor[] = [];
  private readonly yards: Box[] = [];
  private readonly walled: Box[] = [];
  // The rooms that others have been put beyond, and the way that was.
  private readonly hubs: (readonly [string, Side])[] = [];
  constructor(readonly graph: StandGraph) {}
  room(id: string, at: Box): this { this.at.set(id, at); return this; }
  yard(at: Box): this { this.yards.push(at); return this; }
  wall(at: Box): this { this.walled.push(at); return this; }
  // A door from one room to another, in the square of wall between them; and on through more of it.
  door(from: string, to: string, at: Point, more?: readonly Point[]): this {
    this.doors.push({ way: this.graph.way(from, to), at, from, ...more && { more } });
    return this;
  }
  // What is come to from a room, put in a row along one side of it, and what is come to from those along the far
  // side of them, for as many as there is wall for. The rest have to find ground of their own.
  beyond(id: string, side: Side): this {
    const { graph } = this, { round, apse } = graph.room.get(id)!, [X, Y, W, H] = this.at.get(id)!, up = side % 2 === 1;
    if (round) { return this; }
    this.hubs.push([id, side]);
    if (apse) { return this; }
    const wall = up ? W : H, row: string[] = [];
    let long = -1;
    for (const k of [...graph.kids(id)].sort((p, q) => graph.under(q) - graph.under(p))) {
      const [size] = graph.size(k), own = (graph.room.get(k)!.open ? Math.min(size, Math.max(wall, 7)) : size) + 1;
      if (!this.at.has(k) && !graph.room.get(k)!.per && long + own <= wall) { row.push(k); long += own; }
    }
    const stretched = row.some(k => graph.room.get(k)!.round) ? long : wall, from = (wall - stretched) >> 1;
    for (const [k, o, own] of BlockSketch.row(row, stretched, r => graph.size(r)[0])) {
      const a = from + o, [, deep] = graph.size(k), [dx, dy] = [Ground.dx[side], Ground.dy[side]], m = a + (own >> 1);
      this.room(k, side === 0 ? [X + W + 1, Y + a, deep, own] : side === 1 ? [X + a, Y + H + 1, own, deep]
        : side === 2 ? [X - deep - 1, Y + a, deep, own] : [X + a, Y - deep - 1, own, deep])
        .door(id, k, up ? [X + m, dy > 0 ? Y + H : Y - 1] : [dx > 0 ? X + W : X - 1, Y + m]).beyond(k, side);
    }
    return this;
  }
  // A long room that goes up from a walk, narrow, with the rooms along it on the left.
  wing(from: string | undefined, id: string, [x, foot]: Point): this {
    const { graph } = this, wide = 3, row = graph.kids(id).filter(k => graph.alone(k) && !graph.room.get(k)!.open);
    const long = Math.max(graph.size(id)[0], Most.row(row.map(k => graph.size(k)[0])));
    this.room(id, [x, foot - long, wide, long]);
    if (from !== undefined) { this.door(from, id, [x + 1, foot]); }
    for (const [k, y, h] of BlockSketch.row(row, long, r => graph.size(r)[0])) {
      const [, deep] = graph.size(k);
      this.room(k, [x - deep - 1, foot - long + y, deep, h]).door(id, k, [x - 1, foot - long + y + (h >> 1)]);
    }
    return this;
  }
  // Blocks in a row along one side of a room, each going out from it.
  limbs(from: string, limbs: readonly Block[], side: Side): this {
    const [x, y, w, h] = this.at.get(from)!, up = side % 2 === 1;
    const spare = (up ? w : h) - Most.row(limbs.map(b => b.size[0]));
    let o = limbs.length > 1 ? 0 : spare >> 1;
    for (const [i, limb] of limbs.entries()) {
      const { size: [across, down] } = limb, turned = BlockTurn.of(limb, side);
      this.with(BlockTurn.moved(turned, side === 0 ? [x + w + 1, y + o] : side === 1 ? [x + o, y + h + 1]
        : side === 2 ? [x - 1 - down, y + o] : [x + o, y - 1 - down]));
      const [u, v, p, q] = this.at.get(limb.first)!;
      this.door(from, limb.first, up ? [u + (p >> 1), side === 1 ? y + h : y - 1]
        : [side === 0 ? x + w : x - 1, v + (q >> 1)]);
      o += across + 1 + Math.floor(spare / Math.max(1, limbs.length - 1)) * (i < limbs.length - 1 ? 1 : 0);
    }
    return this;
  }
  // Another block among its rooms, moved so far.
  with({ at, doors, yards = [], walled = [] }: Block): this {
    for (const [id, box] of at) { this.at.set(id, box); }
    for (const door of doors) { this.doors.push(door); }
    for (const yard of yards) { this.yards.push(yard); }
    for (const box of walled) { this.walled.push(box); }
    return this;
  }
  // What there was no wall for beyond a room, beside it instead, if there is ground.
  private beside(id: string, k: string, ahead: Side): void {
    const { graph } = this, at = this.at.get(id)!, [long, deep] = graph.size(k);
    const back = graph.room.get(id)!.apse ? 6 : 0;
    for (const side of Ground.sides.filter(d => d !== Ground.back(ahead) && !(back && d === ahead))) {
      const [x, y, w, h] = Plot.strip(at, side, deep, 1), up = side % 2 === 1;
      const [from, to] = [ahead >= 2 ? back : 0, (up ? w : h) - (ahead < 2 ? back : 0)];
      for (let m = to - 2; m > from; m--) {
        const o = m - (long >> 1), box: Box = up ? [x + o, y, long, deep] : [x, y + o, deep, long];
        const [wx, wy] = Plot.strip(at, side, 1), door: Point = up ? [wx + m, wy] : [wx, wy + m];
        const met = [...this.at.values(), ...this.yards].some(other => Plot.apart(box, other) < 1);
        const by = this.doors.some(d => Math.abs(d.at[0] - door[0]) + Math.abs(d.at[1] - door[1]) < 4);
        if (!met && !by) { this.room(k, box).door(id, k, door); return; }
      }
    }
  }
  // The whole, told from the corner of all its rooms.
  done(first: string): Block {
    for (const [id, side] of this.hubs) {
      for (const k of this.graph.kids(id)) { if (!this.at.has(k) && this.graph.alone(k)) { this.beside(id, k, side); } }
    }
    const boxes = [...this.at.values(), ...this.yards, ...this.walled];
    const [l, t, r, f] = boxes.reduce(([a, b, c, d], [x, y, w, h]) => [Math.min(a, x), Math.min(b, y),
      Math.max(c, x + w), Math.max(d, y + h)], [Infinity, Infinity, -Infinity, -Infinity]) as Four;
    return { first, size: [r - l, f - t],
      at: new Map([...this.at].map(([id, [x, y, w, h]]) => [id, [x - l, y - t, w, h]])),
      doors: this.doors.map(d => ({ ...d, at: [d.at[0] - l, d.at[1] - t],
        ...d.more && { more: d.more.map(([x, y]): Point => [x - l, y - t]) } })),
      ...this.walled.length && { walled: this.walled.map(([x, y, w, h]): Box => [x - l, y - t, w, h]) },
      ...this.yards.length && { yards: this.yards.map(([x, y, w, h]): Box => [x - l, y - t, w, h]) } };
  }
  // Rooms in a row, as long together as they are asked to be: the name of each, where it begins, and its length.
  static row(ids: readonly string[], long: number,
    size: (id: string) => number): (readonly [string, number, number])[] {
    const spare = long - Most.row(ids.map(size));
    let at = 0;
    return ids.map((id, i) => {
      const own = size(id) + Math.floor(spare / ids.length) + (i < spare % ids.length ? 1 : 0), from = at;
      at += own + 1;
      return [id, from, own];
    });
  }
}
