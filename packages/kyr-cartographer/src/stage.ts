import type { Chance } from './chance';
import { Ground } from './ground';
import type { Box, FixtureKind, PlanFixture, PlanRoom, Point, Side } from './plan-types';
import { PlanSolids } from './plan-solids';
import { PlanWalls } from './plan-walls';
import type { Why } from './pointing';
import type { Piece } from './use-book';
import type { StructureThing } from './structure-types';

// How far a thing stands from the room's head, and how far across; how much of each it takes; and the side it faces,
// as the room is seen from its head: 1 down the room, 3 to its head, 0 and 2 to its sides.
interface Spot { across: number; down: number; wide: number; deep: number; facing: Side }

// One room being furnished: what is on its floor already, and what may still stand there. Things are set from the head
// of the room down, evenly to both sides of its middle; none before a door, and none so that a door cannot be come to
// from another.
export class Stage {
  private readonly water: Box[] = [];
  private readonly held = new Set<number>();
  // Where nothing stands but what one sits on: about a table; and the straight way between two doors that face.
  private readonly ring = new Set<number>();
  private readonly aisle = new Set<number>();
  private readonly line: readonly Point[];
  private readonly own: ReadonlySet<number>;
  // How far across the room is, and how far down from its head.
  readonly wide: number;
  readonly long: number;
  // How much of a square whoever stands in it leaves free on each side.
  private static readonly about = 0.2;
  private why: Why = { by: 'use' };
  readonly fixtures: PlanFixture[] = [];
  constructor(private readonly ground: Ground, private readonly room: PlanRoom,
    private readonly doors: readonly number[], private readonly chance: Chance) {
    const [, , w, h] = room.at;
    this.own = new Set(room.squares);
    this.line = PlanWalls.line(room);
    [this.wide, this.long] = room.head % 2 ? [w, h] : [h, w];
    for (const s of doors) { this.held.add(s); for (const d of Ground.sides) { this.held.add(ground.next(s, d)); } }
    for (const s of doors) { for (const t of doors) { this.straight(s, t); } }
  }
  // The straight way from a door to one that faces it, kept clear of what is only put where there is room.
  private straight(from: number, to: number): void {
    const { ground } = this, side = ground.x(from) === ground.x(to) ? 1 : 0;
    if (from >= to || (!side && ground.y(from) !== ground.y(to))) { return; }
    for (let s = from; s !== to; s = ground.next(s, side)) { this.aisle.add(s); }
  }
  hold(squares: readonly number[]): void { for (const s of squares) { this.held.add(s); } }
  // Set wherever there is a place for it: what the world has there, which is drawn whatever is not.
  stand(id: string, kind: FixtureKind): void {
    const free = this.room.squares.filter(s => !this.doors.includes(s));
    const whole = free.filter(s => PlanSolids.fits(this.line, { kind, ...this.lies(s) }));
    const out = whole.filter(s => !this.held.has(s)), by = out.filter(s => this.wall(s) !== undefined);
    const from = [by, out, whole, free].find(some => some.length) ?? this.room.squares;
    const square = this.chance.pick(`${this.room.id} ${id}`, from);
    this.held.add(square);
    this.fixtures.push({ kind, room: this.room.id, ...this.lies(square), of: id, why: { by: 'world' } });
  }
  private lies(s: number): Pick<PlanFixture, 'at' | 'facing'> {
    return { at: [this.ground.x(s), this.ground.y(s), 1, 1], facing: Ground.back(this.wall(s) ?? 3) };
  }
  // by: whether it is there for what the room is used for, or for its age.
  set(piece: Piece, by: 'use' | 'age' = 'use'): void {
    const first = this.fixtures.length;
    this.why = { by, how: piece.how };
    this.place(piece);
    if (piece.prop || piece.laid) {
      for (const f of this.fixtures.slice(first)) {
        if (piece.prop) { f.prop = piece.prop; }
        if (piece.laid) { f.laid = piece.laid; }
      }
    }
  }
  private place(piece: Piece): void {
    if (piece.odds !== undefined && this.chance.of(`${this.room.id} ${piece.kind} ${piece.how}`) >= piece.odds) { return; }
    if (piece.how === 'walls' || piece.how === 'strewn') { this.about(piece); return; }
    if (piece.clear) { this.alone(piece); return; }
    if (piece.how !== 'head' && piece.how !== 'before' && piece.how !== 'flank') {
      for (const pair of this.spots(piece)) { this.pair(piece.kind, pair); }
      return;
    }
    // Where the wall bends at the head there may be no room for it but a little way down.
    for (let off = 0; off < 3; off++) {
      const [pair] = this.spots(piece);
      if (this.pair(piece.kind, pair!.map(s => ({ ...s, down: s.down + off })))) { return; }
    }
  }
  // Keep the banks apart from the crossing. Nothing may stand in the water or on the boards.
  channel(down: number, deep: number, bank: number): boolean {
    const strip = this.local([0, down, this.wide, deep]);
    const water = [0, this.wide - bank].map(x => this.local([x, down, bank, deep]));
    if (!this.empty(strip) || !this.passes(water)) { return false; }
    for (const side of water) { this.water.push(side); }
    this.why = { by: 'record' };
    this.put('handrail', this.local([bank - 1, down, 1, deep]), this.turned(0));
    this.put('handrail', this.local([this.wide - bank, down, 1, deep]), this.turned(2));
    this.hold(this.squares(strip));
    this.keep([bank, down - 1, this.wide - bank * 2, deep + 2]);
    return true;
  }
  // A group grows from its first plant. Where there is no room, leave the whole group out.
  plant(kind: StructureThing, x: number, y: number, size = 1): boolean {
    this.why = { by: 'record' };
    const spot: Spot = { across: x, down: y, wide: size, deep: size, facing: 1 };
    return this.spare(kind, this.box(spot)) && this.pair(kind, [spot]);
  }
  // A bay of a form takes the same tests for walls, stairs and passage as the furniture.
  bay(kind: 'pillar' | 'candlestand', a: Point, b: Point): void {
    this.why = { by: 'record' };
    this.pair(kind, [a, b].map(([across, down]) => ({ across, down, wide: 1, deep: 1, facing: 1 })));
  }
  keep(box: Box): void { this.hold(this.squares(this.local(box))); }
  // Both of a pair, or neither: one alone looks a mistake.
  private pair(kind: StructureThing, pair: readonly Spot[]): boolean {
    const boxes = pair.map(spot => ({ at: this.box(spot), facing: this.turned(spot.facing) }));
    if (!boxes.every(b => this.fits(kind, b)) || !this.passes(boxes.map(b => b.at))) { return false; }
    for (const b of boxes) { this.put(kind, b.at, b.facing); }
    return true;
  }
  // What one goes about, as long as there is room for and no longer, with floor on every side of it.
  private alone(piece: Piece): void {
    for (let along = piece.along ?? 1; along > 0; along--) {
      const [[spot] = []] = this.spots({ ...piece, along }), at = this.box(spot!), facing = this.turned(spot!.facing);
      const full = new Set(this.fixtures.flatMap(f => this.squares(f.at)));
      const about = this.squares([at[0] - 1, at[1] - 1, at[2] + 2, at[3] + 2]);
      if (this.fits(piece.kind, { at, facing }) && about.every(s => this.own.has(s) && !full.has(s))
        && this.passes([at])) {
        this.put(piece.kind, at, facing);
        for (const s of about) { this.ring.add(s); }
        return;
      }
    }
  }
  private put(kind: StructureThing, at: Box, facing: Side): void {
    this.hold(this.squares(at));
    this.fixtures.push({ kind, room: this.room.id, at, facing, why: this.why });
  }
  private spots({ how, across = 1, along = 1 }: Piece): Spot[][] {
    const { wide, long } = this, even = across + (wide - across) % 2, mid = (wide - even) / 2;
    if (how === 'head') { return [[{ across: mid, down: 0, wide: even, deep: along, facing: 1 }]]; }
    if (how === 'before') { return [[{ across: mid, down: 1, wide: even, deep: along, facing: 1 }]]; }
    if (how === 'flank') {
      return [[mid - 1, mid + even].map((a): Spot => ({ across: a, down: 1, wide: 1, deep: 1, facing: 1 }))];
    }
    if (how === 'middle') {
      const deep = Math.min(along + (long - along) % 2, long - 2);
      return [[{ across: mid, down: (long - deep) / 2, wide: even, deep, facing: 1 }]];
    }
    if (how === 'corners') {
      return [0, long - 1].map(down => [0, wide - 1].map((a): Spot =>
        ({ across: a, down, wide: 1, deep: 1, facing: 1 })));
    }
    if (how === 'pews') { return this.pews(across, along); }
    // Two rows: against the walls, turned to the middle; or, where it is wide enough, a square off them, turned to the
    // head.
    const rows = how === 'rows', [w, d] = rows ? [across, along] : [along, across], first = rows && wide > 6 ? 1 : 0;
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
  // Two rows with a way between them up the middle of the room, turned to its head: from a third of it down, to where
  // one comes in.
  private pews(across: number, along: number): Spot[][] {
    const { wide, long } = this, mid = Math.floor(wide / 2), step = along + 1;
    const from = Math.ceil(long * 0.36), out: Spot[][] = [];
    if (mid - across < 1) { return out; }
    for (let down = from; down + along < long - 1; down += step) {
      out.push([mid - across, mid + wide % 2].map((a): Spot =>
        ({ across: a, down, wide: across, deep: along, facing: 3 })));
    }
    return out;
  }
  // One thing after another, here and there.
  private about({ kind, how, across = 1, along = 1, n = 1, clear }: Piece): void {
    for (let i = 0; i < n; i++) {
      const spots = this.room.squares.flatMap(s => this.lying(s, how === 'walls', [across, along]))
        .filter(b => this.empty(b.at) && this.spare(kind, b.at));
      const near = kind === 'stool' || kind === 'chair'
        ? spots.filter(b => this.ring.has(this.ground.square(b.at[0], b.at[1]))) : [];
      const close = kind === 'chair' ? near.filter(b => this.towardTable(b.at) !== undefined) : [];
      const order = (close.length ? close : near.length ? near : spots).map(b => ({ b, by: this.chance.of(`${this.room.id} ${kind} ${i} ${this.ground.told(this.ground.square(b.at[0], b.at[1]))} ${b.facing}`) }))
        .sort((p, q) => p.by - q.by);
      const free = order.find(({ b }) => PlanSolids.fits(this.line, { kind, ...b })
        && (!clear || this.empty(this.front(b.at, b.facing))) && this.passes([b.at]));
      if (free) {
        const { at, facing } = free.b;
        const to = kind === 'chair' ? this.towardTable(at) : undefined;
        this.put(kind, at, to ?? facing);
        if (clear) { this.hold(this.squares(this.front(at, facing))); }
      }
    }
  }
  // Leave a strip for customers along the counter, including when later pieces are put against the wall.
  private front([x, y, w, h]: Box, side: Side): Box {
    if (side % 2) { return [x, side === 1 ? y + h : y - 1, w, 1]; }
    return [side === 0 ? x + w : x - 1, y, 1, h];
  }
  private towardTable([x, y]: Box): Side | undefined {
    const table = this.fixtures.find(f => f.kind === 'table' || f.kind === 'writingdesk');
    if (!table) { return undefined; }
    const [a, b, w, h] = table.at;
    const dx = Math.max(a, Math.min(a + w, x + 0.5)) - x - 0.5;
    const dy = Math.max(b, Math.min(b + h, y + 0.5)) - y - 0.5;
    if (dx && dy) { return undefined; }
    return Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 1 : 3;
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
  private fits(kind: StructureThing, thing: Pick<PlanFixture, 'at' | 'facing'>): boolean {
    return this.empty(thing.at) && PlanSolids.fits(this.line, { kind, ...thing });
  }
  private empty(at: Box): boolean { return this.squares(at).every(s => this.own.has(s) && !this.held.has(s)); }
  // Whether what is only put here and there may stand on some squares: not on the way through, nor about a table.
  private spare(kind: StructureThing, at: Box): boolean {
    return this.squares(at).every(s => !this.aisle.has(s) && (kind === 'stool' || kind === 'chair' || !this.ring.has(s)));
  }
  // Whether every door can still be come to from every other, and most of the floor is still floor.
  private passes(more: readonly Box[]): boolean {
    const all = [...this.water, ...this.fixtures.map(f => f.at), ...more];
    return new Set(all.flatMap(at => this.squares(at))).size <= this.own.size * 0.45
      && Stage.crossed({ doors: this.doors, own: this.own, ground: this.ground }, all);
  }
  // What is left standing, once whoever has to walk there can go from each door to every other.
  opened(): PlanFixture[] { return Stage.opened(this.room, this.doors, this.ground, this.fixtures); }
  // The same of any room: whatever shuts one of its doors is carried off, the least of it that will do, and never what
  // is the world's.
  static opened(room: PlanRoom, doors: readonly number[], ground: Ground,
    things: readonly PlanFixture[]): PlanFixture[] {
    const own = this.walked(room, doors, ground);
    let left = [...things];
    while (!this.crossed({ doors, own, ground }, left.map(f => f.at))) {
      const mine = left.filter(f => f.of === undefined), now = left;
      const gone = mine.findLast(f => this.crossed({ doors, own, ground }, now.filter(g => g !== f).map(g => g.at)))
        ?? mine.at(-1);
      if (!gone) { break; }
      left = left.filter(f => f !== gone);
    }
    // Lights stand on both sides of an altar, or on neither.
    const lights = left.filter(f => f.kind === 'brazier' && f.of === undefined);
    return left.length < things.length && lights.length === 1 && left.some(f => f.kind === 'altar')
      ? left.filter(f => f !== lights[0]) : left;
  }
  // The squares of a room that a body has room on: where its wall bends across a square, or comes far into it, nobody
  // goes by there, however much of its floor is seen. All of them, where its doors are not joined by those alone.
  private static walked(room: PlanRoom, doors: readonly number[], ground: Ground): ReadonlySet<number> {
    const line = PlanWalls.line(room), all = new Set(room.squares), { about } = this;
    const own = new Set(room.squares.filter(s => doors.includes(s)
      || PlanSolids.clear(line, [ground.x(s) + about, ground.y(s) + about, 1 - 2 * about, 1 - 2 * about]) >= 0));
    return this.crossed({ doors, own, ground }, []) ? own : all;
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
  private box({ across, down, wide, deep }: Spot): Box { return this.local([across, down, wide, deep]); }
  // From how the room is seen from its head to how the plan is.
  local([across, down, wide, deep]: Box): Box {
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
