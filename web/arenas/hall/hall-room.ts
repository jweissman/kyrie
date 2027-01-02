import { Runs, type GroundTold, type Point, type Pointed } from 'kyr-cartographer';
import type { Ground, Hall, Place } from '../../../src/survival/hall-types';
import { ArenaGround } from '../arena-ground';
import { ArenaThings } from '../arena-things';
import type { Arena, Box, Storeyed } from '../arena-types';
import { HallJoined, type Joins } from './hall-joined';
import { HallSheer } from './hall-sheer';

// A hall as the rules are told of it: its ground, where whoever plays begins, and its doors. And the same with all that
// is seen of it. flies: where a bolt is stopped, in runs, if not where a body is: it goes over water. brinks: the edges
// that whoever is thrown over is gone by. ground: how high it is, where it is not all of one height (HallSheer).
type Measured = Pick<Arena, 'wide' | 'tall' | 'fine'> & { step: readonly number[] };
export type Floor = Hall & Measured & { flies?: readonly number[]; brinks?: Arena['brinks'];
  ground?: GroundTold };
// find: any other storey of the same place.
export type Room = Floor & { arena: Arena; find?(kind: string): Arena | undefined };
// What of a place may stand in the way besides its walls.
type Stands = Partial<Pick<Arena, 'loose' | 'people' | 'stands' | 'spawns'>>
  & { pointed?: readonly Pointed[]; lies?: readonly Pointed[]; storeyed?: Partial<Storeyed> | undefined };

