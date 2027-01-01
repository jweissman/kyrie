import type { Box, Point } from './plan-types';
import { RoomCut } from './room-cut';
import { Scan } from './scan';
import { Walked, type WalkedWay } from './walked';

// What of a whole building is asked, to walk it: its rooms by their outlines, the ways between them by the holes they
// make in the walls, and the holes that an event made there, with what stands in them.
export interface WalkedStructure {
  size: Point;
  rooms: readonly { id: string; floor?: number; outline: readonly Point[]; hole?: readonly Point[];
    piers?: readonly (readonly Point[])[]; wells?: readonly (readonly Point[])[] }[];
  ways: readonly { id: string; a: string; b?: string; mouth: readonly (readonly Point[])[]; state?: string;
    down?: number }[];
  breaches?: readonly (readonly Point[])[]; fixtures?: readonly { at: Box }[];
}

// That a building which is not laid in squares is true (DR-668), before it is let into the world: every way of it goes
// through the walls from the one room to the other and into no third; no room runs into the next; and nothing is open
// that is no way. One that has fallen is not open; one that is hidden is, to whoever has found it.
export class StructureWalked {
  // How many points to a square; and how many squares of nothing about it all.
  private static readonly unit = 8;
  private static readonly edge = 2;
  static wrong(structure: WalkedStructure): string[] {
    const { rooms, ways } = structure, room = new Map(rooms.map(r => [r.id, r]));
    const unknown = ways.flatMap(w => [w.a, w.b].flatMap(id => id === undefined || room.has(id) ? []
      : [`${w.id} goes to ${id}, and there is no such room`]));
    if (unknown.length) { return unknown; }
    // One floor may lie under another, so each is walked by itself.
    return [...new Set(rooms.map(r => r.floor ?? 0))].flatMap(floor => {
      const own = rooms.filter(r => (r.floor ?? 0) === floor), ids = new Set(own.map(r => r.id));
      const met = ways.filter(w => ids.has(w.a) || (w.b !== undefined && ids.has(w.b)));
      return this.floor({ ...structure, rooms: own, ways: met }, ids);
    });
  }
  private static floor(structure: WalkedStructure, ids: ReadonlySet<string>): string[] {
    const { unit, edge } = this, { rooms, ways, size: [across, down] } = structure;
    const [wide, tall] = [(across + 2 * edge) * unit, (down + 2 * edge) * unit];
    // One in the floor of a room goes through no wall. A stair from floor to floor is drawn on each of them, and goes
    // from neither to the other on the page.
    const joins = ways.filter(w => w.state !== 'fallen' && w.down === undefined).map(({ id, a, b }): WalkedWay =>
      ({ id, joins: b === undefined || !ids.has(b) ? [a] : ids.has(a) ? [a, b] : [b] }));
    const walked = rooms.map(room => ({ id: room.id, shapes: [room.outline], cut: RoomCut.of(room) }));
    return Walked.wrong({ wide, tall, unit, left: -edge, top: -edge, ground: this.ground(structure, [wide, tall]),
      over: [], uneven: 0, rooms: walked }, joins);
  }
  private static ground({ rooms, ways, breaches, fixtures }: WalkedStructure, size: Point): Uint8Array {
    const ground = new Uint8Array(size[0] * size[1]);
    for (const room of rooms) {
      const cut = RoomCut.of(room);
      if (!cut.length) { this.lay(room.outline, ground, 1, size); continue; }
      // What is cut out of the one room may be another's.
      const own = new Uint8Array(ground.length);
      this.lay(room.outline, own, 1, size);
      for (const line of cut) { this.lay(line, own, 0, size); }
      for (let s = 0; s < own.length; s++) { if (own[s]) { ground[s] = 1; } }
    }
    const through = [...ways.flatMap(w => w.state === 'fallen' || w.down !== undefined ? [] : w.mouth),
      ...(breaches ?? []).filter(line => !fixtures?.some(({ at }) => this.fills(at, line)))];
    for (const line of through) { this.lay(line, ground, 1, size); }
    return ground;
  }
  private static lay(line: readonly Point[], on: Uint8Array, as: number, size: Point): void {
    const { unit, edge } = this;
    Scan.each(line.map(([x, y]): Point => [(x + edge) * unit, (y + edge) * unit]), size,
      (from, to) => { on.fill(as, from, to); });
  }
  // Whether something stands in the middle of a hole in a wall.
  private static fills([x, y, w, h]: Box, line: readonly Point[]): boolean {
    const [px, py] = [0, 1].map(i => line.reduce((n, p) => n + p[i as 0 | 1], 0) / line.length);
    return px! >= x && px! <= x + w && py! >= y && py! <= y + h;
  }
}
