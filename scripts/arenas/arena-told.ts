import type { Pointed } from 'kyr-cartographer';
import type { WayTo } from '../../src/topology/arenas/arena-links';
import type { ArenaSheet, Spawn } from '../../src/topology/arenas/arena-types';
import { Contents, type Held } from '../../src/world/contents';
import { WayWords, type WayTold } from '../../src/world/way-words';

// What the page is told of an arena besides its floor (web/arenas/arena-types.ts): how many rats it has, where one who
// falls there wakes, and what its shelves, crates and tombs hold, by the name of each.
export interface ArenaTold extends Omit<ArenaSheet, 'bolt' | 'spawns'> { spawns: readonly (Spawn & { told?: WayTold })[]; rats: number;
  wakes: WayTo; held: Record<string, Held> }

export class ArenaTellings {
  // Where whoever falls wakes: before the throne of the last king.
  static readonly wakes: WayTo = { arena: 'great-hall', way: 'throne' };
  // The rats are of the floor under the hall first of all, and a few have come up.
  private static readonly rats: Readonly<Record<string, number>> = { 'under-the-hall': 8, 'great-hall': 6 };
  static of({ bolt: _, ...sheet }: ArenaSheet): ArenaTold {
    const { kind, pointed, spawns } = sheet;
    const told = spawns.map(s => ({ ...s, ...WayWords.of(kind, s.id) }));
    return { ...sheet, rats: this.rats[kind] ?? 0, wakes: this.wakes, held: this.held(sheet),
      spawns: kind === this.wakes.arena ? [...told, ...this.throne(pointed)] : told };
  }
  private static throne(pointed: readonly Pointed[]): Spawn[] {
    return pointed.filter(p => p.kind === 'greatthrone')
      .map(({ at: [x, y, wide, tall] }) => ({ id: this.wakes.way, at: [x + wide / 2, y + tall + 3], facing: 1 }));
  }
  private static held({ kind: of, pointed }: Pick<ArenaSheet, 'kind' | 'pointed'>): Record<string, Held> {
    const tombs = pointed.filter(p => p.kind === 'tomb').map(p => this.named(of, p));
    const rooms = Object.fromEntries(pointed.filter(p => p.what === 'room').map(p => [p.name, p.kind]));
    return Object.fromEntries(pointed.filter(p => p.what === 'thing').flatMap(p => {
      const use = rooms[p.room ?? ''], name = this.named(of, p);
      const held = Contents.of({ name, kind: p.kind, tombs, ...use && { use } });
      return held ? [[p.name, held]] : [];
    }));
  }
  // The same thing of two arenas is two things.
  private static named(of: string, { name }: Pointed): string { return `${of}/${name}`; }
}
