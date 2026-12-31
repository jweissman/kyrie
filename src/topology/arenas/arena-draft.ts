import { Chance, type Point, type Side, type Structure, type StructureFixture, type StructureMark, type StructureRoom,
  type StructureThing, type StructureWay } from 'kyr-cartographer';
import type { Arena, Spawn } from './arena-types';

type Line = readonly Point[];
type Look = Pick<Structure, 'theme' | 'land'> & Partial<Pick<Structure,
  'wall' | 'thick' | 'foot' | 'piers' | 'monoliths' | 'worn' | 'made' | 'trees'>>;
type Mark = Pick<StructureMark, 'lies' | 'tone' | 'line' | 'wide' | 'through'>;

// An arena as it is put together: the ground of it, what stands on that and lies on it, and the ways that foes come in.
export class ArenaDraft {
  readonly chance: Chance;
  readonly rooms: StructureRoom[] = [];
  readonly spawns: Spawn[] = [];
  private readonly piers = new Map<string, Line[]>();
  private readonly ways: StructureWay[] = [];
  private readonly marks: StructureMark[] = [];
  private readonly fixtures: StructureFixture[] = [];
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
  mark(at: Line, mark: Mark): this { this.marks.push({ at, ...mark }); return this; }
  thing(kind: StructureThing, [x, y]: Point, { size: [w, h] = [1, 1], facing = 1, room = this.rooms[0]!.id }: {
    size?: Point; facing?: Side; room?: string } = {}): this {
    this.fixtures.push({ kind, room, at: [x, y, w, h], facing });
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
  // What stands about it where nobody goes, to be seen and no more.
  beyond(kind: StructureThing, [x, y]: Point, [w, h]: Point = [1, 1]): this {
    this.fixtures.push({ kind, at: [x, y, w, h], facing: 1 });
    return this;
  }
  way(id: string, [a, b]: readonly [string, string], ...mouth: readonly Line[]): this {
    this.ways.push({ id, name: `the way to the ${b.replaceAll('_', ' ')}`, a, b, kind: 'passage', mouth });
    return this;
  }
  // A way in for foes, through the wall at a point of it, on that side of the room: they stand just within it.
  gate([x, y]: Point, side: Side, { wide = 3, room = this.rooms[0]!.id, deep = 2 }: { wide?: number; room?: string;
    deep?: number } = {}): this {
    const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side] as [number, number], half = wide / 2;
    const [l, r] = [Math.min(-dx, dx * deep), Math.max(-dx, dx * deep)];
    const [t, b] = [Math.min(-dy, dy * deep), Math.max(-dy, dy * deep)];
    const box = dx ? ArenaDraft.box(x + l, y - half, r - l, wide) : ArenaDraft.box(x - half, y + t, wide, b - t);
    this.ways.push({ id: `gate_${this.spawns.length + 1}`, name: 'a way in', a: room, kind: 'passage', mouth: [box] });
    this.spawns.push({ at: [x - dx * 1.5, y - dy * 1.5], facing: (side + 2) % 4 as Side });
    return this;
  }
  // Where foes come up onto it out of what is about it, with no wall there: over its edge, going that way.
  landing([x, y]: Point, facing: Side): this { this.spawns.push({ at: [x, y], facing }); return this; }
  done({ kind, name, asks, start, stops }: Pick<Arena, 'kind' | 'name' | 'asks' | 'start' | 'stops'>,
    { made = 'built', ...look }: Look): Arena {
    const rooms = this.rooms.map((r): StructureRoom =>
      ({ ...r, ...this.piers.has(r.id) && { piers: this.piers.get(r.id)! } }));
    const { key, size, spawns, ways, marks, fixtures } = this;
    const record = { id: kind, kind, principle: asks, made, size, ...look, rooms, ways, marks, fixtures };
    return { key, kind, name, asks, start, spawns, record, ...stops && { stops } };
  }
}
