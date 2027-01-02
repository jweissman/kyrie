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
import { slotNames } from '../rules/charms';
import type { Socket } from '../rules/shots';
import { Sockets } from '../sockets';
import { HallCast } from './hall-cast';
import { HallLessons } from './hall-lessons';
import { HallNames } from './hall-names';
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
  static readonly spells: readonly string[] = HallLessons.ids;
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
  // A spell to a place, and a charm to the socket of one; out again, with no place said. Why not, in words, where not.
  stands(spell: string, at?: number): string | undefined {
    const now = this.sockets.findIndex(s => s.spell === spell);
    if (now === 0 || at === 0) { return 'Magic Missile stays where it is'; }
    const ward = HallLessons.ward(spell);
    if (ward && at !== undefined && slotNames[at] !== ward) {
      return `${HallLessons.all[spell as SpellId].name} stands in the ${ward} slot alone`;
    }
    return this.tries(() => {
      if (at !== undefined) { Sockets.stands(this.store, HallNames.you, spell, at); } else if (now > 0) {
        Sockets.leaves(this.store, HallNames.you, now);
      }
    });
  }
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
