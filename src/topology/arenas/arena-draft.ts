import { Chance, type Box, type Point, type Prop, type Side, type Structure, type StructureFixture,
  type StructureMark, type StructureCut, type StructureLaid, type StructureRoom, type StructureSpan, type StructureThing, type StructureWay } from 'kyr-cartographer';
import { ArenaLinks } from './arena-links';
import type { Arena, Crystal, Phase, Pool, Roost, Spawn } from './arena-types';

type Line = readonly Point[];
type Look = Pick<Structure, 'theme' | 'land'> & Partial<Pick<Structure,
  'wall' | 'thick' | 'foot' | 'piers' | 'monoliths' | 'worn' | 'made' | 'trees' | 'views' | 'storeys'>>;
type Span = Omit<StructureSpan, 'from' | 'to'>;
type Mark = Pick<StructureMark, 'lies' | 'tone' | 'line' | 'wide' | 'through'>;

// An arena as it is put together: the ground of it, what stands on that and lies on it, and the ways that foes come in.
export class ArenaDraft {
  readonly chance: Chance;
  readonly rooms: StructureRoom[] = [];
  readonly spawns: Spawn[] = [];
  private readonly crystals: Crystal[] = [];
  private readonly phases: Phase[] = [];
  private readonly water: Pool[] = [];
  private readonly roosts: Roost[] = [];
  private readonly piers = new Map<string, Line[]>();
  private readonly ways: StructureWay[] = [];
  private readonly marks: StructureMark[] = [];
  private readonly fixtures: StructureFixture[] = [];
  private readonly spans: StructureSpan[] = [];
  static readonly toward = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  constructor(private readonly key: string, private readonly size: Point) { this.chance = new Chance(key); }
  static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  // So far off a middle, at a turn round it.
  static on([x, y]: Point, far: number, turn: number): Point {
    return [x + far * Math.cos(turn), y + far * Math.sin(turn)];
  }
  // To a hundredth of a square, which is as fine as a record is written.
  static near([x, y]: Point): Point { return [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; }
  // A box with its corners taken off.
  static cut([x, y, w, h]: readonly [number, number, number, number], c: number): Point[] {
    const [r, b] = [x + w, y + h];
    return [[x + c, y], [r - c, y], [r, y + c], [r, b - c], [r - c, b], [x + c, b], [x, b - c], [x, y + c]];
  }
  // So many points evenly round a middle, as far off it across as the first of far and down as the second.
  static round([x, y]: Point, [far, down]: Point, n = 32, turn = 0): Point[] {
    return Array.from({ length: n }, (_, i): Point => {
      const t = (i + turn) * 2 * Math.PI / n;
      return [Math.round((x + far * Math.cos(t)) * 100) / 100, Math.round((y + down * Math.sin(t)) * 100) / 100];
    });
  }
  // A stretch of a ring between two turns of it, of one all the way round.
  static arc(middle: Point, [near, far]: Point, [from, to]: Point): Point[] {
    const n = Math.max(4, Math.ceil(Math.abs(to - from) * far * 3));
    const turns = Array.from({ length: n + 1 }, (_, i) => (from + (to - from) * i / n) * 2 * Math.PI);
    return [...turns.map(t => this.near(this.on(middle, far, t))),
      ...turns.reverse().map(t => this.near(this.on(middle, near, t)))];
  }
  room(id: string, outline: Line, more: Partial<StructureRoom> = {}): this {
    this.rooms.push({ id, name: `the ${id.replaceAll('_', ' ')}`, was: 'plain', outline, ...more });
    return this;
  }
  // Something made as the walls are, standing on the floor of a room.
  pier(...lines: readonly Line[]): this { return this.pierIn(this.rooms[0]!.id, ...lines); }
  pierIn(room: string, ...lines: readonly Line[]): this {
    this.piers.set(room, [...this.piers.get(room) ?? [], ...lines]);
    return this;
  }
  // Lines about a box, each so far in from its edge, or out from it, so wide and of a tone of the stone.
  bands([l, t, w, h]: readonly [number, number, number, number], through: number,
    bands: readonly (readonly [inset: number, wide: number, tone: number])[]): this {
    for (const [inset, wide, tone] of bands) {
      const line = ArenaDraft.box(l + inset, t + inset, w - 2 * inset, h - 2 * inset);
      this.mark([...line, line[0]!], { lies: 'inlay', tone, line: true, wide, through });
    }
    return this;
  }
  // Rings about a middle, each so far off it, so wide and of a tone of the stone.
  rings(at: Point, through: number, rings: readonly (readonly [far: number, wide: number, tone: number])[],
    n = 128): this {
    for (const [far, wide, tone] of rings) {
      const ring = ArenaDraft.round(at, [far, far], n);
      this.mark([...ring, ring[0]!], { lies: 'inlay', tone, line: true, wide, through });
    }
    return this;
  }
  // The star of the kings: eight plain points, a ring at its heart and a circle about it, its points so far out.
  star(middle: Point, far: number): this {
    const by = far / 11.6;
    this.rings(middle, 0.4, ([[13.4, 0.9, 1], [12.4, 0.2, 2], [4.6, 0.5, 1]] as const)
      .map(([out, wide, tone]) => [out * by, wide * by, tone]));
    for (const at of ArenaDraft.points(middle, far)) { this.mark(at, { lies: 'inlay', tone: 1, through: 0.55 }); }
    return this;
  }
  // The eight points of such a star, each a stone with four corners.
  static points(middle: Point, far: number): Point[][] {
    return Array.from({ length: 8 }, (_, i) => {
      const [a, b] = [i / 8 * 2 * Math.PI, (i + 0.5) / 8 * 2 * Math.PI];
      const star = [[11.6, a], [5.4, b], [4.9, a], [5.4, 2 * a - b]] as const;
      return star.map(([out, turn]) => this.on(middle, out * far / 11.6, turn));
    });
  }
  mark(at: Line, mark: Mark): this { this.marks.push({ at, ...mark }); return this; }
  thing(kind: StructureThing, [x, y]: Point, { size: [w, h] = [1, 1], facing = 1, room = this.rooms[0]!.id, laid }: {
    size?: Point; facing?: Side; room?: string; laid?: StructureLaid } = {}): this {
    this.fixtures.push({ kind, room, at: [x, y, w, h], facing, ...laid && { laid } });
    return this;
  }
  // Something of a pattern of its own (PropPatterns), which its maker brings.
  prop(kind: StructureThing, prop: Prop, [x, y, w, h]: Box, facing: Side = 1): this {
    this.fixtures.push({ kind, room: this.rooms[0]!.id, at: [x, y, w, h], facing, prop });
    return this;
  }
  // Goods stood against a wall on that side of them, as many squares along it as are told, and up to three deep out
  // from it with no gap between.
  heap([x, y]: Point, along: number, side: Side): this {
    const [dx, dy] = [[-1, 0], [0, -1], [1, 0], [0, 1]][side] as [number, number];
    for (let i = 0; i < along; i++) {
      const own = this.chance.of(`heap ${x} ${y} ${i}`), deep = own < 0.3 ? 1 : own < 0.8 ? 2 : 3;
      for (let j = 0; j < deep; j++) {
        const kind = this.chance.of(`goods ${x} ${y} ${i} ${j}`);
        this.thing(kind < 0.45 ? 'crate' : kind < 0.8 ? 'barrel' : 'urn',
          [x + (dx ? dx * j : i), y + (dy ? dy * j : i)]);
      }
    }
    return this;
  }
  // A thing over every square of a pattern that is told row by row, in as few and as large boxes as will do.
  strewn(kind: StructureThing, rows: readonly (readonly boolean[])[], [left, top]: Point): this {
    const done = rows.map(row => row.map(on => !on));
    for (const [y, row] of done.entries()) {
      for (let x = 0; x < row.length; x++) {
        if (row[x]) { continue; }
        let [w, h] = [1, 1];
        while (row[x + w] === false) { w++; }
        while (done[y + h]?.slice(x, x + w).every(had => !had)) { h++; }
        for (let j = y; j < y + h; j++) { done[j]!.fill(true, x, x + w); }
        this.thing(kind, [left + x, top + y], { size: [w, h] });
      }
    }
    return this;
  }
  // A stone on its foot for a class, which is come to from a point of the floor.
  crystal(of: string, cut: StructureCut, at: Point, from: Point): this {
    const room = this.rooms[0]!.id, id = `crystal_${of}`, [x, y] = ArenaDraft.near(at);
    const [dx, dy] = [x - from[0], y - from[1]];
    const far = Math.hypot(dx, dy), facing = (Math.abs(dx) >= Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 1 : 3) as Side;
    this.fixtures.push({ kind: 'gem', id, room, at: [x - 0.5, y - 0.5, 1, 1], facing, cut });
    this.crystals.push({ name: `${room}/${id}`, of, cut, at: [x, y], reach: 0.44, facing,
      stand: ArenaDraft.near([x - dx / far * 1.4, y - dy / far * 1.4]) });
    return this;
  }
  // Birds come down there, and so many sleep there at first.
  roost(at: Point, reach: number, many = 0): this { this.roosts.push({ at, reach, many }); return this; }
  // An arch from the middle of one pier to that of another.
  span(from: Point, to: Point, how: Span): this { this.spans.push({ from, to, ...how }); return this; }
  // A phase of the moon in its ring, which whoever is about may walk over.
  phase(nth: number, at: Point, reach: number): this {
    this.phases.push({ name: `${this.rooms[0]!.id}/phase_${nth}`, nth, at: ArenaDraft.near(at), reach });
    return this.rings(at, 0.35, [[reach, 0.12, 2]]);
  }
  // A round pool within a rim, so far across with that; what is marked after it lies on its bed.
  pool(id: string, [x, y]: Point, across: number): this {
    const room = this.rooms[0]!.id;
    this.mark(ArenaDraft.bed([x, y], across), { lies: 'bed', through: 0.04 });
    this.fixtures.push({ kind: 'basin', id, room, at: [x - across / 2, y - across / 2, across, across], facing: 1 });
    this.water.push(ArenaDraft.still(`${room}/${id}`, [x, y], across));
    return this;
  }
  // The bed of such a pool, and the water in it.
  static bed(middle: Point, across: number): Point[] {
    const r = across / 2 - 0.55;
    return this.round(middle, [r, r], 96);
  }
  static still(name: string, [x, y]: Point, across: number): Pool {
    const r = across / 2 - 0.85, rim = 0.24, up = rim * 1.15, at = this.round([x, y], [r, r], 96);
    // The near side of the rim stands up before the water's edge.
    const seen = at.map(([a, b]): Point => ArenaDraft.near([a, b <= y - up / 2 ? b
      : Math.max(y - up / 2, y - up + Math.sqrt(Math.max(0, r * r - (a - x) ** 2)))]));
    return { name, at, seen, rim, deep: 0.3 };
  }
  // What stands about it where nobody goes, to be seen and no more.
  beyond(kind: StructureThing, [x, y]: Point, [w, h]: Point = [1, 1]): this {
    this.fixtures.push({ kind, at: [x, y, w, h], facing: 1 });
    return this;
  }
  way(id: string, [a, b]: readonly [string, string], ...mouth: readonly Line[]): this {
    this.ways.push({ id, name: `the way to the ${b.replaceAll('_', ' ')}`, a, b, kind: 'passage', mouth });
    return this;
  }
  // A way in for foes, through the wall at a point of it, on that side of the room: they stand just within it. deep:
  // how far it goes from there; one that goes no further than the wall is thick takes whoever comes as far into the
  // room.
  gate([x, y]: Point, side: Side, { wide = 3, room = this.rooms[0]!.id, deep = 2, id = `gate_${this.spawns.length + 1}` }:
  { wide?: number; room?: string; deep?: number; id?: string } = {}): this {
    const [dx, dy] = ArenaDraft.toward[side], half = wide / 2;
    const [l, r] = [Math.min(-dx, dx * deep), Math.max(-dx, dx * deep)];
    const [t, b] = [Math.min(-dy, dy * deep), Math.max(-dy, dy * deep)];
    const back = deep < 1 ? deep : 0, long = deep + back;
    const box = dx ? ArenaDraft.box(x + l, y - half, r - l, wide) : ArenaDraft.box(x - half, y + t, wide, b - t);
    this.ways.push({ id, name: 'a way in', a: room, kind: 'passage', mouth: [box], dark: true });
    this.spawns.push({ id, at: [x - dx * 1.5, y - dy * 1.5], facing: (side + 2) % 4 as Side,
      through: dx ? [Math.min(x - dx * back, x + dx * deep), y - half, long, wide]
        : [x - half, Math.min(y - dy * back, y + dy * deep), wide, long] });
    return this;
  }
  // An open way into the dark, so wide, which foes pour from in a row and nobody goes out by.
  mouth([x, y]: Point, side: Side, wide: number, room = this.rooms[0]!.id): this {
    const [dx, dy] = ArenaDraft.toward[side], half = wide / 2, id = `mouth_${this.ways.length + 1}`;
    this.ways.push({ id, name: 'a way into the dark', a: room, kind: 'passage', dark: true, mouth: [dx
      ? ArenaDraft.box(Math.min(x - dx, x + dx * 2), y - half, 3, wide)
      : ArenaDraft.box(x - half, Math.min(y - dy, y + dy * 2), wide, 3)] });
    for (const off of [-half + 1.2, 0, half - 1.2]) {
      this.spawns.push({ id: `${id}_${this.spawns.length + 1}`, facing: (side + 2) % 4 as Side,
        at: [x - dx * 1.5 + Math.abs(dy) * off, y - dy * 1.5 + Math.abs(dx) * off] });
    }
    return this;
  }
  // A stair down through the floor, gone onto from its one end toward the side told: whoever comes up by it stands
  // before it, with their back to it.
  stair([x, y, w, h]: Box, side: Side, { id = 'stair', room = this.rooms[0]!.id }: { id?: string; room?: string } = {}): this {
    this.ways.push({ id, name: 'the stair down', a: room, kind: 'steps', down: side, lit: true,
      mouth: [ArenaDraft.box(x, y, w, h)] });
    this.spawns.push(ArenaDraft.end(id, [x, y, w, h], side));
    return this;
  }
  // A stair from a room of the storey over this to one of this, on the same squares of both: down: the side it goes
  // down to. Who comes in by it here comes off its foot.
  steps(id: string, [over, under]: readonly [string, string], at: Box, down: Side): this {
    const mouth = ArenaDraft.box(...at);
    this.ways.push({ id, name: 'the stair up', a: over, b: under, kind: 'steps', down, mouth: [mouth, mouth] });
    this.spawns.push(ArenaDraft.end(id, at, (down + 2) % 4 as Side));
    return this;
  }
  // An end of a stair that goes off to a side, up or down: whoever comes by it stands clear of it, their back to it.
  static end(id: string, [x, y, w, h]: Box, side: Side): Spawn {
    const [dx, dy] = this.toward[side], [cx, cy] = [x + w / 2, y + h / 2], off = 0.8;
    return { id, at: this.near([cx - dx * (w / 2 + 1.2), cy - dy * (h / 2 + 1.2)]), facing: (side + 2) % 4 as Side,
      through: [x + Math.max(0, dx) * off, y + Math.max(0, dy) * off, w - Math.abs(dx) * off, h - Math.abs(dy) * off] };
  }
  // Where foes come up onto it out of what is about it, with no wall there: over its edge, going that way.
  landing([x, y]: Point, facing: Side): this {
    this.spawns.push({ id: `landing_${this.spawns.length + 1}`, at: [x, y], facing });
    return this;
  }
  // Out in the open one goes on by turning back to the edge that one came in over.
  private led(kind: string, spawn: Spawn): Spawn {
    const to = ArenaLinks.to(kind, spawn.id), { at: [x, y], through, ...own } = spawn;
    if (!to) { return { ...own, at: [x, y], ...through && { shut: 'barred' as const } }; }
    const [dx, dy] = ArenaDraft.toward[own.facing], w = dx ? 1 : 3, h = dx ? 3 : 1;
    const key = ArenaLinks.key(kind, spawn.id);
    if (key && through) { return { ...own, at: [x, y], through: ArenaDraft.before(through, own.facing), to, key }; }
    return { ...own, at: [x, y], through: through ?? [x - dx * 1.6 - w / 2, y - dy * 1.6 - h / 2, w, h], to };
  }
  // The floor before a way that is gone out by on that side, and the edge of the way itself: as far as a body comes.
  static upTo([x, y, w, h]: Box, side: Side): Box {
    const [dx, dy] = this.toward[side], deep = 1.2, over = 0.2;
    return dx ? [dx > 0 ? x + over - deep : x + w - over, y, deep, h]
      : [x, dy > 0 ? y + over - deep : y + h - over, w, deep];
  }
  // The last of the floor before a gate that is down, which is as near as one comes to going through it.
  private static before([x, y, w, h]: Box, facing: Side): Box {
    const [dx, dy] = this.toward[facing];
    return dx ? [dx > 0 ? x + w : x - 1, y, 1, h] : [x, dy > 0 ? y + h : y - 1, w, 1];
  }
  // Where a shut gate is in a wall that goes up and down the page, whose far side is seen as well: in the wall alone,
  // with its middle, where the bars hang, in the middle of that.
  private static within(line: Line, facing: Side): Line {
    if (facing % 2) { return line; }
    const [[l, t], , [r, b]] = line as [Point, Point, Point], out = facing ? 1 : -1, wall = out > 0 ? l + 1 : r - 1;
    return this.box(Math.min(wall - out * 0.05, wall + out * 0.6), t, 0.65, b - t);
  }
  // of: the arena whose ways its own are told among, where it is a part of another.
  done({ kind, name, asks, start, stops, of = kind }: Pick<Arena, 'kind' | 'name' | 'asks' | 'start' | 'stops'> & { of?: string },
    { made = 'built', ...look }: Look): Arena {
    const rooms = this.rooms.map((r): StructureRoom =>
      ({ ...r, ...this.piers.has(r.id) && { piers: this.piers.get(r.id)! } }));
    const { key, size, marks, fixtures } = this, spawns = this.spawns.map(s => this.led(of, s));
    // What leads nowhere has its gate down, and so has what is opened.
    const barred = new Map(spawns.filter(s => s.shut ?? s.key).map(s => [s.id, s.facing]));
    const ways = this.ways.map((w): StructureWay => barred.has(w.id) ? { ...w, kind: 'gate', state: 'barred',
      dark: undefined, mouth: w.mouth.map(line => ArenaDraft.within(line, barred.get(w.id)!)) } : w);
    const record = { id: kind, kind, principle: asks, made, size, ...look, rooms, ways, marks, fixtures,
      ...this.spans.length && { spans: this.spans } };
    return { key, kind, name, asks, start, spawns, record,
      ...this.crystals.length && { crystals: this.crystals },
      ...this.phases.length && { phases: this.phases },
      ...this.water.length && { water: this.water },
      ...this.roosts.length && { roosts: this.roosts },
      ...stops && { stops } };
  }
}
