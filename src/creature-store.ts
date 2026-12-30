import { LooseItems, type LooseItem } from './loose-items';
import { ItemOwners } from './item-owners';
import { Lives, type LifeChange } from './ports/lives';
import type { Creature } from './creature';
import { CreatureLease } from './creature-lease';
import { Equality } from './equality';
import { ItemCatalog } from './item-catalog';
import { PlainCopy, type KindsMade } from 'kyr-lang';
import { Config } from './ports/config';
import { Frozen } from './frozen';
export { CreatureLease } from './creature-lease';

export class CreatureStore {
  static catalogOf(kinds: KindsMade | undefined): ItemCatalog { return ItemCatalog.of(kinds); }
  static catalogAmong(kinds: KindsMade | undefined, ...own: (KindsMade | undefined)[]): ItemCatalog {
    return ItemCatalog.among(kinds, ...own);
  }
  static fromKinds(kinds: KindsMade | undefined, creatures: Creature[] = [], loose?: LooseItem[]): CreatureStore {
    return new CreatureStore(this.catalogOf(kinds), creatures, loose);
  }
  private records = new Map<string, Creature>();
  private occupied = new Set<string>();
  private leases = new Map<CreatureLease, string[]>();
  // Incremented by every write, so derived views can tell when they are stale.
  private revision = 0;
  get version(): number { return this.revision; }
  // A version per creature (OR-10214), as the world's facts are stamped: moved by every write to that creature and
  // by no other, so that what reads a creature (a fight's forecast, OR-9974) can be kept by its fighters' versions,
  // and a command's delta reads only the creatures whose version moved (CreatureDelta). Drawn from one count for the
  // process, never repeated: a version is a creature's record as it stood, in whichever store (a checkpoint's copy, a
  // command undone and done otherwise), and never a value of play (no history, transcript or digest holds one).
  private static written = 0;
  private stamps = new Map<string, number>();
  // The last version it gave: two stores of one line with the same have had nothing written since the
  // one was copied (OR-13575).
  private last = 0;
  versionOf(id: string): number { return this.stamps.get(id) ?? 0; }
  // The creatures whose version is other than in an earlier store of the same campaign (its checkpoint's copy:
  // with), in the order they were first written: their versions compared, no record read.
  moved(since: CreatureStore): string[] {
    const out: string[] = [];
    if (since.last === this.last) { return out; }
    for (const [id, v] of this.stamps) { if (since.stamps.get(id) !== v) { out.push(id); } }
    return out;
  }
  // The one write of a record: every path that changes a creature (insert, commit) comes through it. A record lies
  // frozen where the store lends it (peek, live, a lent lease) wherever the store is guarded, so that a caller that
  // changed it in place, unseen by its version and the command's delta, throws where it does so (OR-10220).
  private write(creature: Creature) {
    const kept = CreatureStore.guarded ? Frozen.deep(creature) : creature;
    this.records.set(kept.id, kept); this.stamps.set(kept.id, this.last = ++CreatureStore.written);
  }
  // Guarded under the specs (NODE_ENV test, as PlayCensus is strict there), or where a run says so; in play, a lent
  // record is lent as it lies, uncopied and unfrozen (a freeze is a walk of every field of every record written).
  static guard?: boolean;
  static get guarded(): boolean { return this.guard ?? Config.current.env === 'test'; }
  // The kinds of thing its creatures' things are of: their campaign's (see ItemCatalog).
  loose: LooseItems;
  constructor(readonly catalog: ItemCatalog, creatures: Creature[] = [], loose?: LooseItem[]) {
    this.loose = new LooseItems(catalog, loose);
    for (const creature of creatures) { this.insert(creature); }
  }
  // Taken in as the lives installed have it (src/ports/lives.ts): sound, or refused.
  insert(creature: Creature) {
    creature = Lives.domain.taken(PlainCopy.of(creature), this.catalog);
    if (this.records.has(creature.id)) { throw new Error(`Duplicate creature ${creature.id}`); }
    const owned = this.owned();
    if (creature.state.inventory?.some(i => owned.has(i.id) || this.loose.has(i.id))) { throw new Error('Item has multiple owners'); }
    this.write(creature);
    owned.take(creature);
    this.revision++;
  }
  // Whose the things its creatures hold are, made once and changed as each is inserted or committed (each insert had
  // gathered every record's things again: a world's six hundred creatures, some 0.1 s of an s0 start).
  private items?: ItemOwners;
  private owned(): ItemOwners { return this.items ??= ItemOwners.among(this.records.values()); }
  // A store with these creatures besides. Records are replaced when they change, never changed where they lie, so
  // the two stores can share the ones they both hold.
  // Of a campaign's kinds as they are now (a module installed brings its own, and creatures who carry them).
  // order: the ids in the order their campaign keeps them, where a module joins among others' rather than after them
  // (a part among its host's own: CompanyFirst); any other after them, as they were.
  with(catalog: ItemCatalog, added: Creature[], order?: readonly string[]): CreatureStore {
    const next = new CreatureStore(catalog);
    // What they hold carried over where it is known, not gathered again from every record (OR-1363).
    next.records = new Map(this.records); next.items = this.items?.copy();
    next.stamps = new Map(this.stamps); next.last = this.last;
    if (this.loose.size) { next.loose = this.loose.copy(catalog); }
    for (const creature of added) { next.insert(creature); }
    if (order) {
      const listed = order.filter(id => next.records.has(id)), seen = new Set(listed);
      next.records = new Map([...listed, ...[...next.records.keys()].filter(id => !seen.has(id))]
        .map(id => [id, next.records.get(id)!]));
    }
    return next;
  }
  has(id: string): boolean { return this.records.has(id); }
  // Its creatures' ids, in the order it keeps them, no record read.
  get ids(): Iterable<string> { return this.records.keys(); }
  // A copy as it stands, to be read against after (CreatureDelta): a with of nothing added.
  held(): CreatureStore { return this.with(this.catalog, []); }
  get(id: string): Creature {
    const creature = this.records.get(id);
    if (!creature) { throw new Error(`Unknown creature ${id}`); }
    return structuredClone(creature);
  }
  // The live record, for reading only: no copy is made, so a caller must never change it.
  peek(id: string): Creature {
    const creature = this.records.get(id);
    if (!creature) { throw new Error(`Unknown creature ${id}`); }
    return creature;
  }
  get hasActiveLeases(): boolean { return this.leases.size > 0; }
  get snapshot(): Creature[] { return structuredClone([...this.records.values()]); }
  // The live records, for reading only: no copy is made, so a caller must never change them.
  // One list for a revision (frozen: never changed), not a copy at every ask: a turn asked for it about a hundred
  // times, each a copy of every record (OR-863).
  get live(): readonly Creature[] {
    if (this.listed?.at !== this.revision) {
      this.listed = { at: this.revision, live: Object.freeze([...this.records.values()]) };
    }
    return this.listed.live;
  }
  private listed?: { at: number; live: readonly Creature[] };
  // lent: the live records, uncopied, for a fight that only reads them and commits nothing (a rehearsal: Battle's
  // rehearsed), whose copies had been a twentieth of a reckoning's every fight.
  acquire(ids: string[], lent = false): CreatureLease {
    if (new Set(ids).size !== ids.length) { throw new Error('Duplicate encounter creature'); }
    const creatures = ids.map(id => lent ? this.peek(id) : this.get(id));
    if (ids.some(id => this.occupied.has(id))) { throw new Error('Creature already participates in an encounter'); }
    ids.forEach(id => this.occupied.add(id));
    const lease = new CreatureLease(this, creatures);
    this.leases.set(lease, [...ids]);
    return lease;
  }
  // What an act may make of a record is the lives' to say (LivesDomain.allowed). A thing is of the kind it was, but for
  // those whose state says they are now another (remade, StateKinds': OR-10601).
  commit(lease: CreatureLease, next: Creature[],
    options: LifeChange & { remade?: ReadonlyMap<string, string> } = {}) {
    const ids = this.leases.get(lease);
    if (!ids) { throw new Error('Encounter lease is closed'); }
    if (next.length !== ids.length || new Set(next.map(c => c.id)).size !== ids.length
      || next.some(c => !ids.includes(c.id))) { throw new Error('Encounter changed creature identities'); }
    const { domain } = Lives;
    next.forEach(c => { domain.allowed(c, this.records.get(c.id)!, this.catalog, options); });
    this.owned().check(next, this.loose, options.remade);
    // A record the commit leaves as it was stays where it lies, and so does the revision: a watch's lease of everyone
    // under a lasting condition had written every record again, changed or not, and every group's facts were then
    // projected again (CreatureFacts) for every watch of a journey (OR-145, M22-beta's journey leg).
    const changed = next.filter(c => !Equality.deep(c, this.records.get(c.id)));
    if (!changed.length) { return; }
    this.owned().replace(changed.map(c => this.records.get(c.id)!), changed);
    changed.forEach(c => { this.write(structuredClone(c)); });
    this.revision++;
  }
  release(lease: CreatureLease) {
    const ids = this.leases.get(lease);
    if (ids) { ids.forEach(id => this.occupied.delete(id)); this.leases.delete(lease); }
  }
}