// The plainest hall there is (OR-13983): a floor, a wall about it, and a few more to go behind. It is told as any other
// arena is, so that whoever draws one can draw it; the play asks nothing else of it.
export class HallRoom {
  static readonly size = [64, 40] as const;
  // How high a wall stands, in squares; and how many points of the grid there are to one.
  static readonly high = 1.2;
  private static readonly fine = 4;
  static readonly start: Point = [30, 20];
  // Where rats come in when all the hall is seen, one in the middle of each side.
  static readonly doors: readonly Point[] = [[32, 1.6], [62.4, 20], [32, 38.4], [1.6, 20]];
  // The walls: those about it, and those within.
  static readonly walls: readonly Box[] = [[1, 0, 62, 1], [1, 39, 62, 1], [0, 0, 1, 40], [63, 0, 1, 40],
    [14, 10, 9, 1], [38, 8, 1, 10], [22, 26, 1, 6], [33, 27, 10, 1]];
  static room(): Room {
    const { start, doors } = this, arena = this.arena();
    return { ...this.measured(arena), start, doors, arena };
  }
  // Any arena, as a hall to play in: whoever comes, comes by its gates and its stairs, and its water is gone round.
  // find: the other storeys of it, all of which are one floor where they lie beside one another (HallJoined).
  static of(one: Arena, find: (kind: string) => Arena | undefined = HallRoom.none): Room {
    const arena = HallJoined.of(one, find);
    return { ...this.told(arena), arena };
  }
  // The same with nothing drawn.
  static sheet(kind: string, sheet: (kind: string) => Joins & Parameters<typeof HallRoom.told>[0]): Floor {
    return this.told(HallJoined.of(sheet(kind), sheet));
  }
  private static none(this: void): undefined { /* It has no other storey. */ }
  static told(arena: Pick<Arena, 'start' | 'spawns' | 'water' | 'brinks' | 'throws'> & Measured & Stands
    & Partial<Pick<Arena, 'bolt'>>): Floor {
    const step = Runs.laid(arena.step, arena.wide * arena.tall * arena.fine ** 2);
    for (const { at } of arena.water ?? []) { this.stops(step, arena, at); }
    const about = [...arena.storeyed ? this.about(arena) : [], ...(arena.brinks ?? []).map(b => this.round(b.at))];
    for (const at of about) { this.stops(step, arena, at); }
    // Of several heights, where its edges are sheer.
    const { brinks, throws, storeyed: { ground } = {} } = arena, sheer = ground?.fine ? ground : undefined;
    if (sheer) { HallSheer.stops(step, arena, sheer); }
    if (arena.storeyed) { this.shut(step, arena); }
    const flies = sheer ? HallSheer.flies(arena, arena.lies ?? arena.pointed) : brinks ? this.past(arena, brinks)
      : arena.storeyed?.solids?.wet ? arena.bolt : (arena.water || about.length) && arena.step;
    return { ...this.measured(arena), step: Runs.of(step), ...flies && { flies }, ...brinks && { brinks },
      ...throws && { throws }, ...sheer && { ground: sheer }, start: arena.start.at,
      doors: (arena.spawns ?? []).map(s => s.at), indoors: true };
  }
  // What nobody can come to from where they begin is as good as a wall: nothing stands there, and nobody comes by it.
  private static shut(step: Uint8Array,
    { wide, tall, fine, start: { at: [x, y] } }: Measured & Pick<Arena, 'start'>): void {
    const across = wide * fine, come = new Uint8Array(step.length);
    const left = [Math.floor(y * fine) * across + Math.floor(x * fine)];
    for (let at = left.pop(); at !== undefined; at = left.pop()) {
      if (come[at] || step[at]) { continue; }
      come[at] = 1;
      const i = at % across;
      if (i) { left.push(at - 1); }
      if (i + 1 < across) { left.push(at + 1); }
      if (at >= across) { left.push(at - across); }
      if (at + across < across * tall * fine) { left.push(at + across); }
    }
    for (const [at, had] of come.entries()) { if (!had) { step[at] = 1; } }
  }
  // Nothing is in the way of a bolt past an edge.
  private static past({ wide, tall, fine, step }: Measured, brinks: NonNullable<Arena['brinks']>): readonly number[] {
    const grid = Runs.laid(step, wide * tall * fine ** 2);
    for (const { at: [x, y, w, h] } of brinks) {
      for (let j = y * fine; j < (y + h) * fine; j++) {
        grid.fill(0, (j * wide + x) * fine, (j * wide + x + w) * fine);
      }
    }
    return Runs.of(grid);
  }
  // In a place that is walked, whoever stands there is gone round, and so is whatever is loose: none of it is moved by
  // a fight yet. Its stairs are shut, for a fight is had on one floor.
  private static about({ loose = [], people = [], stands = [], spawns = [] }: Stands): Point[][] {
    const { round } = ArenaGround, things = loose.map(l => ArenaThings.of(l));
    const met = stands.filter(s => people.some(p => p.stand === s.id)).map(s => this.ring(s.at, round));
    const steps = spawns.flatMap(({ steps: to }) => to ? [to.at] : []);
    return [...met, ...things.flatMap(t => ArenaThings.feet(t).map(at => this.ring(at, t.round))),
      ...steps.map(at => this.round(at))];
  }
  private static round([x, y, w, h]: Box): Point[] { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  private static ring([x, y]: Point, out: number): Point[] {
    return Array.from({ length: 8 }, (_, i): Point => [x + out * Math.cos(i * Math.PI / 4),
      y + out * Math.sin(i * Math.PI / 4)]);
  }
  // What the rules are told of one, and no more.
  static floor({ start, doors, indoors, throws, flies, brinks, ground, ...room }: Room): Floor {
    return { ...this.measured(room), start, doors, ...indoors && { indoors }, ...flies && { flies },
      ...throws && { throws }, ...brinks && { brinks }, ...ground && { ground } };
  }
  private static measured({ wide, tall, fine, step }: Measured): Measured {
    return { wide, tall, fine, step };
  }
  static ground(floor: Floor): ArenaGround & Ground {
    const { wide, tall, fine, flies, brinks, ground: sheer } = floor, size = [wide, tall] as const;
    const ground = new ArenaGround(floor);
    if (!flies) { return Object.assign(ground, { size }); }
    if (sheer) { return HallSheer.ground(Object.assign(ground, { size }), { wide, tall, fine, step: flies }, sheer); }
    const dry = new ArenaGround({ ...floor, step: flies });
    return Object.assign(ground, { size, treads: ground.clear.bind(ground), clear: dry.clear.bind(dry),
      ...brinks && { deep: this.deep.bind(this, brinks) } });
  }
  private static deep(brinks: NonNullable<Arena['brinks']>, [x, y]: Place): number | undefined {
    return brinks.find(({ at: [l, t, w, h] }) => x >= l && y >= t && x < l + w && y < t + h)?.deep;
  }
  // All within a line stops whoever would step there.
  private static stops(step: Uint8Array, { wide, tall, fine }: Measured, line: readonly Point[]): void {
    for (let j = 0; j < tall * fine; j++) {
      const y = (j + 0.5) / fine, cuts: number[] = [];
      for (const [i, [ax, ay]] of line.entries()) {
        const [bx, by] = line.at(i - 1)!;
        if (ay > y !== by > y) { cuts.push((bx - ax) * (y - ay) / (by - ay) + ax); }
      }
      cuts.sort((a, b) => a - b);
      for (let n = 0; n + 1 < cuts.length; n += 2) {
        step.fill(1, j * wide * fine + Math.round(cuts[n]! * fine), j * wide * fine + Math.round(cuts[n + 1]! * fine));
      }
    }
  }
  static arena(): Arena {
    const { fine, size: [wide, tall], start, high } = this;
    return { key: 'one', kind: 'plain-hall', name: 'The practice hall', asks: 'Walk, and shoot.',
      box: [0, 0, wide, tall],
      picture: { units: [64], tile: 512, over: 0 }, start: { at: start }, wide, tall, fine, step: this.step(),
      pointed: this.walls.map((at, i) => ({ name: `wall-${i}`, what: 'thing', kind: 'wall', at, high,
        outline: this.stands(at) }) satisfies Pointed) };
  }
  // A wall as it is seen: its foot, and its height up the page.
  private static stands([x, y, w, h]: Box): Point[] {
    return [[x, y - this.high], [x + w, y - this.high], [x + w, y + h], [x, y + h]];
  }
  private static step(): number[] {
    const { fine, size: [wide, tall] } = this, grid = new Uint8Array(wide * tall * fine * fine);
    for (const [x, y, w, h] of this.walls) {
      for (let j = y * fine; j < (y + h) * fine; j++) { grid.fill(1, (j * wide + x) * fine,
        (j * wide + x + w) * fine); }
    }
    return Runs.of(grid);
  }
}
