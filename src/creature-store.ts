import { LooseItems, type LooseItem } from './loose-items';
import { Creation } from './rules/creation';
import { Traits } from './ports/traits';
import { Spellcasting } from './rules/spellcasting';
import { CreatureSchema, type Creature } from './creature';
import { CreatureLease } from './creature-lease';
import { Equality } from './equality';
import { SkyGifts } from './rules/sky-gifts';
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
  versionOf(id: string): number { return this.stamps.get(id) ?? 0; }
  // The creatures whose version is other than in an earlier store of the same campaign (its checkpoint's copy:
  // with), in the order they were first written: their versions compared, no record read.
  moved(since: CreatureStore): string[] {
    const out: string[] = [];
    for (const [id, v] of this.stamps) { if (since.stamps.get(id) !== v) { out.push(id); } }
    return out;
  }
  // The one write of a record: every path that changes a creature (insert, commit) comes through it. A record lies
  // frozen where the store lends it (peek, live, a lent lease) wherever the store is guarded, so that a caller that
  // changed it in place, unseen by its version and the command's delta, throws where it does so (OR-10220).
  private write(creature: Creature) {
    const kept = CreatureStore.guarded ? Frozen.deep(creature) : creature;
    this.records.set(kept.id, kept); this.stamps.set(kept.id, ++CreatureStore.written);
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
  // One kept from before every gift of a sign was given holds them all (SkyGifts.borne).
  insert(creature: Creature) {
    creature = SkyGifts.borne(Spellcasting.equip(PlainCopy.of(creature)));
    CreatureSchema.validate(creature, this.catalog);
    if (this.records.has(creature.id)) { throw new Error(`Duplicate creature ${creature.id}`); }
    const owned = this.owned();
    if (creature.state.inventory?.some(i => owned.has(i.id) || this.loose.has(i.id))) { throw new Error('Item has multiple owners'); }
    this.write(creature);
    for (const i of creature.state.inventory ?? []) { owned.add(i.id); }
    this.revision++;
  }
  // The ids of the things its creatures hold, made once and added to as each is inserted (each insert had gathered
  // every record's things again: a world's six hundred creatures, some 0.1 s of an s0 start), made again after a
  // commit replaces records.
  private items?: Set<string>;
  private owned(): Set<string> {
    return this.items ??= new Set([...this.records.values()].flatMap(c => (c.state.inventory ?? []).map(i => i.id)));
  }
  // A store with these creatures besides. Records are replaced when they change, never changed where they lie, so
  // the two stores can share the ones they both hold.
  // Of a campaign's kinds as they are now (a module installed brings its own, and creatures who carry them).
  // order: the ids in the order their campaign keeps them, where a module joins among others' rather than after them
  // (a part among its host's own: CompanyFirst); any other after them, as they were.
  with(catalog: ItemCatalog, added: Creature[], order?: readonly string[]): CreatureStore {
    const next = new CreatureStore(catalog);
    // What they hold carried over where it is known, not gathered again from every record (OR-1363).
    next.records = new Map(this.records); next.items = this.items && new Set(this.items);
    next.stamps = new Map(this.stamps);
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
  // Advancement may change a creature's level, maximum health, spell slots and power points, raise its qualities by
  // the points it spends (and by what a Manual endows, beside them), and add the feats it spends a feat on with the
  // abilities they grant; nothing else may alter what was generated. A thing is of the kind it was, but for those whose
  // state says they are now another (remade, StateKinds': OR-10601).
  commit(lease: CreatureLease, next: Creature[],
    options: { advancement?: boolean; endowed?: number; bestowed?: number;
      remade?: ReadonlyMap<string, string> } = {}) {
    const ids = this.leases.get(lease);
    if (!ids) { throw new Error('Encounter lease is closed'); }
    if (next.length !== ids.length || new Set(next.map(c => c.id)).size !== ids.length
      || next.some(c => !ids.includes(c.id))) { throw new Error('Encounter changed creature identities'); }
    next.forEach(c => {
      CreatureSchema.validate(c, this.catalog);
      const previous = this.records.get(c.id)!;
      if (!Equality.deep(CreatureStore.kept(c.base, options), CreatureStore.kept(previous.base, options))
        || c.base.level < previous.base.level
        || c.name !== previous.name || c.classId !== previous.classId || c.raceId !== previous.raceId
        || c.backgroundId !== previous.backgroundId
        || (options.advancement && !CreatureStore.spent(previous, c, options.endowed ?? 0, options.bestowed ?? 0))) {
        throw new Error('Combat cannot replace generated characteristics');
      }
    });
    const all = [...this.records.values()].filter(c => !ids.includes(c.id)).concat(next);
    const previousItems = new Map([...this.records.values()].flatMap(c =>
      (c.state.inventory ?? []).map(i => [i.id, i.definition] as const)));
    if (all.some(c => c.state.inventory?.some(i => previousItems.has(i.id)
      && (options.remade?.get(i.id) ?? previousItems.get(i.id)) !== i.definition))) { throw new Error('Cannot replace instantiated item identity'); }
    const itemIds = all.flatMap(c => (c.state.inventory ?? []).map(i => i.id));
    if (this.loose.size && itemIds.some(id => this.loose.has(id))) {
      throw new Error('Item has multiple owners');
    }
    if (new Set(itemIds).size !== itemIds.length) { throw new Error('Item has multiple owners'); }
    // A record the commit leaves as it was stays where it lies, and so does the revision: a watch's lease of everyone
    // under a lasting condition had written every record again, changed or not, and every group's facts were then
    // projected again (CreatureFacts) for every watch of a journey (OR-145, M22-beta's journey leg).
    const changed = next.filter(c => !Equality.deep(c, this.records.get(c.id)));
    changed.forEach(c => { this.write(structuredClone(c)); });
    if (changed.length) { this.items = undefined; }
    if (changed.length) { this.revision++; }
  }
  private static kept(base: Creature['base'], options: { advancement?: boolean }) {
    if (!options.advancement) { return base; }
    const qualities = Object.fromEntries(CreatureSchema.attributes.map(k => [k, 0]));
    // A psion's power points are its spell slots (Spellcasting.points): a level gives more (a mystic resting at the
    // shrine into its second level threw here, and every rest and lodging after it: OR-7367).
    return { ...base, level: 0, maxHp: 0, maxSlots: [], maxMana: 0, abilities: [], ...qualities };
  }
  // Qualities only rise, and by no more than the points of advance spent; feats and perks are only added, one for
  // each feat or perk spent (or a perk given for a deed: bestowed); abilities and traits only by what those feats
  // grant and the calling brings at the levels gained.
  private static spent(previous: Creature, next: Creature, endowed = 0, bestowed = 0): boolean {
    const raised = CreatureSchema.attributes.map(k => next.base[k] - previous.base[k]);
    const points = (previous.state.advances?.qualities ?? 0) - (next.state.advances?.qualities ?? 0);
    const features = Creation.features(next.classId, previous.base.level, next.base.level);
    const taken = (next.traits ?? []).filter(t => !(previous.traits ?? []).includes(t) && !features.traits.includes(t));
    const feats = (previous.state.advances?.feats ?? 0) - (next.state.advances?.feats ?? 0);
    const perks = (previous.state.advances?.perks ?? 0) - (next.state.advances?.perks ?? 0);
    const takenFeats = taken.filter(t => Traits.of(t)?.category === 'feat');
    const granted = new Set([...previous.base.abilities, ...features.abilities,
      ...taken.flatMap(t => Traits.of(t)?.grants?.abilities ?? [])]);
    return raised.every(n => n >= 0) && raised.reduce((a, b) => a + b, 0) <= Math.max(0, points) + endowed
      && (previous.traits ?? []).every(t => next.traits?.includes(t)) && takenFeats.length <= Math.max(0, feats)
      && taken.length - takenFeats.length <= Math.max(0, perks) + bestowed
      && taken.every(t => ['feat', 'perk'].includes(Traits.of(t)?.category ?? ''))
      && previous.base.abilities.every(a => next.base.abilities.includes(a))
      && next.base.abilities.every(a => granted.has(a));
  }
  release(lease: CreatureLease) {
    const ids = this.leases.get(lease);
    if (ids) { ids.forEach(id => this.occupied.delete(id)); this.leases.delete(lease); }
  }
}
