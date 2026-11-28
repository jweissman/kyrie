import type { Entity } from './module';
import type { World } from './world';

// What a part kept asked of the entities as the company names them (ObservationText.presented): each id it asked, with
// the name it had then, or every one where it went through them all. Held by its names, not by what naming them read.
export interface Asked { asked: ReadonlyMap<string, string | undefined>; every?: ReadonlyMap<string, Entity> }
// A part's names lent for its world; or none lent at all, inside a reading kept by its reads alone (suspended).
type Lent = { world?: World; entities?: AskedEntities };
// The entities as the company names them, lent to a part of the page while it is worked out (KeptParts), and noting
// what it asks of them: who someone is now turns on their roles (a masker by night, a ferryman at the steps), which
// read where everyone is and the hour, and a part that read the names through those reads was worked out again every
// hour of a wait, though it named no one whose name had changed (OR-1362: the chart, the ways, the journeys and the
// quarters, each hour of Ombra's days). A part asks its names through this, and is kept while each name it asked is
// what it was (same), whatever the roles read. What a part asked is asked again of whatever is outside it once it is
// worked out or held (ObservationText.held): of the names lent an outer part, which so asks them too, or of the
// world's, whose reading then notes what naming read. A reading kept by its reads alone (KeptReading) is lent none:
// what naming read is its own. Never changed by its reader: a part reads, it does not set.
export class AskedEntities extends Map<string, Entity> {
  private static readonly lent: Lent[] = [];
  readonly asked = new Map<string, string | undefined>();
  private all = false;
  private had?: ReadonlyMap<string, Entity>;
  // base: the names it asks through (another part's, or the world's, worked out only once something is asked).
  private constructor(private readonly base: () => ReadonlyMap<string, Entity>) { super(); }
  private get of(): ReadonlyMap<string, Entity> { return this.had ??= this.base(); }
  override get(id: string): Entity | undefined {
    const e = this.of.get(id);
    this.asked.set(id, e?.name);
    return e;
  }
  override has(id: string): boolean { return this.get(id) !== undefined; }
  override get size(): number { return this.of.size; }
  override keys(): MapIterator<string> { return this.of.keys(); }
  override values(): MapIterator<Entity> { this.all = true; return this.of.values(); }
  override entries(): MapIterator<[string, Entity]> { this.all = true; return this.of.entries(); }
  override [Symbol.iterator](): MapIterator<[string, Entity]> { return this.entries(); }
  override forEach(f: (e: Entity, id: string, map: Map<string, Entity>) => void, self?: unknown): void {
    for (const [id, e] of this.entries()) { f.call(self, e, id, this); }
  }
  override set(): this { throw new Error('AskedEntities: a part reads the names, it does not set them'); }
  override delete(): boolean { throw new Error('AskedEntities: a part reads the names, it does not set them'); }
  override clear(): void { throw new Error('AskedEntities: a part reads the names, it does not set them'); }
  // Whether anything was asked, and what, to hold it to later (every one: the names as they were, a world's own).
  get used(): boolean { return this.all || this.asked.size > 0; }
  said(): Asked { return { asked: this.asked, ...this.all ? { every: AskedEntities.own(this.of) } : {} }; }
  private static own(m: ReadonlyMap<string, Entity>): ReadonlyMap<string, Entity> {
    return m instanceof AskedEntities ? this.own(m.of) : m;
  }
  // The names lent for this world: the innermost part's being worked out, if any, and none inside a reading lent none.
  static of(world: World): Map<string, Entity> | undefined {
    for (let i = this.lent.length - 1; i >= 0; i--) {
      const lent = this.lent[i]!;
      if (!lent.world) { return undefined; }
      if (lent.world === world) { return lent.entities; }
    }
    return undefined;
  }
  // A part worked out with names lent it, asked of the world's own (own: worked out once something is asked).
  static lending<T>(world: World, own: () => ReadonlyMap<string, Entity>, read: () => T):
    { value: T; asked: AskedEntities } {
    const asked = new AskedEntities(own);
    return { value: this.under({ world, entities: asked }, read), asked };
  }
  // A reading lent no names: what naming read is its own (KeptReading).
  static suspended<T>(read: () => T): T { return this.lent.length ? this.under({}, read) : read(); }
  private static under<T>(lent: Lent, read: () => T): T {
    this.lent.push(lent);
    try { return read(); } finally { this.lent.splice(this.lent.lastIndexOf(lent), 1); }
  }
  // Whether every name asked is still what it was, asked again of these names (an outer part's, which notes it).
  static same(asked: Asked, now: ReadonlyMap<string, Entity>): boolean {
    if (asked.every) {
      if (now === asked.every) { return true; }
      for (const [id, e] of now) { if (asked.every.get(id)?.name !== e.name) { return false; } }
      return asked.every.size === now.size;
    }
    for (const [id, name] of asked.asked) { if (now.get(id)?.name !== name) { return false; } }
    return true;
  }
}
