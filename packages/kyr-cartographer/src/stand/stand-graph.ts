import type { Point } from '../plan-types';
import type { StandRoom, StandWay } from './stand-types';

export interface Near { to: string; way: StandWay }

// What is to be stood up, as whoever comes in finds it: each room, the one it is come to from first, and the rooms that
// are come to from it.
export class StandGraph {
  readonly room: ReadonlyMap<string, StandRoom>;
  // The rooms as they are come to, the way in first; and the ways they are come to by.
  readonly order: string[] = [];
  readonly first = new Set<string>();
  private readonly by = new Map<string, Near[]>();
  private readonly parent = new Map<string, Near | undefined>();
  private readonly below = new Map<string, string[]>();
  private readonly counted = new Map<string, number>();
  constructor(readonly rooms: readonly StandRoom[], readonly ways: readonly StandWay[]) {
    this.room = new Map(rooms.map(r => [r.id, r]));
    for (const { id } of rooms) { this.by.set(id, []); this.below.set(id, []); }
    for (const way of ways) {
      this.by.get(way.a)!.push({ to: way.b, way }); this.by.get(way.b)!.push({ to: way.a, way });
    }
    this.reach(this.root, undefined);
    // What is come to only by a way that is hidden comes after all that is not.
    for (let left = this.unknown(); left; left = this.unknown()) {
      const from = left.find(id => this.near(id).some(n => this.parent.has(n.to)));
      if (from === undefined) { throw new Error(`There is no way to ${left[0]!}`); }
      const { to, way } = this.near(from).find(n => this.parent.has(n.to))!;
      this.reach(from, { to, way });
    }
    for (const id of [...this.order].reverse()) {
      this.counted.set(id, 1 + this.below.get(id)!.reduce((n, k) => n + this.counted.get(k)!, 0));
    }
  }
  get root(): string { return this.rooms[0]!.id; }
  private unknown(): string[] | undefined {
    const left = this.rooms.filter(r => !this.parent.has(r.id)).map(r => r.id);
    return left.length ? left : undefined;
  }
  private reach(from: string, by: Near | undefined): void {
    const line = [from];
    this.come(from, by);
    for (const id of line) {
      for (const { to, way } of this.near(id)) {
        if (!this.parent.has(to) && !way.hidden) { this.come(to, { to: id, way }); line.push(to); }
      }
    }
  }
  private come(id: string, by: Near | undefined): void {
    this.parent.set(id, by); this.order.push(id);
    if (by) { this.first.add(by.way.id); this.below.get(by.to)!.push(id); }
  }
  near(id: string): readonly Near[] { return this.by.get(id)!; }
  up(id: string): string | undefined { return this.parent.get(id)?.to; }
  kids(id: string): readonly string[] { return this.below.get(id)!; }
  // How many are come to by way of a room, itself among them.
  under(id: string): number { return this.counted.get(id)!; }
  // Whether it is joined to one room and no more.
  alone(id: string): boolean { return this.near(id).length === 1; }
  way(a: string, b: string): StandWay { return this.near(a).find(n => n.to === b)!.way; }
  // How long and how wide it is, with ground enough for each way out of it.
  size(id: string): Point {
    const { size: [long, wide], per } = this.room.get(id)!;
    return [Math.max(long, per ? Math.ceil(per * this.near(id).length + 1) : 0), wide];
  }
  deep(id: string): number { return this.room.get(id)!.size.reduce((a, b) => Math.min(a, b)); }
  // Every ring of rooms that is closed by a way round, from the one it is come to by, the one way round.
  rings(): string[][] {
    return this.ways.filter(w => !this.first.has(w.id)).flatMap(({ a, b }) => {
      const p = this.line(a), q = this.line(b), top = p.find(id => q.includes(id));
      return top === undefined ? [] : [[...p.slice(0, p.indexOf(top) + 1).reverse(), ...q.slice(0, q.indexOf(top))]];
    });
  }
  private line(id: string): string[] {
    const line = [id];
    for (let u = this.up(id); u !== undefined; u = this.up(u)) { line.push(u); }
    return line;
  }
}
