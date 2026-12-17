import type { World } from './world';
import { WorldReads, type Picks } from './world-reads';
import { ObservationText } from './observation-text';
import type { Asked } from './asked-entities';
import { KeptReading, type Kept } from './kept-reading';
import { Caches } from './caches';
import type { Cache } from './cache';

type Read<T> = { value: T; reads?: string[]; picks?: Picks; asked?: Asked };
type Carried<T> = { module: World['module']; kept: Kept<T>; asked?: Asked };
// A reading done once for a world and a key, and what it read noted again wherever it is used again inside a
// reading under way (see WorldReads): a view kept from one world to the next (KeptParts, KeptGroundings) that asks of
// it a second time in the same world must still read what the first asking read, or a later world that writes one
// of those names would keep it wrongly (OR-91). One that read everything says so again where it is used. And the
// names of things it asked (ObservationText.lent), asked again wherever it is used (held): what naming them read is
// not its own, so that a part kept by the names it asks is not read again for every hour its roles read.
// Carried (across): a reading that turns on the world and its key alone is carried on to the next world of its line,
// of the same module, while nothing it read has been written there, or nothing of what it picked (KeptReading), as a
// part of the page is (KeptParts): what the company reaches, which nine ways with things propose from, had been
// worked out afresh for every world, the company's place unchanged (perf2, 29 November). Only the last `lately` keys
// asked are carried, under the caches' one budget (Caches, OR-7971), each weighed by what it holds (Caches.sized).
export class WorldMemo<T> {
  private readonly kept = new WeakMap<World, Map<string, Read<T>>>();
  private readonly carried?: Cache<string, Carried<T>>;
  static readonly lately = 256;
  // Off, nothing is carried from one world to the next (an oracle's: as if none were kept).
  static carrying = true;
  // name: what the carried readings are, for the caches' report.
  constructor(private readonly across = false, name = 'readings carried') {
    if (across) {
      this.carried = Caches.make({ name, layer: 'kyr', scope: 'life', most: WorldMemo.lately,
        weigh: (key: string, c: Carried<T>) => Caches.text(key) + KeptReading.weight(c.kept) + Caches.sized(c.asked) });
    }
  }
  of(world: World, key: string, read: () => T): T {
    const kept = this.kept.get(world) ?? new Map<string, Read<T>>();
    this.kept.set(world, kept);
    const had = kept.get(key);
    if (had) {
      if (had.reads) { WorldReads.note(had.reads, had.picks); } else { WorldReads.all(); }
      ObservationText.held(world, had.asked);
      return had.value;
    }
    const now = this.across && WorldMemo.carrying ? this.carry(world, key, read) : this.read(world, read);
    kept.set(key, now);
    ObservationText.held(world, now.asked);
    return now.value;
  }
  private read(world: World, read: () => T): Read<T> {
    const { value: { value, asked }, reads, picks } = WorldReads.of(() => ObservationText.lent(world, read));
    return { value, ...reads ? { reads } : {}, ...picks ? { picks } : {}, ...asked ? { asked } : {} };
  }
  // The reading carried from an earlier world of the line where it holds (what it read noted in the reading under
  // way, as KeptReading.holds notes it), else read afresh and carried on.
  private carry(world: World, key: string, read: () => T): Read<T> {
    const carried = this.carried!, was = carried.get(key);
    if (was && was.module === world.module && KeptReading.holds(world, was.kept)
      && ObservationText.held(world, was.asked)) {
      return WorldMemo.given(was.kept, was.asked);
    }
    carried.delete(key);
    const now = KeptReading.read(world, () => ObservationText.lent(world, read)), { value, asked } = now.value;
    if (!now.kept) { return { value, ...asked ? { asked } : {} }; }
    const kept = { ...now.kept, value };
    carried.set(key, { module: world.module, kept, ...asked ? { asked } : {} });
    return WorldMemo.given(kept, asked);
  }
  private static given<T>(kept: Kept<T>, asked?: Asked): Read<T> {
    const { value, reads, picks } = kept;
    return { value, reads, ...picks ? { picks } : {}, ...asked ? { asked } : {} };
  }
}
