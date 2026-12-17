import { type Module, type World, KeptReading, type Kept, ObservationText, type Asked, Caches } from 'kyr-lang';
import { AskedNames } from './asked-names';
import type { Names } from './known-names';

type Part = Kept<unknown> & { from: string; shape: string; asked?: ReadonlyMap<string, string | undefined>;
  entities?: Asked };
// A part of the page kept from one world to the next of its line, of the same module, while nothing it read of the
// world has been written, or nothing of what it picked of a name written (see KeptReading), and what else it was
// worked out from is as it was: `from`, said in words by the part (where the company has been, read from the log; the
// aim it follows; the region drawn, by its token). The journeys set out for and the chart had each been worked out
// again for every act, though an act's word with someone writes nothing either reads (OR-91: the screen most of an
// act). A part that read everything keeps nothing. What is kept is shared from one page to the next: never changed.
// And only the parts lately asked for: a journey's search is kept by the place it sets out from, and every place a
// walk had planned from had kept its whole search for good (some 200 by step 80 of iscoed, each with its every way and
// the two thousand picks it read: 25 November). A part is asked again within a step or two or not at all, and a page
// asks for at most a score, so the last `lately` asked for are kept.
// Kept under the caches' one budget (Caches, OR-7971), each part weighed by what it holds (Caches.sized), by its
// module's token and its key: the parts of a module let go are the least lately used, and go first.
export class KeptParts {
  static readonly lately = 64;
  private static readonly kept = Caches.make<string, Part>({ name: 'page parts', layer: 'player', scope: 'life',
    weigh: (key, part) => Caches.text(key) + KeptReading.weight(part)
      + Caches.sized([part.from, part.shape, part.asked, part.entities]), most: KeptParts.lately * 2 });
  // Off, every part is worked out afresh at every ask, as if none were kept (the screen's oracle: test/screen-oracle).
  static keeping = true;
  // Told of every part worked out, and why where one was kept (a census's or a profile's: scripts/screen-parts).
  static told?: (key: string, why?: string) => void;
  static of<T>(world: World, key: string, from: string, read: () => T): T {
    if (!this.keeping) { return read(); }
    return this.part(world, key, from, { read });
  }
  // A part worded by the names the company knows things by: kept while each name it asked is still what it was.
  static named<T>(world: World, key: string, at: { from: string; names: Names }, read: (names: Names) => T): T {
    if (!this.keeping) { return read(at.names); }
    const asking = new AskedNames(at.names);
    return this.part(world, key, at.from, { read: read.bind(null, asking), names: at.names, asking });
  }
  // A part kept or worked out again; and the names of things it asked (AskedEntities), held apart from what naming
  // them read (who someone is now turns on where everyone is and the hour), and asked again as it is held.
  private static part<T>(world: World, key: string, from: string,
    by: { read: () => T; names?: Names; asking?: AskedNames }): T {
    const at = `${this.token(world.module)}\u0000${key}`, was = this.kept.peek(at), shape = this.shape(world.module);
    if (was && was.from === from && was.shape === shape && (!by.names || AskedNames.same(was.asked!, by.names))
      && KeptReading.holds(world, was) && ObservationText.held(world, was.entities)) {
      return this.kept.get(at)!.value as T;
    }
    this.told?.(key, was && this.why(world, was, from, shape));
    const now = KeptReading.read(world, () => ObservationText.lent(world, by.read)), { value, asked } = now.value;
    // What it asked, asked again outside it (see ObservationText.held).
    ObservationText.held(world, asked);
    if (now.kept) {
      this.kept.set(at, { ...now.kept, value, from, shape, ...by.asking ? { asked: by.asking.asked } : {},
        ...asked ? { entities: asked } : {} });
    } else { this.kept.delete(at); }
    return value;
  }
  // A module's entities, actions and observations as they stand: an install adds to them, and a part that went
  // through them (every item's price, every place's quarter) is then read again.
  private static shape(m: Module): string {
    return [m.entities, m.actions, m.observations].map(xs => `${this.token(xs)}.${xs?.length ?? 0}`).join(':');
  }
  private static why(world: World, was: Part, from: string, shape: string): string {
    if (was.from !== from) { return `from ${JSON.stringify(was.from).slice(0, 80)} -> ${JSON.stringify(from).slice(0, 80)}`; }
    if (was.shape !== shape) { return 'shape'; }
    if (!world.agrees([], was.stamped)) { return 'line'; }
    const written = was.reads.filter((n, i) => world.stamp(n) !== was.stamped[i + 1])
      .map(n => was.picks?.has(n) ? `${n}(${was.picks.get(n)!.size} picked)` : n).join(' ');
    return written ? `written ${written}` : 'renamed';
  }
  // An object said by a token of its own: the same object, the same token; another, another.
  private static readonly tokens = new WeakMap<object, number>();
  private static tokened = 0;
  static token(o: object | undefined): string {
    if (!o) { return ''; }
    let t = this.tokens.get(o);
    if (t === undefined) { t = ++this.tokened; this.tokens.set(o, t); }
    return String(t);
  }
}
