import type { Point, Pointed, Strip } from 'kyr-cartographer';
import { ArenaLinks, type WayTo } from '../../src/topology/arenas/arena-links';
import type { ArenaSheet, Spawn } from '../../src/topology/arenas/arena-types';
import { Contents, type Held } from '../../src/world/contents';
import { Errands, type Errand } from '../../src/world/errands';
import { Holes, type HoleTold } from '../../src/world/holes';
import { Messenger, type PersonTold } from '../../src/world/messenger';
import { WayWords, type WayTold } from '../../src/world/way-words';

// What the page is told of an arena besides its floor (web/arenas/arena-types.ts): how many rats it has, where one who
// falls there wakes, and what its shelves, crates and tombs hold, by the name of each.
// opens: of a way that opens to whoever carries a thing, what it says to them.
export interface ArenaTold extends Omit<ArenaSheet, 'bolt' | 'spawns'> { rats: number; wakes: WayTo;
  spawns: readonly (Spawn & { told?: WayTold; opens?: WayTold })[]; held: Record<string, Held>;
  errands?: readonly ErrandTold[]; kinds?: object; holes?: readonly HoleAt[];
  people?: readonly PersonAt[];
  // It is not offered until it has been come to by its gate.
  later?: true }
// An errand at a thing of it, by that one's name, and where on that what is taken lies.
export interface ErrandTold extends Errand { thing: string; at: Point }

// A hole of it, by its name, and where its mouth is, which something may stand before.
export interface HoleAt extends HoleTold { thing: string; at: Point }

// Somebody who stands in it, at a place of its own.
export interface PersonAt extends Omit<PersonTold, 'place' | 'room' | 'at'> { at: Point; room: string }

export class ArenaTellings {
  // Where whoever falls wakes: before the throne of the last king.
  static readonly wakes: WayTo = { arena: 'great-hall', way: 'throne' };
  // The rats are of the floor under the hall first of all, and a few have come up.
  private static readonly rats: Readonly<Record<string, number>> = { 'under-the-hall': 8, 'great-hall': 6,
    'gatehouse-under': 5 };
  static of({ bolt: _, ...sheet }: ArenaSheet): ArenaTold {
    const { kind, pointed, spawns } = sheet, errands = this.errands(sheet), holes = this.holes(sheet);
    const people = this.people(sheet);
    const told = spawns.map(s => {
      const opens = s.key && Errands.opened(kind, s.id);
      return { ...s, ...WayWords.of(kind, s.id), ...opens && { opens } };
    });
    return { ...sheet, ...errands.length && { errands }, ...holes.length && { holes }, ...people.length && { people },
      ...ArenaLinks.beyond(kind) && { later: true as const },
      rats: this.rats[kind] ?? 0, wakes: this.wakes, held: this.held(sheet),
      spawns: kind === this.wakes.arena ? [...told, ...this.throne(pointed)] : told };
  }
  // The pictures of a letter, of a flame in a hand and of a dove, which any arena may have.
  static readonly letter = 'letter.webp';
  static readonly flame = 'flame.webp';
  static readonly dove = 'dove.webp';
  static pictured({ size, unit, foot, turns }: Strip, file = this.letter): object {
    return { file, size, unit, foot, turns };
  }
  private static errands({ kind, pointed }: Pick<ArenaSheet, 'kind' | 'pointed'>): ErrandTold[] {
    return pointed.filter(p => p.what === 'thing').flatMap(p => {
      const errand = Errands.of(kind, p.kind, p.room?.split('/').at(-1)), [x, y, wide, tall] = p.at;
      return errand ? [{ ...errand, thing: p.name, at: errand.lies
        ? [x + wide / 2 + errand.lies[0], y + tall / 2 + errand.lies[1]] as const
        : [x + 0.85, y + tall / 2 - (p.high ?? 0)] as const }] : [];
    });
  }
  private static holes({ kind, pointed }: Pick<ArenaSheet, 'kind' | 'pointed'>): HoleAt[] {
    return pointed.filter(p => p.what === 'thing').flatMap(p => {
      const told = Holes.of(kind, p.kind, p.room?.split('/').at(-1)), [x, y, wide] = p.at;
      return told ? [{ ...told, thing: p.name, at: [x + wide / 2, y] as const }] : [];
    });
  }
  private static people({ kind, pointed }: Pick<ArenaSheet, 'kind' | 'pointed'>): PersonAt[] {
    const rooms = pointed.filter(p => p.what === 'room');
    return Messenger.people.filter(p => p.place === kind).flatMap(({ place: _, room, at: [x, y], ...person }) => {
      const own = rooms.find(r => r.name.split('/').at(-1) === room);
      return own ? [{ ...person, room: own.name, at: [own.at[0] + x, own.at[1] + y] as const }] : [];
    });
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
      const held = Contents.of({ name, kind: p.kind, tombs, room: p.room?.split('/').at(-1) ?? '', ...use && { use } });
      return held ? [[p.name, held]] : [];
    }));
  }
  // The same thing of two arenas is two things.
  private static named(of: string, { name }: Pointed): string { return `${of}/${name}`; }
}
