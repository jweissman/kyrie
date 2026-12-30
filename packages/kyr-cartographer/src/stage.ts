import type { Chance } from './chance';
import { Ground } from './ground';
import type { Box, FixtureKind, PlanFixture, PlanRoom, Side } from './plan-types';
import type { Piece } from './room-uses';

// How far a thing stands from the room's head, and how far across; how much of each it takes; and the side it faces,
// as the room is seen from its head: 1 down the room, 3 to its head, 0 and 2 to its sides.
interface Spot { across: number; down: number; wide: number; deep: number; facing: Side }

// One room being furnished: what is on its floor already, and what may still stand there. Things are set from the head
// of the room down, evenly to both sides of its middle; none before a door, and none so that a door cannot be come to
// from another.
export class Stage {
  private readonly held = new Set<number>();
  private readonly own: ReadonlySet<number>;
  // How far across the room is, and how far down from its head.
  private readonly wide: number;
  private readonly long: number;
  readonly fixtures: PlanFixture[] = [];
  constructor(private readonly ground: Ground, private readonly room: PlanRoom,
    private readonly doors: readonly number[], private readonly chance: Chance) {
    const [, , w, h] = room.at;
    this.own = new Set(room.squares);
    [this.wide, this.long] = room.head % 2 ? [w, h] : [h, w];
    for (const s of doors) { this.held.add(s); for (const d of Ground.sides) { this.held.add(ground.next(s, d)); } }
  }
  hold(squares: readonly number[]): void { for (const s of squares) { this.held.add(s); } }
  // Set wherever there is a place for it: what the world has there, which is drawn whatever is not.
  stand(id: string, kind: FixtureKind): void {
    const free = this.room.squares.filter(s => !this.doors.includes(s)), clear = free.filter(s => !this.held.has(s));
    const by = clear.filter(s => this.wall(s) !== undefined), from = by.length ? by : clear.length ? clear : free;
    const square = this.chance.pick(`${this.room.id} ${id}`, from.length ? from : this.room.squares);
    this.held.add(square);
    this.fixtures.push({ kind, room: this.room.id, at: [this.ground.x(square), this.ground.y(square), 1, 1],
      facing: Ground.back(this.wall(square) ?? 3), of: id });
  }
  set(piece: Piece): void {
    if (piece.odds !== undefined && this.chance.of(`${this.room.id} ${piece.kind} ${piece.how}`) >= piece.odds) { return; }
    if (piece.how === 'walls' || piece.how === 'strewn') { this.about(piece); return; }
    for (const pair of this.spots(piece)) {
      // Both of a pair, or neither: one alone looks a mistake.
      const boxes = pair.map(spot => ({ at: this.box(spot), facing: this.turned(spot.facing) }));
      if (boxes.every(b => this.fits(b.at)) && this.passes(boxes.map(b => b.at))) {
        for (const b of boxes) { this.put(piece.kind, b.at, b.facing); }
      }
    }
  }
  private put(kind: FixtureKind, at: Box, facing: Side): void {
    this.hold(this.squares(at));
    this.fixtures.push({ kind, room: this.room.id, at, facing });
  }
  private spots({ how, across = 1, along = 1 }: Piece): Spot[][] {
    const { wide, long } = this, even = across + (wide - across) % 2, mid = (wide - even) / 2;
    if (how === 'head') { return [[{ across: mid, down: 0, wide: even, deep: along, facing: 1 }]]; }
    if (how === 'before') { return [[{ across: mid, down: 1, wide: even, deep: along, facing: 1 }]]; }
    if (how === 'middle') {
      const deep = Math.min(along + (long - along) % 2, long - 2);
      return [[{ across: mid, down: (long - deep) / 2, wide: even, deep, facing: 1 }]];
    }
    if (how === 'corners') {
      return [0, long - 1].map(down => [0, wide - 1].map((a): Spot =>
        ({ across: a, down, wide: 1, deep: 1, facing: 1 })));
    }
    // Two rows: against the walls, turned to the middle; or a square off them, turned to the head.
    const rows = how === 'rows', [w, d] = rows ? [across, along] : [along, across], first = rows ? 1 : 0;
    const out: Spot[][] = [];
    if (wide < 2 * (w + first) + 1) { return out; }
    const step = d + 1, n = Math.floor((long - 2 + 1) / step), start = Math.floor((long - (n * step - 1)) / 2);
    for (let i = 0; i < n; i++) {
      const at = { down: start + i * step, wide: w, deep: d };
      out.push([{ ...at, across: first, facing: rows ? 3 : 0 },
        { ...at, across: wide - w - first, facing: rows ? 3 : 2 }]);
    }
    return out;
  }
  // One thing after another, here and there.
  private about({ kind, how, across = 1, along = 1, n = 1 }: Piece): void {
    for (let i = 0; i < n; i++) {
      const spots = this.room.squares.flatMap(s => this.lying(s, how === 'walls', [across, along]))
        .filter(b => this.fits(b.at));
      const order = spots.map(b => ({ b, by: this.chance.of(`${this.room.id} ${kind} ${i} ${this.ground.told(this.ground.square(b.at[0], b.at[1]))} ${b.facing}`) }))
        .sort((p, q) => p.by - q.by);
      const free = order.find(({ b }) => this.passes([b.at]));
      if (free) { this.put(kind, free.b.at, free.b.facing); }
    }
  }
  // How a thing may lie from a square: with its back to a wall that is there, or any way about.
  private lying(square: number, walled: boolean, [across, along]: [number, number]): { at: Box; facing: Side }[] {
    const x = this.ground.x(square), y = this.ground.y(square);
    return Ground.sides.filter(d => !walled || !this.own.has(this.ground.next(square, Ground.back(d)))).map(facing => {
      const [w, h] = facing % 2 ? [across, along] : [along, across];
      return { facing, at: [facing === 2 ? x - w + 1 : x, facing === 3 ? y - h + 1 : y, w, h] as const };
    });
  }
  private wall(square: number): Side | undefined {
    return Ground.sides.find(d => !this.own.has(this.ground.next(square, d)));
  }
  private squares(at: Box): number[] { return this.ground.squares(at); }
  private fits(at: Box): boolean { return this.squares(at).every(s => this.own.has(s) && !this.held.has(s)); }
  // Whether every door can still be come to from every other, and most of the floor is still floor.
  private passes(more: readonly Box[]): boolean {
    const all = [...this.fixtures.map(f => f.at), ...more];
    return new Set(all.flatMap(at => this.squares(at))).size <= this.own.size * 0.45
      && Stage.crossed({ doors: this.doors, own: this.own, ground: this.ground }, all);
  }
  // Whether every door of a room can be come to from every other, about what stands in it.
  static crossed(room: { doors: readonly number[]; own: ReadonlySet<number>; ground: Ground },
    things: readonly Box[]): boolean {
    const { doors, own, ground } = room, full = new Set(things.flatMap(at => ground.squares(at)));
    const reached = new Set(doors.slice(0, 1));
    for (const s of reached) {
      for (const d of Ground.sides) {
        const n = ground.next(s, d);
        if (own.has(n) && !full.has(n)) { reached.add(n); }
      }
    }
    return doors.every(d => reached.has(d));
  }
  // From how the room is seen from its head to how the plan is.
  private box({ across, down, wide, deep }: Spot): Box {
    const [x, y, w, h] = this.room.at;
    switch (this.room.head) {
      case 3: return [x + across, y + down, wide, deep];
      case 1: return [x + w - across - wide, y + h - down - deep, wide, deep];
      case 2: return [x + down, y + h - across - wide, deep, wide];
      default: return [x + w - down - deep, y + across, deep, wide];
    }
  }
  private turned(facing: Side): Side { return (facing + this.room.head + 1) % 4 as Side; }
}
