import { ArenaSheets } from './arena-sheets';
import type { Arena, Laid } from './arena-types';
import { DrownedWheel } from './drowned-wheel';
import { GreatHall } from './great-hall';
import { HallOfTheTree } from './hall-of-the-tree';
import { StandingStones } from './standing-stones';
import { UnderTheHall } from './under-the-hall';

// Every place there is to fight in, by its kind: each is laid out from a key, and another key gives another of it.
export class Arenas {
  private static readonly by: Readonly<Record<string, { of(key: string): Arena }>> = { 'great-hall': GreatHall,
    'drowned-wheel': DrownedWheel, 'standing-stones': StandingStones, 'hall-of-the-tree': HallOfTheTree };
  // Those that are arenas from one end to the other; the floors under the hall are besides (UnderTheHall).
  static readonly kinds: readonly string[] = Object.keys(this.by);
  static of(kind: string, key: string): Arena {
    const one = Object.hasOwn(this.by, kind) ? this.by[kind] : undefined;
    if (!one) { throw new Error(`There is no arena called ${kind}: there are ${this.kinds.join(', ')}`); }
    return one.of(key);
  }
  // Any of them with its floor laid, and any floor under the hall, by what that is called (UnderTheHall.named).
  static laid(kind: string, key: string): Laid {
    const deep = UnderTheHall.deep(kind);
    return deep ? UnderTheHall.laid(key, deep) : ArenaSheets.laid(this.of(kind, key));
  }
}
