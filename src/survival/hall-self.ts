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
    const set = pack.sockets.map(s => s.charm);
    this.found = pack.things.filter(i => !i.equipped && !this.came.has(i.id) && !set.includes(i.id)
      && (catalog.get(i.definition).slot ?? catalog.get(i.definition).socket)).length;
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
    const { pack: { creature, sockets } } = this;
    const books = Advancement.learnable(creature), full = sockets.every(s => s.spell);
    const first = HallLessons.first.filter(id => books.length && !creature.state.learnedAbilities.includes(id));
    const all = [...first, ...books];
    return (full ? HallLessons.late : HallLessons.ids).filter(id => all.includes(id));
  }
  // Into the slot that its family is for, or else the next that has neither a spell nor a charm (DR-727).
  // to: the place that was chosen for it, whatever stands there.
  learns(spell: SpellId | ArmId, to?: SlotName): void {
    if (HallArts.is(spell)) { this.arms = [...this.arms, spell]; return; }
    const { spells, charms: { slots = {} } } = this, own = HallLessons.slot(spell);
    const free = [own, 'area', 'aura', 'reaction'] as const, at = to ?? free.find(s => !spells[s] && !slots[s]);
    const second = this.pack.sockets.findIndex((s, n) => n >= HallSelf.second && !s.spell);
    const n = at ? slotNames.indexOf(at) : second >= 0 ? second : slotNames.indexOf('reaction');
    this.changes(creature => {
      if (!HallLessons.first.includes(spell)) { Advancement.learn(creature, spell); return; }
      creature.state.learnedAbilities.push(spell); creature.state.advances!.spells--;
    });
    // The charm in that socket may not be for this spell: then it goes back into the pack.
    const { charm } = this.pack.sockets[n]!, first = this.pack.stands(spell, n);
    if (first && charm) { this.pack.sets(charm); }
    const not = first && this.pack.stands(spell, n);
    if (not) { throw new Error(not); }
    this.reads();
  }
  // A spell that stands somewhere goes to another place, with all that is on it; and where something stands there, the
  // two change places.
  moves(spell: SpellId, to: SlotName): void {
    const from = this.pack.sockets.findIndex(s => s.spell === spell), at = slotNames.indexOf(to);
    if (from < 1 || from === at || !this.ways(spell).includes(to)) { throw new Error(`${spell} does not go to ${to}`); }
    this.changes(({ state }) => {
      const places = this.pack.sockets.map(s => ({ ...s })), was = HallSelf.at(from);
      const { slots = {} } = state.charms ?? {};
      [places[from], places[at]] = [places[at]!, places[from]!];
      state.sockets = places;
      const { [to]: alone, ...others } = slots;
      if (alone) { state.charms = { ...state.charms, slots: { ...others, [was]: alone } }; }
    });
    this.reads();
  }
  // The other places that a spell which stands somewhere can go to, where whatever is there can come to its own.
  ways(spell: SpellId): SlotName[] {
    const { slot: own } = this.standing.find(s => s.spell === spell) ?? {}, { slots = {} } = this.charms;
    return own ? HallPlaces.all(spell).filter(to => {
      const { spell: other } = this.standing.find(s => s.slot === to) ?? {}, alone = slots[to];
      return to !== own && (!other || !!HallPlaces.of(other, own))
        && (!alone || !!HallLessons.charms[alone]?.alone[own]);
    }) : [];
  }
  private static at(n: number): SlotName { return n < this.second ? slotNames[n]! : 'area'; }
  // From which place on they are a second in a slot, which is the area's (Masteries).
  private static readonly second = 4;
  // Each spell that stands in a slot, and which; the signature is the missile's, all at once, and none stands there.
  get standing(): readonly { slot: SlotName; spell: SpellId }[] {
    return this.pack.sockets.flatMap(({ spell }, n) =>
      spell ? [{ slot: HallSelf.at(n), spell: spell as SpellId }] : []);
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
    const use = slot && this.betters(id) ? 'worn' : socket && this.sets(id) ? 'set' : 'kept';
    if (use === 'worn') { pack.wears(id); }
    this.reads();
    return use;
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
