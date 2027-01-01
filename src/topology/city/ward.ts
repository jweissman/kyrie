import type { Point, Side, Structure, StructureFinish, StructureFixture, StructureForm,
  StructureMark, StructureMass, StructureRoom,
  StructureSpan, StructureThing, StructureWay } from 'kyr-cartographer';
import { Squares, type Rect } from './squares';
import { WardEdges } from './ward-edges';

type Look = Partial<Omit<StructureMass, 'id' | 'outline' | 'from' | 'to'>>;
interface Level { name: string; id: string; floored: Rect[]; open: Rect[] }

// laid: what its floors are laid in, each by its number: one that is not told is of its own stone's flags. from: the
// lowest that has low walls, which stand only where there is a drop (WardEdges); wood: those that have rails.
export interface WardDress { laid?: Readonly<Record<number, StructureFinish>>; from?: number; wood?: readonly number[] }

// A piece of a town on the grid, built upward (OR-14312): floors one over another, all on the same squares, each of
// them streets or walks or water; what is built between those and is gone into by nobody; and the stone that carries a
// walk over what is under it. Each floor is a room for every piece of it that hangs together.
export class Ward {
  // How many squares there are from one floor to the next.
  static readonly storey = 4;
  // How high the wall is that is looked over from a walk, a roof or a quay. A street has none: the houses are its
  // walls, and where there are none it goes to the edge of the water's drop.
  private static readonly parapet = 0.9;
  private readonly levels = new Map<number, Level>();
  private readonly masses: StructureMass[] = [];
  private readonly spans: StructureSpan[] = [];
  private readonly marks: StructureMark[] = [];
  private readonly stairs: { id: string; upper: number; at: Rect; down: Side }[] = [];
  private readonly ends: { floor: number; at: Rect; id?: string }[] = [];
  private readonly things: { kind: StructureThing; floor: number; at: Rect; facing: Side }[] = [];
  // dress: of a ward whose floors are not all alike (WardDress). With none, every floor is of setts, and has a low wall
  // about all of it.
  constructor(private readonly size: Point, private readonly dress?: WardDress) {}
  // A floor: what it is called, where it is gone on, and where it is open to what is under it.
  level(floor: number, [id, name]: readonly [string, string], floored: readonly Rect[],
    open: readonly Rect[] = []): this {
    // Several wards that stand side by side are one floor of one record.
    const had = this.levels.get(floor);
    this.levels.set(floor, { id: had?.id ?? id, name: had?.name ?? name, floored: [...had?.floored ?? [], ...floored],
      open: [...had?.open ?? [], ...open] });
    return this;
  }
  // What is built, from the floor that it stands on to that which its roof is level with.
  mass([x, y, w, h]: Rect, [from, to]: readonly [number, number], look: Look = {}): this {
    this.masses.push({ id: `mass_${this.masses.length + 1}`, outline: Ward.box([x, y, w, h]), from: from * Ward.storey,
      to: to * Ward.storey, roof: 'flat', stuff: 'stone', ...look });
    return this;
  }
  // Something made that is no building, between two floors, or so many parts of one; carries: the floor that it is of.
  form(form: StructureForm, at: Rect, up: readonly [number, number], carries?: number): this {
    return this.mass(at, up, { form, ...carries !== undefined && { carries } });
  }
  span(floor: number, [from, to]: readonly [Point, Point], wide: number): this {
    this.spans.push({ from, to, wide, floor, foot: Ward.storey - 2.2, rise: 1.3, over: 0.9,
      ...!this.dress && { parapet: Ward.parapet }, ends: 0.6 });
    return this;
  }
  mark(floor: number, at: Rect, mark: Omit<StructureMark, 'at' | 'floor'>): this {
    this.marks.push({ at: Ward.box(at), ...mark, ...floor && { floor } });
    return this;
  }
  shape(floor: number, at: readonly Point[], mark: Omit<StructureMark, 'at' | 'floor'>): this {
    this.marks.push({ at, ...mark, ...floor && { floor } });
    return this;
  }
  // A stair from a floor to that under it, on the same squares of both, and the side that it goes down to.
  stair(id: string, upper: number, at: Rect, down: Side): this { this.stairs.push({ id, upper, at,
    down }); return this; }
  // Where a street or a walk goes on out of it, at its edge; id: what the way is called, where a place is joined to it.
  end(floor: number, at: Rect, id?: string): this { this.ends.push({ floor, at, id }); return this; }
  thing(kind: StructureThing, floor: number, [x, y, w = 1, h = 1]: readonly [number, number, number?, number?],
    facing: Side = 1): this {
    this.things.push({ kind, floor, at: [x, y, w, h], facing });
    return this;
  }
  static box([x, y, w, h]: Rect): Point[] { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  // As one record. look: what the whole of it is made in.
  record({ id, principle, theme, land }: Pick<Structure, 'id' | 'principle' | 'theme' | 'land'>): Structure {
    const { size, spans, marks } = this, rooms = [...this.levels].flatMap(([floor, level]) => this.rooms(floor,
      level));
    return { id, kind: 'ward', principle, land, theme, made: 'built', size, wall: 1.6, thick: 0.6, foot: 1,
      storeys: [...this.levels.keys()].sort((a, b) => a - b).map(floor => ({ floor, up: floor * Ward.storey })),
      rooms: rooms.map(r => r.room), ways: this.ways(rooms), masses: [...this.masses, ...this.edges()], spans, marks,
        fixtures: this.fixtures(rooms) };
  }
  private rooms(floor: number, { id, name, floored, open }: Level): { room: StructureRoom; on: Squares }[] {
    // What is built and goes up past a floor is not walked on there.
    const up = floor * Ward.storey, through = this.masses.filter(m => !m.form && m.from <= up
      && m.to > up).map(({ outline }): Rect => {
      const [[x, y], , [r, b]] = outline as [Point, Point, Point];
      return [x, y, r - x, b - y];
    });
    // And nothing is gone on in the last square about it all, which is where its ends go out through.
    const { size, size: [wide, tall] } = this;
    const not = [...through, [0, 0, wide, 1], [0, tall - 1, wide, 1], [0, 0, 1, tall], [wide - 1, 0, 1, tall]] as const;
    const walked = new Squares(size, floored).less(not), drops = new Squares(size, open).less([...floored, ...not]);
    const all = new Squares(size, [...floored, ...open]).less(not),
      finish = this.dress ? this.dress.laid?.[floor] : 'setts';
    return all.pieces().map((on, i) => {
      const { outline, within } = on.lines();
      const wells = drops.pieces().map(d => d.lines().outline).filter(([at]) => on.has(...Ward.near(at!)));
      const piers = within.filter(([at]) => through.some(r => Ward.in(r, Ward.near(at!))));
      const voids = within.filter(line => !piers.includes(line));
      return { on: walked, room: { id: i ? `${id}_${i + 1}` : id, name, was: 'plain', ...floor && { floor }, outline,
        sky: true,
        ...piers.length && { piers }, ...wells.length + voids.length && { wells: [...wells, ...voids] },
        wall: floor && !this.dress ? Ward.parapet : 0, ...finish && { finish } } };
    });
  }
  // The low walls of a floor, where there is a drop past it.
  private edges(): StructureMass[] {
    const { size, masses, stairs, dress } = this;
    return !dress ? [] : [...this.levels].flatMap(([floor,
      { floored }]) => floor < (dress.from ?? 0) ? [] : WardEdges.of(
      { size, floored, up: floor * Ward.storey, masses, stairs: stairs.filter(s => s.upper === floor).map(s => s.at),
        wood: dress.wood?.includes(floor) ? floor : undefined }))
      .map((m, i) => ({ id: `edge_${i + 1}`, ...m }));
  }
  private static near([x, y]: Point): [number, number] { return [Math.floor(x), Math.floor(y)]; }
  private static in([x, y, w, h]: Rect, [u, v]: Point): boolean { return u >= x && v >= y && u < x + w && v < y + h; }
  // Which room of a floor a square is in.
  private room(rooms: readonly { room: StructureRoom }[], floor: number, [x, y]: Point): string {
    const all = rooms.filter(({ room }) => (room.floor ?? 0) === floor);
    const own = all.find(({ room: { outline } }) => Ward.holds(outline, [x + 0.5, y + 0.5]));
    if (!own) { throw new Error(`nothing is walked on floor ${floor} at ${x} ${y}`); }
    return own.room.id;
  }
  private static holds(line: readonly Point[], [x, y]: Point): boolean {
    return line.reduce((inside, [ax, ay], i) => {
      const [bx, by] = line[(i + 1) % line.length]!;
      return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !inside : inside;
    }, false);
  }
  private ways(rooms: readonly { room: StructureRoom }[]): StructureWay[] {
    const { stairs, ends, size: [wide, tall] } = this;
    return [...stairs.map(({ id, upper, at, down }): StructureWay => {
      const mouth = Ward.box(at);
      return { id, name: 'the stair', a: this.room(rooms, upper, [at[0], at[1]]), b: this.room(rooms, upper - 1,
        [at[0], at[1]]), kind: 'steps', down,
        mouth: [mouth, mouth] };
    }), ...ends.map(({ floor, at: [x, y, w, h], id }, i): StructureWay => {
      // It goes out through the wall about the floor, from a little within.
      const at: Rect = [x <= 1 ? 0 : x, y <= 1 ? 0 : y, x <= 1 ? w + 1 : x + w >= wide - 1 ? wide - x : w, y <= 1
        ? h + 1 : y + h >= tall - 1 ? tall - y : h];
      return { id: id ?? `end_${i + 1}`, name: 'the way on', a: this.room(rooms, floor, [x, y]), kind: 'passage',
        mouth: [Ward.box(at)], dark: true };
    })];
  }
  private fixtures(rooms: readonly { room: StructureRoom }[]): StructureFixture[] {
    return this.things.map(({ kind, floor, at, facing }) =>
      ({ kind, room: this.room(rooms, floor, Ward.near([at[0], at[1]])), at, facing }));
  }
}
