import { Sockets, StructureJoined, type Socket } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';
import { ArenaWings, type ArenaWing } from './arena-wings';

interface Door extends Socket { room: string }
interface Passage { id: string; name: string; gap: number }

// A group gives its neighbours only the names of its open doors. Keep the root's frame until the last
// wing is set, even when a whole group with a wing of its own is brought to a door.
export class ArenaSpace {
  private constructor(private readonly main: Arena, private readonly doors: ReadonlyMap<string, Door>,
    private readonly wings: readonly ArenaWing[]) {}
  static of(main: Arena, doors: Readonly<Record<string, Door>>): ArenaSpace {
    const rooms = new Set(main.record.rooms.map(r => r.id)), open = new Map<string, Door>();
    const [x, y] = main.record.from ?? [0, 0];
    for (const [name, door] of Object.entries(doors)) {
      if (!rooms.has(door.room)) { throw new Error(`No room ${door.room} for the door ${name}`); }
      open.set(name, { ...door, at: [door.at[0] - x, door.at[1] - y] });
    }
    return new ArenaSpace(main, open, []);
  }
  private door(name: string): Door {
    const door = this.doors.get(name);
    if (!door) { throw new Error(`No open door called ${name}`); }
    return door;
  }
  join(from: string, wing: ArenaSpace, to: string, { id, name, gap }: Passage): ArenaSpace {
    const a = this.door(from), b = wing.door(to);
    const { by, span } = Sockets.join(a, b, gap);
    const doors = new Map(this.doors);
    doors.delete(from);
    for (const [key, door] of wing.doors) {
      if (key === to) { continue; }
      if (doors.has(key)) { throw new Error(`Two open doors called ${key}`); }
      doors.set(key, { ...door, at: StructureJoined.point(door.at, by) });
    }
    const part = wing.done(), [x, y] = part.record.from ?? [0, 0];
    const next: ArenaWing = { part, at: [by[0] - x, by[1] - y],
      ways: [{ id, name, a: a.room, b: b.room, kind: 'passage', mouth: [ArenaDraft.box(...span)] }] };
    return new ArenaSpace(this.main, doors, [...this.wings, next]);
  }
  done(): Arena {
    if (!this.wings.length) { return this.main; }
    const all = ArenaWings.joined(this.main, this.wings);
    for (const rows of [all.record.rooms, all.record.ways]) {
      const ids = new Set<string>();
      for (const { id } of rows) {
        if (ids.has(id)) { throw new Error(`Two parts of the building use the id ${id}`); }
        ids.add(id);
      }
    }
    return all;
  }
}
