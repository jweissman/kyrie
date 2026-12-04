import { Creation } from './rules/creation';
import { Traits } from './ports/traits';
import { Spellcasting } from './rules/spellcasting';
import { CreatureSchema, type Creature } from './creature';
import { CreatureLease } from './creature-lease';
import { Equality } from './equality';
import { SkyGifts } from './rules/sky-gifts';
import { ItemCatalog } from './item-catalog';
import type { KindsMade } from 'kyr-lang';
export { CreatureLease } from './creature-lease';

export class CreatureStore {
  static catalogOf(kinds: KindsMade | undefined): ItemCatalog { return ItemCatalog.of(kinds); }
  static catalogAmong(kinds: KindsMade | undefined, ...own: (KindsMade | undefined)[]): ItemCatalog {
    return ItemCatalog.among(kinds, ...own);
  }
  static fromKinds(kinds: KindsMade | undefined, creatures: Creature[] = []): CreatureStore {
    return new CreatureStore(this.catalogOf(kinds), creatures);
  }
  private records = new Map<string, Creature>();
  // The personas not yet drawn, by whose they are (OR-7432): filled in the record where it lies when it is first read
  // (forced), the same draw whenever that is. A record shared with another store is filled for both.
  private deferred = new Map<string, () => string>();
  private occupied = new Set<string>();
  private leases = new Map<CreatureLease, string[]>();
  // Incremented by every write, so derived views can tell when they are stale.
  private revision = 0;
  get version(): number { return this.revision; }
  // The kinds of thing its creatures' things are of: their campaign's (see ItemCatalog).
  constructor(readonly catalog: ItemCatalog, creatures: Creature[] = []) {
    for (const creature of creatures) { this.insert(creature); }
  }
  // One kept from before every gift of a sign was given holds them all (SkyGifts.borne).
  insert(creature: Creature, persona?: () => string) {
    creature = SkyGifts.borne(Spellcasting.equip(structuredClone(creature)));
    if (persona && creature.persona === undefined) { this.deferred.set(creature.id, persona); }
    CreatureSchema.validate(creature, this.catalog);
    if (this.records.has(creature.id)) { throw new Error(`Duplicate creature ${creature.id}`); }
    const owned = this.owned();
    if (creature.state.inventory?.some(i => owned.has(i.id))) { throw new Error('Item has multiple owners'); }
    this.records.set(creature.id, creature);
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
  // personas: those of the added whose draw is deferred (see deferred).
  with(catalog: ItemCatalog, added: Creature[], order?: readonly string[],
    personas?: ReadonlyMap<string, () => string>): CreatureStore {
    const next = new CreatureStore(catalog);
    next.records = new Map(this.records);
    next.deferred = new Map(this.deferred);
    for (const creature of added) { next.insert(creature, personas?.get(creature.id)); }
    if (order) {
      const listed = order.filter(id => next.records.has(id)), seen = new Set(listed);
      next.records = new Map([...listed, ...[...next.records.keys()].filter(id => !seen.has(id))]
        .map(id => [id, next.records.get(id)!]));
    }
    return next;
  }
  // The ids it holds, in order, none of their personas drawn (see deferred).
  get ids(): string[] { return [...this.records.keys()]; }
  // Whether a person's persona is still to be drawn (for the spec that proves it the same read first or last).
  undrawn(id: string): boolean { return this.deferred.has(id) && this.records.get(id)?.persona === undefined; }
  private forced(creature: Creature | undefined): Creature | undefined {
    const draw = creature && this.deferred.get(creature.id);
    if (draw) {
      if (creature!.persona === undefined) { creature!.persona = draw(); }
      this.deferred.delete(creature!.id);
    }
    return creature;
  }
  private forceAll(): void { for (const id of [...this.deferred.keys()]) { this.forced(this.records.get(id)); } }
  // The live record without its persona drawn, for a reader that never reads one (CreatureFacts of everyone outside
  // the company): never changed by the caller.
  bare(id: string): Creature {
    const creature = this.records.get(id);
    if (!creature) { throw new Error(`Unknown creature ${id}`); }
    return creature;
  }
  get(id: string): Creature {
    const creature = this.forced(this.records.get(id));
    if (!creature) { throw new Error(`Unknown creature ${id}`); }
    return structuredClone(creature);
  }
  // The live record, for reading only: no copy is made, so a caller must never change it.
  peek(id: string): Creature {
    const creature = this.forced(this.records.get(id));
    if (!creature) { throw new Error(`Unknown creature ${id}`); }
    return creature;
  }
  get hasActiveLeases(): boolean { return this.leases.size > 0; }
  // Another store of copies of its records, as one made of its snapshot would hold, the personas still to be drawn
  // left to each store's first reading (a campaign forked: Campaign.fork).
  copied(): CreatureStore {
    const next = new CreatureStore(this.catalog);
    next.records = new Map([...this.records].map(([id, c]) => [id, structuredClone(c)]));
    next.deferred = new Map(this.deferred);
    next.revision = next.records.size;
    return next;
  }
  get snapshot(): Creature[] { this.forceAll(); return structuredClone([...this.records.values()]); }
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
  // The live records with every persona drawn, as a save keeps them (live leaves a persona not yet read undrawn: a
  // frame's every reading of who is where read them all, OR-7432).
  get settled(): readonly Creature[] { this.forceAll(); return this.live; }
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
  // abilities they grant; nothing else may alter what was generated.
  commit(lease: CreatureLease, next: Creature[], options: { advancement?: boolean; endowed?: number } = {}) {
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
        || (options.advancement && !CreatureStore.spent(previous, c, options.endowed ?? 0))) {
        throw new Error('Combat cannot replace generated characteristics');
      }
    });
    const all = [...this.records.values()].filter(c => !ids.includes(c.id)).concat(next);
    const previousItems = new Map([...this.records.values()].flatMap(c =>
      (c.state.inventory ?? []).map(i => [i.id, i.definition] as const)));
    if (all.some(c => c.state.inventory?.some(i => previousItems.has(i.id)
      && previousItems.get(i.id) !== i.definition))) { throw new Error('Cannot replace instantiated item identity'); }
    const itemIds = all.flatMap(c => (c.state.inventory ?? []).map(i => i.id));
    if (new Set(itemIds).size !== itemIds.length) { throw new Error('Item has multiple owners'); }
    // A record the commit leaves as it was stays where it lies, and so does the revision: a watch's lease of everyone
    // under a lasting condition had written every record again, changed or not, and every group's facts were then
    // projected again (CreatureFacts) for every watch of a journey (OR-145, M22-beta's journey leg).
    const changed = next.filter(c => !Equality.deep(c, this.records.get(c.id)));
    changed.forEach(c => this.records.set(c.id, structuredClone(c)));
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
  // each feat or perk spent; abilities and traits only by what those feats grant and the calling brings at the levels
  // gained.
  private static spent(previous: Creature, next: Creature, endowed = 0): boolean {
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
      && taken.length - takenFeats.length <= Math.max(0, perks)
      && taken.every(t => ['feat', 'perk'].includes(Traits.of(t)?.category ?? ''))
      && previous.base.abilities.every(a => next.base.abilities.includes(a))
      && next.base.abilities.every(a => granted.has(a));
  }
  release(lease: CreatureLease) {
    const ids = this.leases.get(lease);
    if (ids) { ids.forEach(id => this.occupied.delete(id)); this.leases.delete(lease); }
  }
}
