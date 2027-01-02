import { Items } from '../campaign/items';
import { CombatProjection } from '../combat-projection';
import { Content } from '../content';
import type { Creature, ItemInstance } from '../creature';
import { CreatureStore } from '../creature-store';
import { Effects } from '../effects';
import { ItemCatalog } from '../item-catalog';
import type { Fighter } from '../model';
import { Advancement } from '../rules/advancement';
import { Amounts } from '../rules/amounts';
import { Burden } from '../rules/burden';
import { Fighting } from '../rules/fighting';
import { Pace } from '../rules/pace';
import { slotNames, type Charmed, type SlotName } from '../rules/charms';
import type { Socket } from '../rules/shots';
import { Sockets } from '../sockets';
import { HallCast } from './hall-cast';
import { HallLessons } from './hall-lessons';
import { HallNames } from './hall-names';
import { HallPlaces } from './hall-places';
import type { SpellId } from './hall-types';

// What is read of whoever plays, each a number of the rules': their hit points at the most, their armour class, which
// is better the lower it is, their pace, in hundredths of an ordinary one (Pace), and the harm that one bolt of their
// signature does, or else one stroke.
export type Reading = 'hits' | 'armour' | 'pace' | 'harm';
export type Readings = Readonly<Record<Reading, number>>;
// One thing a number is made of: so much by what is worn (item), or by what they are (own).
export interface Made { by: number; item?: string; own?: 'base' | 'dexterity' | 'level' | 'else' | 'laden' }

