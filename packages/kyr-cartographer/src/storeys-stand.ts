import type { Point } from './plan-types';
import { Field } from './relief/field';
import { RoomCut } from './room-cut';
import { Scan } from './scan';
import type { Structure, StructureRoom, StructureSpan } from './structure-types';

// That each storey of a building rests on that under it (OR-14183): on a room's ceiling, on a wall, a pier or a
// stair, or on stone that is carried over what has no roof; and that every stair between two of them is at the same
// spot of both.
export class StoreysStand {
  // How many points to a square; and how far, in squares, a floor goes out past what it rests on.
  private static readonly unit = 4;
  private static readonly past = 1.5;
  static wrong(structure: Structure): string[] {
    const { rooms, ways } = structure, wrong = ways.filter(w => w.down !== undefined && w.b !== undefined
      && String(w.mouth[0]) !== String(w.mouth.at(-1))).map(w => `${w.id} does not come up where it goes down`);
    // The ground carries what is on it, but where it is cut away to a floor under it that has no roof.
    const cut = rooms.some(r => (r.floor ?? 0) < 0 && r.sky);
    const storeys = [...new Set(rooms.map(r => r.floor ?? 0))].filter(floor => floor > 0 || (cut && !floor));
    return [...wrong, ...storeys.flatMap(floor => this.storey(structure, floor))];
  }
  private static storey({ rooms, ways, spans = [], masses = [], storeys = [], size, thick = 1 }: Structure,
    floor: number): string[] {
    const { unit, past } = this, [wide, tall] = [size[0] * unit, size[1] * unit];
    const under = rooms.filter(r => (r.floor ?? 0) === floor - 1), stands = new Field(wide, tall);
    if (!floor) { stands.at.fill(1); }
    for (const room of under) { this.lay(room.outline, stands, 1); }
    // Its walls are about it on every side.
    const about = stands.far(thick * unit + 1);
    for (let s = 0; s < about.at.length; s++) { stands.at[s] = about.at[s]! <= thick * unit ? 1 : 0; }
    for (const room of under.filter(r => r.sky)) {
      this.lay(room.outline, stands, 0);
      for (const pier of room.piers ?? []) { this.lay(pier, stands, 1); }
    }
    // What is built up to a floor carries it, and so does what goes on past it.
    const up = storeys.find(s => s.floor === floor)?.up ?? Infinity;
    for (const { outline, from, to } of masses) { if (from < up && to >= up) { this.lay(outline, stands, 1); } }
    for (const span of spans.filter(({ floor: on = 1 }) => on === floor)) { this.lay(this.over(span), stands, 1); }
    for (const { b, down, mouth } of ways) {
      if (down !== undefined && under.some(r => r.id === b)) { this.lay(mouth[0]!, stands, 1); }
    }
    const far = stands.far((past + 1) * unit);
    return rooms.filter(r => r.floor === floor).flatMap(room => this.hangs(room, far));
  }
  private static hangs(room: StructureRoom, { wide, tall, at }: Field): string[] {
    const { unit, past } = this, own = new Field(wide, tall);
    this.lay(room.outline, own, 1);
    for (const line of RoomCut.of(room)) { this.lay(line, own, 0); }
    const s = own.at.findIndex((on, i) => on === 1 && at[i]! > past * unit);
    return s < 0 ? []
      : [`Nothing carries ${room.id} at ${[s % wide, Math.floor(s / wide)].map(n => Math.floor(n / unit))
      .join(' ')}`];
  }
  // As much of the floor as an arch goes over.
  private static over({ from: [x, y], to: [u, v], wide }: StructureSpan): Point[] {
    const long = Math.hypot(u - x, v - y), [i, j] = [-(v - y) / long * wide / 2, (u - x) / long * wide / 2];
    return [[x + i, y + j], [u + i, v + j], [u - i, v - j], [x - i, y - j]];
  }
  private static lay(line: readonly Point[], { wide, tall, at }: Field, as: number): void {
    Scan.each(line.map(([x, y]): Point => [x * this.unit, y * this.unit]), [wide, tall],
      (from, to) => { at.fill(as, from, to); });
  }
}
