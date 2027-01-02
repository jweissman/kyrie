import { Items } from '../campaign/items';
import { CombatProjection } from '../combat-projection';
import { Content } from '../content';
import type { Creature } from '../creature';
import { ItemCatalog } from '../item-catalog';
import { Advancement } from '../rules/advancement';
import { Burden } from '../rules/burden';
import { slotNames, type Charmed, type CharmName, type SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import { HallArts } from './hall-arts';
import { HallCast } from './hall-cast';
import { HallLessons } from './hall-lessons';
import { HallLevels } from './hall-levels';
import { HallNames } from './hall-names';
import { HallPack } from './hall-pack';
import { HallPlaces } from './hall-places';
import type { ArmId, Body, Calling, SpellId, Use } from './hall-types';

// Whoever plays, as the engine has them (DR-710): one Creature for the whole run, with what they wear and carry
// (pack), and the body of them that fights, which is read again from it at a level and whenever what they wear has
// changed. The hall adds no number of its own to either, but how far an ordinary pace takes one in a second.
export class HallSelf {
  readonly pack: HallPack;
  private level = 1;
  // What they came with; and how many things they have found since that could be put on, and are not.
  private readonly came: ReadonlySet<string>;
  // What they have learned of arms, who have no spells.
  arms: readonly ArmId[] = [];
  found = 0;
  // body: whose hit points, in a fight, are the ones that count.
  constructor(readonly body: Body, readonly calling: Calling = 'mage') {
    this.pack = new HallPack(HallSelf.made(calling));
    this.came = new Set(this.pack.things.map(i => i.id));
    this.reads();
  }
  private static made(calling: Calling): Creature {
    const you = new Content(`hall:${HallNames.you}`).createCreature(ItemCatalog.canon, HallNames.you,
      HallCast.called(calling));
    if (calling !== 'mage') { return you; }
    const { signature: { ability } } = HallCast.spells();
    Advancement.teach(you, ability);
    you.state.sockets = [{ spell: ability }, {}, {}, {}];
    return you;
  }
  // What the creature is now, to the body that fights. A mage's level there stays the first: each missile is cast by
  // itself, and would else be as many again; but by theirs whoever strikes with arms hits the surer.
  reads(): void {
    const { body: { fighter }, pack, pack: { creature, catalog } } = this, { maxHp, equipment, shots } = pack.fighter;
    fighter.hp = Math.min(maxHp, fighter.hp + Math.max(0, maxHp - fighter.maxHp));
    Object.assign(fighter, { maxHp, shots, equipment: structuredClone(equipment) });
    if (this.calling !== 'mage') { fighter.level = this.level; }
    const set = pack.sockets.flatMap(s => [s.charm, s.thing]);
    this.found = pack.things.filter(({ id, equipped, definition }) => !equipped && !this.came.has(id)
      && !set.includes(id) && (HallPlaces.tool(definition) || !!(catalog.get(definition).slot
        ?? catalog.get(definition).socket))).length;
    this.body.pace = HallCast.pace(this.level, fighter,
      Burden.load(catalog, creature) > Burden.capacity(catalog, creature));
  }
  // The next level, as the engine gives one to whoever has learned enough for it (Advancement); past the books' last
  // the body stays.
  rises(): void {
    if (HallLevels.past(this.level + 1)) { return; }
    this.changes(creature => {
      creature.state.experience = Advancement.threshold(++this.level);
      Advancement.train(creature, HallNames.you);
    });
    this.reads();
  }
  // The spells that a level is a choice of: what the books would have them learn now, of those that the hall has a way
  // for, while there is a slot for one more; and of the third circle even when there is none.
  get lessons(): readonly (SpellId | ArmId)[] {
    if (this.calling !== 'mage') { return HallArts.lessons(this.arms); }
    const { studies: some, pack: { sockets } } = this;
    if (sockets.every(s => s.spell ?? s.thing)) { return HallLessons.late.filter(id => some.includes(id)); }
    // Those that have a way in a place where nothing is yet, if any has.
    const fit = some.filter(id => this.room(id) >= 0);
    return fit.length ? fit : some;
  }
  // Whether something stands in every place that a spell could go to, a charm that is there alone among them.
  get taken(): boolean {
    const { pack: { sockets }, charms: { slots = {} } } = this;
    return sockets.every((s, n) => s.spell ?? s.thing ?? slots[HallSelf.at(n)]);
  }
  // All that they could learn now, whether there is a place for it or something would go out of one.
  get studies(): readonly SpellId[] {
    const { creature, creature: { state: { learnedAbilities } } } = this.pack, books = Advancement.learnable(creature);
    const first = HallLessons.first.filter(id => books.length && !learnedAbilities.includes(id));
    return HallLessons.ids.filter(id => books.includes(id) || first.includes(id));
  }
  // Into the slot that its family is for, or else the next that has neither a spell nor a charm (DR-727).
  // to: the place that was chosen for it, whatever stands there.
  learns(spell: SpellId | ArmId, to?: number): void {
    if (HallArts.is(spell)) { this.arms = [...this.arms, spell]; return; }
    const n = this.pack.sockets[to ?? -1] ? to! : this.into(spell);
    this.changes(creature => {
      if (!HallLessons.first.includes(spell)) { Advancement.learn(creature, spell); return; }
      creature.state.learnedAbilities.push(spell); creature.state.advances!.spells--;
    });
    if (to !== undefined && this.puts(spell, to)) { return; }
    // The charm in that socket may not be for this spell: then it goes back into the pack.
    const { charm } = this.pack.sockets[n]!, first = this.pack.stands(spell, n);
    if (first && charm) { this.pack.sets(charm); }
    const not = first && this.pack.stands(spell, n);
    if (not) { throw new Error(not); }
    this.reads();
  }
  // Into the place that was chosen for it, where the table has a way for it there.
  private puts(spell: SpellId, to: number): boolean {
    const { pack } = this, charm = pack.sockets[to]?.charm;
    if (!HallPlaces.of(spell, HallPack.slot(to))) { return false; }
    if (pack.puts(spell, to) !== undefined && charm) { pack.sets(charm); pack.puts(spell, to); }
    this.reads();
    return pack.at(spell) === to;
  }
  // Which socket it would go to: an empty one that it has a way for, its own before all others; or else where the
  // fewest charms would go out of use with what stands there.
  into(spell: SpellId): number {
    const at = this.room(spell);
    if (at >= 0) { return at; }
    const some = this.ways(spell).filter(s => !this.charms.slots?.[s]);
    const least = Math.min(...some.map(s => this.upon(s)));
    return slotNames.indexOf(some.find(s => this.upon(s) === least) ?? 'reaction');
  }
  // The places that it has a way for, its own first.
  private ways(spell: SpellId): SlotName[] {
    return ([HallLessons.slot(spell), 'area', 'aura', 'reaction'] as const).filter(s => HallPlaces.of(spell, s));
  }
  // How many charms are on what stands in a place.
  private upon(slot: SlotName): number {
    const { spells, charms: { grafts = {} } } = this, spell = spells[slot];
    return spell ? grafts[spell]?.length ?? 0 : 0;
  }
  private room(spell: SpellId): number {
    const { spells, tools, charms: { slots = {} } } = this;
    const at = this.ways(spell).find(s => !spells[s] && !slots[s] && !tools.some(t => t.slot === s));
    const second = HallPlaces.of(spell, 'area')
      ? this.pack.sockets.findIndex((s, n) => n >= HallSelf.second && !s.spell && !s.thing) : -1;
    return at ? slotNames.indexOf(at) : second;
  }
  private static at(n: number): SlotName { return HallPack.slot(n); }
  private static readonly second = HallPack.second;
  // Each spell that stands in a slot, and which; the signature is the missile's, all at once, and none stands there.
  get standing(): readonly { slot: SlotName; spell: SpellId }[] {
    return this.pack.sockets.flatMap(({ spell }, n) =>
      spell ? [{ slot: HallSelf.at(n), spell: spell as SpellId }] : []);
  }
  // What the signature lets go; of the missile, whether it stands in another place besides or not.
  get signed(): readonly { slot: SlotName; spell: SpellId }[] {
    return [{ slot: 'signature', spell: (this.charms.signs ?? HallPack.first) as SpellId }];
  }
  // The tools that stand in a place, by what each is in the catalogue.
  get tools(): readonly { slot: SlotName; of: string }[] {
    return this.pack.sockets.flatMap(({ thing }, n) => {
      const of = thing && this.pack.thing(thing)?.definition;
      return of ? [{ slot: HallSelf.at(n), of }] : [];
    });
  }
  private get spells(): Partial<Record<SlotName, SpellId>> {
    return Object.fromEntries(this.standing.toReversed().map(({ slot, spell }) => [slot, spell]));
  }
  get charms(): Charmed { return this.pack.creature.state.charms ?? {}; }
  // A charm goes to a slot: on a spell that stands there, for good, or alone.
  charmed(charm: CharmName, { slot, spell }: { slot: SlotName; spell?: SpellId }): void {
    this.changes(({ state }) => {
      const { slots = {}, grafts = {}, ...more } = state.charms ?? {};
      state.charms = spell ? { ...more, slots, grafts: { ...grafts, [spell]: [...grafts[spell] ?? [], charm] } }
        : { ...more, slots: { ...slots, [slot]: charm }, grafts };
    });
  }
  // A limit is taken away from them, for good.
  masters(which: MasteryName): void {
    this.changes(({ state }) => {
      state.charms = { ...state.charms, masteries: [...state.charms?.masteries ?? [], which] };
    });
  }
  // All of them at once, for a run that is taken up.
  keeps(charms: Charmed): void { this.changes(({ state }) => { state.charms = structuredClone(charms); }); }
  has(of: string): boolean { return this.pack.things.some(i => i.definition === of); }
  // A thing that was found, into the pack by the game's own acts; and put to use, where it is the better of two or the
  // only one: on the body, or in the first socket that has room for it.
  finds(id: string, of: string): Use {
    const { pack, pack: { store, catalog } } = this, { slot, socket } = catalog.get(of);
    this.rests();
    Items.take(store, HallNames.you, { id, definition: of });
    const use = slot && this.betters(id) ? 'worn' : (socket && this.sets(id)) || this.stands(id) ? 'set' : 'kept';
    if (use === 'worn') { pack.wears(id); }
    this.reads();
    return use;
  }
  // A tool, to the last of the places that it can go to where nothing is yet: the spells have the first. One like it
  // that was used up has left its place to it, where nothing has come there but the first spell of all.
  private stands(id: string, to?: SlotName): boolean {
    const { pack, pack: { sockets }, charms: { slots = {} } } = this, kind = pack.kind(id);
    if (!HallPlaces.tool(kind)) { return false; }
    const was = to ?? this.was.get(kind), n = was ? slotNames.indexOf(was) : -1, { spell, thing } = sockets[n] ?? {};
    const left = was && !slots[was] && !thing && (!spell || spell === HallPack.first) ? was : undefined;
    const at = to ?? left ?? HallPlaces.all(kind).findLast(s => !slots[s]
      && !sockets.some((o, n) => HallSelf.at(n) === s && (o.spell ?? o.thing)));
    return !!at && pack.puts(id, slotNames.indexOf(at)) === undefined;
  }
  // A tool that is taken up with a run, where it stood.
  lays(of: string, to: SlotName): void {
    const one = this.pack.things.find(i => i.definition === of);
    if (one) { this.stands(one.id, to); }
  }
  // A spell in the signature's place, as a run is taken up with it: in that and in no other.
  signs(spell: string): void { this.pack.leaves(spell); this.pack.puts(spell, HallPack.signature); }
  // The place that each tool stood in that was used up.
  private readonly was = new Map<string, SlotName>();
  // One that is used up is gone out of its place, and from among their things; and whoever had it in the hand has the
  // first spell of all there again, if that stands nowhere.
  loses(of: string): void {
    const gone = this.pack.things.find(i => i.definition === of), { pack, tools, calling } = this;
    if (!gone) { return; }
    const stood = tools.find(t => t.of === of)?.slot;
    if (stood) { this.was.set(of, stood); }
    this.changes(({ state }) => {
      state.inventory = state.inventory!.filter(i => i.id !== gone.id);
      state.sockets = this.pack.sockets.map(s => s.thing === gone.id ? {} : s);
    });
    if (stood === 'primary' && calling === 'mage' && pack.at(HallPack.first) < 0) { pack.puts(HallPack.first, 0); }
    this.reads();
  }
  // Whether anything is the better for wearing it, and nothing the worse.
  private betters(id: string): boolean {
    const other = this.pack.another(), { armour, pace, hits, harm } = other.readings, spares = HallSelf.spares(other);
    if (other.wears(id)) { return false; }
    const now = other.readings, by = [armour - now.armour, now.pace - pace, now.hits - hits, now.harm - harm,
      HallSelf.spares(other) - spares];
    return by.every(n => n >= 0) && by.some(n => n > 0);
  }
  // How many blows what they wear would take whole.
  private static spares({ fighter: { equipment } }: HallPack): number { return equipment?.spares ? 1 : 0; }
  private sets(id: string): boolean {
    return this.pack.sockets.some((s, n) => s.spell && !s.charm && this.pack.sets(id, n) === undefined);
  }
  // The hit points of the fight, to the creature, for whoever reads it while the fight stands still.
  rests(): void { this.changes(({ state }) => { state.hp = Math.max(1, this.body.fighter.hp); }); }
  // Whatever else is changed, their things are first as the fight has left them: a shield as it is worn down, and a
  // suit of wood gone once it has taken its blow (CombatProjection.things).
  private changes(how: (creature: Creature) => void): void {
    const lease = this.pack.store.acquire([HallNames.you]), { state } = lease.creatures[0]!;
    state.inventory = CombatProjection.things(this.body.fighter, state.inventory ?? []);
    try { how(lease.creatures[0]!); lease.commit(lease.creatures, { advancement: true }); } finally { lease.release(); }
  }
}
