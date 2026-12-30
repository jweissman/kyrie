import type { Chance } from './chance';
import { Ground } from './ground';
import type { AskedLeaving, AskedWay, Box, PlanAsked, PlanDoor, PlanLeaving, PlanRoom, PlanWay, Side } from './plan-types';
import type { WayFinder } from './way-finder';

interface Mouth { at: Box; side: Side; squares: number[]; door: number }

// What stands where a way ends: the one door a way has, and the stairs and passages that leave the plan.
export class WayEnds {
  constructor(private readonly asked: PlanAsked, private readonly laid: { ground: Ground; rooms: readonly PlanRoom[];
    finder: WayFinder; chance: Chance }) {}
  // How many ways in each room is, from where the plan is come in by: as it was told when the room was laid.
  private readonly steps = new Map<string, number>();
  private readonly taken = new Set<number>();
  // A way has one door. One that is shut is met with from the nearer room, and hangs there; any other opens into the
  // farther. A passage dug or grown has none.
  doors(ways: readonly PlanWay[]): PlanDoor[] {
    const steps = this.stepped(ways), asked = new Map(this.asked.ways.map(w => [w.id, w]));
    return ways.flatMap(way => {
      const { kind, shut } = asked.get(way.id)!, s = way.squares, n = s.length;
      const hung = kind === 'door' || kind === 'gate' || kind === 'arch' ? kind : shut ? 'door' as const : undefined;
      if (!hung) { return []; }
      const first = (steps.get(way.a)! <= steps.get(way.b)!) === !!shut;
      const [square, next] = first ? [s[1]!, s[0]!] : [s[n - 2]!, s[n - 1]!];
      return [{ way: way.id, kind: hung, ...shut ? { shut } : {}, square, side: this.laid.ground.side(square, next) }];
    });
  }
  private stepped(ways: readonly PlanWay[]): ReadonlyMap<string, number> {
    const { steps } = this;
    if (!steps.size) { steps.set(this.asked.places[0]!.id, 0); }
    for (const [id, n] of steps) {
      for (const w of ways) {
        const next = w.a === id ? w.b : w.b === id ? w.a : undefined;
        if (next !== undefined && !steps.has(next)) { steps.set(next, n + 1); }
      }
    }
    for (const r of this.laid.rooms) { if (!steps.has(r.id)) { steps.set(r.id, Infinity); } }
    return steps;
  }
  leaving(later: number): PlanLeaving[] {
    const { taken } = this;
    return this.asked.leaving.filter(l => (l.later ?? 0) === later).map(l => {
      const number = this.laid.rooms.findIndex(r => r.id === l.from) + 1, room = this.laid.rooms[number - 1]!;
      const sizes = l.by === 'ladder' ? [] : l.goes === 'out' ? [[1, 3], [1, 2]] : [[2, 3], [2, 2], [1, 3], [1, 2]];
      const mouth = this.mouth(l, number, sizes as [number, number][], taken) ?? this.hole(l, room, taken);
      for (const s of [...mouth.squares, mouth.door]) { for (const n of this.laid.ground.round(s)) { taken.add(n); } }
      this.laid.finder.close(mouth.squares, mouth.door);
      return { id: l.id, room: l.from, goes: l.goes, by: l.by, at: mouth.at, side: mouth.side,
        ...mouth.squares.length ? {} : { inside: true as const } };
    });
  }
  // Cut into the rock from the room's wall, so many squares wide and deep, where nothing else is.
  private mouth(l: AskedLeaving, number: number, sizes: readonly [number, number][], taken: ReadonlySet<number>):
  Mouth | undefined {
    for (const [wide, deep] of sizes) {
      const all = this.laid.rooms[number - 1]!.squares.flatMap(square => Ground.sides.flatMap(side => {
        const mouth = this.cut(square, side, [wide, deep]);
        return mouth && this.clear(mouth, number, taken) ? [mouth] : [];
      }));
      if (all.length) {
        return all.reduce((a, b) => this.worth(l, a) >= this.worth(l, b) ? a : b);
      }
    }
    return undefined;
  }
  private worth(l: AskedLeaving, { side, door }: Mouth): number {
    return this.laid.chance.of(`${l.id} ${side}`) + this.laid.chance.of(`${l.id} ${this.laid.ground.told(door)}`) / 4;
  }
  private cut(square: number, side: Side, [wide, deep]: [number, number]): Mouth | undefined {
    const { ground } = this.laid, along = (side + 1) % 4 as Side, squares: number[] = [];
    for (let i = 0, row = square; i < wide; i++, row = ground.next(row, along)) {
      if (row < 0 || ground.room[row] !== ground.room[square]) { return undefined; }
      for (let j = 0, s = ground.next(row, side); j < deep; j++, s = ground.next(s, side)) {
        if (s < 0) { return undefined; }
        squares.push(s);
      }
    }
    const xs = squares.map(s => ground.x(s)).sort((a, b) => a - b);
    const ys = squares.map(s => ground.y(s)).sort((a, b) => a - b);
    return { at: [xs[0]!, ys[0]!, xs.at(-1)! - xs[0]! + 1, ys.at(-1)! - ys[0]! + 1], side, squares, door: square };
  }
  private clear({ squares, door }: Mouth, number: number, taken: ReadonlySet<number>): boolean {
    const { ground, finder } = this.laid;
    return !taken.has(door) && !finder.isDoor(door) && squares.every(s => !ground.room[s] && !finder.isUsed(s)
      && !taken.has(s) && (ground.beside[s] === 0 || ground.beside[s] === number));
  }
  // In the room's own floor, by a wall and out of every door's way.
  private hole(l: AskedLeaving, room: PlanRoom, taken: ReadonlySet<number>): Mouth {
    const { ground, finder, chance } = this.laid, free = room.squares.filter(s => !taken.has(s) && !finder.isDoor(s));
    const by = free.filter(s => !ground.round(s).some(n => finder.isDoor(n)));
    const door = chance.pick(`${l.id} hole`, by.length ? by : free.length ? free : room.squares);
    const side = Ground.sides.find(d => ground.room[ground.next(door, d)] !== ground.room[door]) ?? 3;
    return { at: [ground.x(door), ground.y(door), 1, 1], side, squares: [], door };
  }
  static asWay(asked: AskedWay, found: { squares: number[]; over: number[] }): PlanWay {
    return { id: asked.id, a: asked.a, b: asked.b, kind: asked.kind, ...found };
  }
}