// What whoever plays wears and carries (OR-14294): one Creature of the engine's, and nothing kept beside it. Each thing
// is put on and taken off by the game's own acts (Items), which say what may not be worn; and every number is read
// again from the creature as a fight has it.
export class HallPack {
  readonly store: CreatureStore;
  constructor(creature: Creature, readonly catalog: ItemCatalog = ItemCatalog.canon) {
    this.store = new CreatureStore(catalog, [creature]);
  }
  // A mage of the third level, from which the books have one cast Web, with a dozen things out of the catalogue in the
  // pack, and taught what can stand in a slot: the signature in the first, where it stays, and these.
  static readonly level = 3;
  static readonly spells: readonly string[] = ['burning_hands', 'flaming_sphere', 'web', 'force_shield', 'fireball',
    'ray_of_frost'];
  static readonly things: readonly string[] = ['boots_of_speed', 'greater_boots_of_speed', 'ring_of_protection',
    'ring_of_minor_protection', 'ring_of_fire_resistance', 'bracers_of_defense', 'cloak_of_protection',
    'cloak_of_swiftness', 'singing_stone', 'round_shield', 'longsword', 'rams_horn', 'long_needle', 'looking_glass'];
  static mage(things = this.things): HallPack {
    const you = new Content(`hall:${HallNames.you}`).createCreature(ItemCatalog.canon, HallNames.you,
      { ...HallCast.kind, level: this.level });
    const had = you.state.inventory ?? [], { ability } = HallCast.spells().signature;
    for (const spell of [ability, ...this.spells]) { Advancement.teach(you, spell); }
    you.state.sockets = [{ spell: ability }, {}, {}, {}];
    return new HallPack({ ...you, name: 'The mage', state: { ...you.state, inventory: [...had,
      ...things.map((definition, n) => ({ id: `pack-${n}`, definition }))] } });
  }
  get creature(): Creature { return this.store.get(HallNames.you); }
  get things(): readonly ItemInstance[] { return this.creature.state.inventory ?? []; }
  thing(id: string): ItemInstance | undefined { return this.things.find(i => i.id === id); }
  get fighter(): Fighter { return CombatProjection.fighter(this.catalog, this.creature, 'fighters'); }
  // Put on, by the game's own act. off: what is taken off for it first, where one of two was pointed at. Why it may
  // not be, in the act's own words, where it may not; and then nothing is changed.
  wears(id: string, off?: string): string | undefined {
    if (off && this.thing(off)?.equipped) {
      const said = this.another().wears(id);
      if (said) { return said; }
      Items.unequip(this.store, HallNames.you, off);
    }
    try { Items.equip(this.store, HallNames.you, id); return undefined; } catch (e) { return (e as Error).message; }
  }
  doffs(id: string): void { if (this.thing(id)?.equipped) { Items.unequip(this.store, HallNames.you, id); } }
  // The places for spells, each with what stands there and the charm in its socket; and the spells they know that can.
  get sockets(): readonly Socket[] {
    const { creature, creature: { state: { sockets } } } = this;
    return Array.from({ length: Sockets.many(creature) }, (_, n) => sockets?.[n] ?? {});
  }
  get known(): readonly string[] {
    const { base: { abilities }, state: { learnedAbilities } } = this.creature;
    const all = [...abilities, ...learnedAbilities];
    return [HallCast.spells().signature.ability, ...HallLessons.ids].filter(id => all.includes(id));
  }
  // From which place on they are a second in a slot, which is the area's (Masteries); and which slot each is.
  static readonly second = 4;
  // And the number of the signature's place, which has no socket: what stands there is with the charms (Charmed.signs).
  static readonly signature = 9;
  static slot(n: number): SlotName {
    return n === this.signature ? 'signature' : n < this.second ? slotNames[n]! : 'area';
  }
  // What a thing of theirs is to the table of the places (HallPlaces): a spell by its name, and all else by what it is
  // in the catalogue.
  kind(id: string): string { return this.thing(id)?.definition ?? id; }
  // Where one of them stands, if it stands anywhere.
  at(id: string): number {
    const at = this.sockets.findIndex(s => s.spell === id || s.thing === id);
    return at < 0 && this.creature.state.charms?.signs === id ? HallPack.signature : at;
  }
  // The spell that they have from the first, which the signature lets go until there is another.
  static get first(): string { return HallCast.spells().signature.ability; }
  // What stands in a place.
  stood(n: number): string | undefined {
    const { spell, thing } = this.sockets[n] ?? {};
    return n === HallPack.signature ? this.creature.state.charms?.signs : spell ?? thing;
  }
  // A spell or a tool goes to a place, with all that is on it. What stood there comes to where this one was, if it has
  // a way to go off there, and else goes back among their things; and so does a charm that stood there alone. The first
  // spell of all is in the signature's place whenever no other is, and leaves no place for that.
  puts(id: string, to: number): string | undefined {
    const { signature } = HallPack, from = this.at(id), other = this.stood(to);
    if (!HallPlaces.of(this.kind(id), HallPack.slot(to))) { return `${this.name(id)} does not go there`; }
    if (from === to || (to !== signature && !this.sockets[to])) { return undefined; }
    if (to === signature && id === HallPack.first) { this.signed(); return undefined; }
    const back = this.swaps(id, to) ? other : undefined, places = this.moved(id, to, back);
    return this.tries(() => { this.changes(state => {
      state.sockets = places;
      if (to === signature || from === signature) { HallPack.signs(state, to === signature ? id : back); }
      HallPack.alone(state, HallPack.slot(to), from < 0 ? undefined : HallPack.slot(from));
    }); });
  }
  // The sockets once it is there. back: what comes to where it was.
  private moved(id: string, to: number, back?: string): Socket[] {
    const places = this.sockets.map(s => ({ ...s })), from = this.at(id), was = places[to];
    const one = places[from] ?? (this.known.includes(id) ? { spell: id } : { thing: id });
    if (places[from]) { places[from] = back ? was ?? { spell: back } : {}; }
    if (places[to]) { places[to] = one; }
    // What cannot come to where this one was goes to a place that is empty, rather than out of use.
    const other = this.stood(to), room = this.makesRoom(id, to);
    if (room >= 0) { places[room] = was ?? { spell: other! }; }
    return places;
  }
  // The empty place that whatever stands in one goes to, as a thing comes there from where it has no way to go off; or
  // -1, and it goes out of use.
  makesRoom(id: string, to: number): number {
    const other = this.stood(to);
    return other && this.at(id) !== to && !this.swaps(id, to) ? this.empty(other, this.sockets) : -1;
  }
  // The first place with nothing in it, nor any charm, that a thing has a way to go off in.
  private empty(id: string, places: readonly Socket[]): number {
    const { slots = {} } = this.creature.state.charms ?? {};
    return places.findIndex((s, n) => !s.spell && !s.thing && !s.charm && !slots[HallPack.slot(n) as keyof typeof slots]
      && !!HallPlaces.of(this.kind(id), HallPack.slot(n)));
  }
  private signed(id?: string): void { this.changes(state => { HallPack.signs(state, id); }); }
  private static signs(state: Creature['state'], id?: string): void {
    const charms: Charmed = { ...state.charms };
    delete charms.signs;
    state.charms = id ? { ...charms, signs: id } : charms;
  }
  // A charm that stood alone where something has come goes to where that was, if it does anything there.
  private static alone(state: Creature['state'], to: SlotName, from?: SlotName): void {
    const { slots = {}, ...charms }: Charmed = state.charms ?? {}, lone = slots[to], others = { ...slots };
    if (!lone || to === 'signature') { return; }
    delete others[to];
    if (from && from !== 'signature' && HallLessons.charms[lone]?.alone[from]) { others[from] ??= lone; }
    state.charms = { ...charms, slots: others };
  }
  // Whether what stands in a place would come to where this one is.
  swaps(id: string, to: number): boolean {
    const from = this.at(id), other = this.stood(to);
    return from >= 0 && !!other && !!HallPlaces.of(this.kind(other), HallPack.slot(from));
  }
  name(id: string): string {
    const thing = this.thing(id);
    return thing ? this.catalog.get(thing.definition).name : HallLessons.all[id as SpellId].name;
  }
  // A spell to a place whatever the table says of it, as one is learned, and whatever charm is there stays there; out
  // again, with no place said.
  stands(spell: string, to?: number): string | undefined {
    const at = this.at(spell);
    return this.tries(() => {
      if (to !== undefined) { Sockets.stands(this.store, HallNames.you, spell, to); } else if (at >= 0) {
        Sockets.leaves(this.store, HallNames.you, at);
      }
    });
  }
  // Out of its place, and among their things.
  leaves(id: string): void {
    const at = this.at(id);
    if (at === HallPack.signature) { this.signed(); } else if (at >= 0) {
      this.changes(state => { state.sockets = this.sockets.map((s, n) => n === at ? {} : s); });
    }
  }
  private changes(how: (state: Creature['state']) => void): void {
    const lease = this.store.acquire([HallNames.you]);
    try { how(lease.creatures[0]!.state); lease.commit(lease.creatures); } finally { lease.release(); }
  }
  // A charm that was found, to the socket of a place; out again, with no place said. Why not, in words, where not.
  sets(charm: string, at?: number): string | undefined {
    return this.tries(() => { if (at === undefined) { Sockets.draws(this.store, HallNames.you, charm); } else {
      Sockets.sets(this.store, HallNames.you, charm, at); } });
  }
  private tries(act: () => void): string | undefined {
    try { act(); return undefined; } catch (e) { return (e as Error).message; }
  }
  // Another as they stand, to try a thing on, of whom nothing is kept.
  another(): HallPack { return new HallPack(structuredClone(this.creature), this.catalog); }
  // What is in the same place as a thing where that holds no more, one of which comes off for it.
  instead(id: string): readonly ItemInstance[] {
    const of = this.thing(id), slot = of && this.catalog.get(of.definition).slot;
    if (!of || !slot || !this.catalog.displaced(this.things, of).length) { return []; }
    return this.things.filter(i => i.id !== id && i.equipped && this.catalog.get(i.definition).slot === slot);
  }
  get load(): { carried: number; most: number } {
    const { catalog, creature } = this;
    return { carried: Burden.load(catalog, creature), most: Burden.capacity(catalog, creature) };
  }
  private get laden(): boolean { const { carried, most } = this.load; return carried > most; }
  get readings(): Readings {
    const { fighter, laden } = this;
    return { hits: fighter.maxHp, armour: Fighting.armorClass(Effects.combatant(fighter)),
      pace: HallPack.pace(fighter, laden), harm: this.armed ? HallPack.stroke(fighter) : HallPack.bolt(fighter) };
  }
  private static pace(f: Fighter, laden = false): number {
    return Math.round(1000 * Pace.of({ level: f.level, modifiers: Effects.modifiers(f), laden })) / 10;
  }
  // Whether they fight with arms, and have no signature.
  get armed(): boolean { return !this.known.includes(HallCast.spells().signature.ability); }
  // A stroke of what is in their hand, by the middle of its dice, and all that they add to it.
  private static stroke(f: Fighter): number {
    const you = Effects.combatant(f), { bonusMeleeDamage = 0, bonusDamage = 0 } = you.modifiers;
    const [dice, more, all] = [you.weapon.damage, bonusMeleeDamage, bonusDamage].map(n => Amounts.mean(Amounts.of(n)));
    return dice! + Fighting.weaponDamage(you, 0, false, more).amount + all!;
  }
  // A bolt of the signature's, by the middle of its dice, and what its caster adds to every spell.
  private static bolt(f: Fighter): number {
    const { signature: { ability } } = HallCast.spells();
    const does = Content.abilities.find(a => a.id === ability)?.effects.find(e => e.kind === 'damage');
    if (does?.kind !== 'damage') { throw new Error(`${ability} does no harm`); }
    return Amounts.mean(does.amount, Effects.context(f)) + (Effects.modifiers(f).bonusSpellDamage ?? 0);
  }
  // What each number is made of: theirs with nothing on, and then by how much each thing worn moves it, put on in the
  // body's order, head to foot. So it always comes to the number, and a coat under better bracers is said to do
  // nothing. What halves the pace of one who is laden is said last, of all before it.
  get made(): Readonly<Record<Reading, readonly Made[]>> {
    const bare = this.another(), worn = this.things.filter(i => i.equipped);
    for (const { id } of worn) { bare.doffs(id); }
    const made = bare.own;
    let was = bare.unladen;
    for (const { id } of worn.toSorted((a, b) => this.place(a) - this.place(b))) {
      bare.wears(id);
      const now = bare.unladen;
      for (const r of HallPack.all.filter(x => now[x] !== was[x])) { made[r].push({ by: now[r] - was[r], item: id }); }
      was = now;
    }
    if (this.laden) { made.pace.push({ by: this.readings.pace - was.pace, own: 'laden' }); }
    return made;
  }
  private get unladen(): Readings { return { ...this.readings, pace: HallPack.pace(this.fighter) }; }
  private place({ definition }: ItemInstance): number {
    return ItemCatalog.bodyPlan.indexOf(this.catalog.get(definition).slot!);
  }
  static readonly all: readonly Reading[] = ['hits', 'armour', 'pace', 'harm'];
  // By what they are, with nothing on.
  private get own(): Record<Reading, Made[]> {
    const { hits, armour, pace, harm } = this.unladen;
    const { dexterity } = Fighting.armorParts(Effects.combatant(this.fighter)), other = armour - 10 + dexterity;
    return { hits: [{ by: hits, own: 'base' }], harm: [{ by: harm, own: 'base' }],
      pace: [{ by: 100, own: 'base' }, ...pace === 100 ? [] : [{ by: pace - 100, own: 'level' as const }]],
      armour: [{ by: 10, own: 'base' }, ...dexterity ? [{ by: -dexterity, own: 'dexterity' as const }] : [],
        ...other ? [{ by: other, own: 'else' as const }] : []] };
  }
}
