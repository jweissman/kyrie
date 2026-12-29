import { Metamagic } from './metamagic';
import { SpellSelection } from './spell-selection';
import { RuleConstants, type AdvancementTable } from '../ports/rule-constants';
import type { ItemCatalog } from '../item-catalog';
import { Traits } from '../ports/traits';
import { Callings } from '../ports/callings';
import { Abilities } from '../ports/abilities';
import { Expressions } from './expressions';
import { Fighting } from './fighting';
import { Spellcasting } from './spellcasting';
import { RandomStreams } from './random-streams';
import { ActorValues } from './actor-values';
import type { Attribute, Creature } from '../creature';
import type { Trait } from './catalog-schema';
import type { PerkCondition } from 'kyr-lang';
import { Creation } from './creation';
import { Perks } from './perks';
import type { CombatEvent } from '../model';
import { PartyCapabilities } from './party-capabilities';
import { TraitPerks, type CompanyWords } from './trait-perks';

// Old-school advancement: experience from defeated creatures and resolved situations; a level is gained at the
// next sheltered rest once its threshold is reached. Each level rolls the class hit die (plus Constitution, at
// least 1), and a caster's slot table moves on; saves and attacks already scale with level.
export class Advancement {
  static get table(): AdvancementTable { return RuleConstants.advancement; }
  // Experience needed to reach a level; level 1 needs none.
  static threshold(level: number): number {
    const t = this.table.thresholds;
    return level <= 1 ? 0 : t[level - 2] ?? Infinity;
  }
  // What defeating a creature is worth: its kind's value for each of its levels.
  static worth(catalog: ItemCatalog, creature: Creature): number {
    const own = catalog.isBody(creature.raceId) ? catalog.creature(creature.raceId).worth : undefined;
    if (own) { return own.base + own.perLevel * creature.base.level; }
    const each = catalog.isBody(creature.raceId)
      ? this.table.species[catalog.creature(creature.raceId).type ?? ''] ?? this.table.species.monster!
      : this.table.ancestry[creature.raceId] ?? this.table.person;
    return each * creature.base.level;
  }
  // A creature's challenge (Challenge's measure: as levels of a lone warrior), from its kind's at its first level and
  // its fifth (a kind not measured by its base's; a person, or anyone unmeasured, a warrior of their own level).
  static challenge(catalog: ItemCatalog, creature: Creature): number {
    return this.challengeOf(catalog, creature.raceId, creature.base.level);
  }
  static challengeOf(catalog: ItemCatalog, id: string, level: number): number {
    const kinds = this.table.challenge ?? {};
    const pair = kinds[id] ?? (catalog.isBody(id) ? kinds[catalog.creature(id).variantOf ?? ''] : undefined) ?? [1, 5];
    return this.challengeAt(pair, level);
  }
  // Between the first level and the fifth, and beyond, by how it grows; never under a quarter of its first.
  static challengeAt([first, fifth]: readonly [number, number], level: number): number {
    return Math.max(first / 4, first + (fifth - first) * (level - 1) / 4);
  }
  // What defeating one of a challenge is worth to a company of a level, all of it, to be shared among those who stood:
  // the SRD's experience award (its DMG table, OR-8123). For a company of the first three levels, 300 for each level
  // of challenge up to the third (a challenge of a half, 150), then twice as much each two levels more, half again at
  // an odd one (1,350 the fourth, 1,800 the fifth, 2,700 the sixth). Past the third level, 300 for each of the
  // company's levels where the challenge is the company's own, halved each two levels below it and doubled each two
  // above, a half step three quarters or half again (the table's diagonal and its doublings; its few uneven cells
  // between are not kept), and nothing for one eight levels below. A challenge under one is that part of one of the
  // first.
  static encounter(challenge: number, level: number): number {
    if (challenge < 1) { return Math.round(this.encounter(1, level) * challenge); }
    const l = Math.max(3, Math.round(level));
    if (l === 3 && challenge <= 3) { return Math.round(300 * challenge); }
    const d = Math.round(challenge) - l, half = Math.floor(d / 2), odd = d - 2 * half;
    return d <= -8 ? 0 : Math.round(300 * l * 2 ** half * (odd ? 1.5 : 1));
  }
  // Raises a creature as many levels as its experience allows; the events say what changed.
  static train(creature: Creature, seed: string): CombatEvent[] {
    const events: CombatEvent[] = [];
    while (creature.state.experience >= this.threshold(creature.base.level + 1)) {
      const level = ++creature.base.level;
      const die = Callings.of(creature.classId ?? '')?.hitDie ?? 6;
      const roll = new Expressions(RandomStreams.key(seed, 'advance', creature.id, level)).number(`1d${die}`);
      // Perks for levelling (a war band's battle hardening) add to what the die gives.
      const gained = Math.max(1, roll + Fighting.statMod(creature.base.constitution))
        + Perks.triggers(creature.traits, 'onLevelUp').reduce((sum, t) => sum + t.maxHp, 0);
      creature.base.maxHp += gained; creature.state.hp += gained;
      // A bard prepares the song learned at this level in the slot just earned.
      events.push(...this.features(creature, level));
      const slots = Spellcasting.table(creature.classId, level, creature.base);
      if (slots.length) {
        // A level is taken at rest, with every slot ready; new slots are prepared with what the caster knows.
        creature.state.slots = [...slots];
        creature.base.maxSlots = slots;
        Spellcasting.equip(creature);
        creature.state.ready = creature.state.prepared!.map(p => [...p]);
        creature.state.slots = creature.state.ready.map(r => r.length);
      }
      // And every power point, as many more as the level gives (a psion's: see Spellcasting.points).
      const points = Spellcasting.points(creature.classId, level, creature.base);
      if (points) { creature.base.maxMana = creature.state.mana = points; }
      // A level's development, spent on a point of any quality or a skill the calling teaches; and for a specialist
      // caster a new spell.
      const advances = creature.state.advances ??= { qualities: 0, spells: 0 };
      advances.qualities++;
      if (this.specialist(creature)) { advances.spells++; }
      // A perk at every level gained (the owner, 1 December: "at least one perk per level"; OR-6093).
      advances.perks = (advances.perks ?? 0) + 1;
      // Orsino's feat at every fifth level short of twentieth, when the class has one left to offer.
      if (this.featLevel(level) && this.offered(creature).length) {
        advances.feats = (advances.feats ?? 0) + 1;
      }
      events.push({ type: 'gain', turn: 0, actor: creature.id, target: creature.id, detail: `level ${level}`, amount: gained });
    }
    return events;
  }
  static featLevel(level: number): boolean { return level > 0 && level % 5 === 0 && level < 20; }
  // What the next level brings in kind, besides the hit die and the quality point: the calling's techniques and
  // traits, and a new level of spells.
  static next(classId: string | undefined, level: number): string[] {
    if (level >= this.table.thresholds.length + 1) { return []; }
    const features = Creation.features(classId, level, level + 1);
    const [now, then] = [level, level + 1].map(l => Spellcasting.table(classId, l, {}).length);
    const points = Spellcasting.points(classId, level + 1, {}) - Spellcasting.points(classId, level, {});
    const feat = classId && this.featLevel(level + 1) && this.options(classId, level + 1).length;
    return [...features.abilities.map(a => Abilities.of(a)?.name ?? a),
      ...points > 0 ? [`+${points} power points`] : [], ...feat ? ['a feat'] : [],
      ...features.traits.map(t => Traits.of(t)?.name ?? t), ...then! > now! ? [`spells of level ${then}`] : []];
  }
  // The calling's features for a level just reached: techniques learned, calling traits taken.
  static features(creature: Creature, level: number): CombatEvent[] {
    const due = Creation.features(creature.classId, level - 1, level);
    const learned = due.abilities.filter(a => Creation.executable(a) && !creature.base.abilities.includes(a));
    creature.base.abilities = [...creature.base.abilities, ...learned];
    const taken = due.traits.filter(t => !(creature.traits ?? []).includes(t));
    this.takes(creature, taken);
    // A technique by its id, as every lesson's event names what it taught: by its name, the act's telling had not known
    // it told, and said it twice ("Edric learns Backstab. … You learn Backstab.").
    return [...learned, ...taken.map(t => Traits.of(t)!.name)].map(detail =>
      ({ type: 'learn' as const, turn: 0, actor: creature.id, target: creature.id, detail }));
  }
  static specialist(creature: Creature) {
    return (creature.traits ?? []).map(id => Traits.of(id)).find(t => t?.spellAccess);
  }
  // The spells a caster with a spell to learn may choose: those of its tradition it can cast at its level and does
  // not know. (Orsino offers its school or domain; Kyr opens the tradition, as the first picks do when a school has
  // nothing Kyr can run.)
  static learnable(creature: Creature): string[] {
    const spec = this.specialist(creature);
    if (!spec || !creature.state.advances?.spells || creature.state.hp === 0) { return []; }
    const known = new Set([...creature.base.abilities, ...creature.state.learnedAbilities]);
    // A spell of a level the caster has no slot for is no choice at all: Orsino's reach, within the slot table's.
    const reach = Math.min(Fighting.maxSpellLevel(creature.base.level),
      Spellcasting.table(creature.classId, creature.base.level, creature.base).length);
    const { tradition, school, domain } = spec.spellAccess!;
    // Put the three studies of each rank first. A specialist can spend a lesson on a borrowed cantrip.
    return Array.from({ length: reach + 1 }, (_, level) => {
      const list = Creation.spellbook(tradition, level);
      const studies = spec.spellAccess!.subschool ? SpellSelection.focused(spec.spellAccess!, level, list)
        : Abilities.study(school ?? domain, level).filter(id => list.includes(id));
      return [...studies, ...(level ? list.filter(id => !studies.includes(id)) : [])];
    }).flat().filter(id => !known.has(id));
  }
  // The feats a companion with one to take may choose: its class's, of its level or below, not held, and not one
  // that a held feat rules out (a knight is no barbarian), as Orsino's featsForCombatant.
  static feats(creature: Creature): string[] {
    return creature.state.advances?.feats && creature.state.hp > 0 ? this.offered(creature) : [];
  }
  static offered(creature: Creature): string[] {
    return creature.classId ? this.options(creature.classId, creature.base.level, creature.traits) : [];
  }
  static options(classId: string, level: number, held: readonly string[] = []): string[] {
    return Object.entries(Traits.table()).filter(([id, t]) => t.category === 'feat' && !t.unsupported && !this.inert(t)
      && t.requires?.class === classId && (t.requires?.level ?? 1) <= level && !held.includes(id)
      && !(t.excludes ?? []).some(x => held.includes(x)) && !held.some(h => Traits.of(h)?.excludes?.includes(id)))
      .map(([id]) => id);
  }
  // A feat that does nothing Kyr runs (all it says omitted, as Focused Casting's slots, which Orsino never executes) is
  // no choice: offered, it would be a row that lies.
  static inert(t: Trait): boolean {
    const quiet = ['name', 'category', 'description', 'requires', 'source', 'omits', 'excludes', 'modifiers'];
    return !Object.keys(t.modifiers ?? {}).length && Object.keys(t).every(k => quiet.includes(k));
  }
  // The perks a member with one to take may choose (OR-6093): of those declared in Mercy (data/rules/perks.mercy), not
  // held, each condition it is offered on holding (a level, a calling, a profession, the country they began in, a
  // quality, a word of their persona, a perk held). At most three, so that the choice is a choice and never a store's
  // list: one that comes of a trait of theirs, where they have one (TraitPerks, OR-11094: the strongest word first,
  // then drawn); those that ask more than a level and a quality (a conjunction, the second list's "Howdy, Sheriff");
  // and the rest drawn by who they are and the level, the same for the same life. None that would add nothing.
  // company: what its coin and its station make of every member's wealth and sway (PersonaFacts.company).
  static perks(creature: Creature, company?: CompanyWords): string[] {
    return creature.state.advances?.perks && creature.state.hp > 0 ? this.perksOffered(creature, company) : [];
  }
  static readonly perksAtOnce = 3;
  static perksOffered(creature: Creature, company?: CompanyWords): string[] {
    const held = new Set(creature.traits ?? []);
    const open = Object.entries(Traits.table()).filter(([id, t]) => t.category === 'perk' && !held.has(id)
      && Array.isArray(t.perk?.offered) && t.perk.offered.every(c => this.holds(creature, c, company))
      && TraitPerks.adds(creature, t) && Metamagic.offers(id, creature))
      .sort(([a], [b]) => this.drawKey(creature, a) - this.drawKey(creature, b));
    const traits = open.filter(([, t]) => TraitPerks.of(t))
      .map(([id, t]) => ({ id, strength: TraitPerks.strength(creature, t, company) }))
      .sort((a, b) => b.strength - a.strength).slice(0, 1);
    const others = open.filter(([, t]) => !TraitPerks.of(t))
      .sort(([, a], [, b]) => Number(this.particular(b)) - Number(this.particular(a))).map(([id]) => id);
    return [...traits.map(t => t.id), ...others].slice(0, this.perksAtOnce);
  }
  // A perk offered on more than a level and a quality: a conjunction (a calling, a profession, a country, a perk held).
  // A skill known is theirs as a quality is, and makes none.
  private static particular(t: Trait): boolean {
    return (t.perk!.offered as PerkCondition[]).some(c => !['level', 'quality', 'knowing'].includes(c.kind));
  }
  // Keyed by the person, who is their persona and not their id alone (every life's first is party_1, and each had been
  // offered the same two at its second level).
  private static drawKey(creature: Creature, id: string): number {
    return [...`${creature.id}|${creature.persona ?? ''}|${creature.base.level}|${id}`]
      .reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
  }
  // Whether one condition a perk is offered on holds for this member.
  static holds(creature: Creature, c: PerkCondition, company?: CompanyWords): boolean {
    if (c.kind === 'level') { return this.compared(c, creature.base.level); }
    if (c.kind === 'quality') {
      const value = TraitPerks.value(creature, c.values[0]!, company);
      return value !== undefined && this.compared(c, value);
    }
    if (c.kind === 'calling') { return c.values.includes(creature.classId ?? ''); }
    if (c.kind === 'profession') {
      return c.values.includes(creature.professionId ?? '') || c.values.includes(creature.backgroundId ?? '');
    }
    if (c.kind === 'terrain') { return c.values.includes(creature.terrain ?? ''); }
    if (c.kind === 'knowing') { return PartyCapabilities.knows(c.values[0]!, creature); }
    return (creature.traits ?? []).includes(c.values[0]!);
  }
  private static compared(c: PerkCondition, v: number): boolean { return c.compare === '<=' ? v <= c.n! : v >= c.n!; }
  // Takes a perk with a level's choice of one: the trait, held from then on.
  static perk(creature: Creature, id: string, company?: CompanyWords) {
    if (!this.perks(creature, company).includes(id)) { throw new Error(`${creature.id} cannot take ${id}`); }
    this.held(creature, id);
    creature.state.advances!.perks!--;
  }
  // Holds a trait from now on, and the abilities it grants (a feat's, a perk's).
  private static held(creature: Creature, id: string) {
    this.takes(creature, [id]);
    creature.base.abilities = [...new Set([...creature.base.abilities, ...(Traits.of(id)!.grants?.abilities ?? [])
      .filter(a => Creation.executable(a))])];
  }
  // Traits taken up by one already made, with the hit points any gives once (Toughness's).
  private static takes(creature: Creature, ids: string[]) {
    creature.traits = [...creature.traits ?? [], ...ids];
    const more = Perks.bonus(ids, 'hitPoints');
    creature.base.maxHp += more; creature.state.hp += more;
  }
  // Given a perk for a deed (Resolve bestow: a companion's paragon quest done, OR-7452), no level's choice spent; one
  // already held, or a member senseless, is given nothing. The perk is named as the module that gives it names it,
  // under its installation's prefix where it has one (a perk is the rules', declared after the module is namespaced).
  static bestow(creature: Creature, named: string): boolean {
    const id = Traits.of(named) ? named : named.replace(/^\w*?__/, '');
    if (creature.state.hp === 0 || creature.traits?.includes(id) || Traits.of(id)?.category !== 'perk') { return false; }
    this.held(creature, id);
    return true;
  }
  // Takes a feat: the trait, and the abilities it grants.
  static feat(creature: Creature, id: string) {
    if (!this.feats(creature).includes(id)) { throw new Error(`${creature.id} cannot take ${id}`); }
    this.held(creature, id);
    creature.state.advances!.feats!--;
  }
  // The skills a member could take up with a development: those their calling teaches (Callings.table()' `learns`)
  // that they do not already bring, by background, calling, gear or study.
  static teachable(catalog: ItemCatalog, creature: Creature): string[] {
    if (!creature.state.advances?.qualities || creature.state.hp === 0) { return []; }
    return (Callings.of(creature.classId ?? '')?.learns ?? []).filter(id => !PartyCapabilities.brings(catalog, id, creature));
  }
  // Takes up a skill with a development: from then on the member brings it, as one trained in it.
  static school(catalog: ItemCatalog, creature: Creature, skill: string) {
    if (!this.teachable(catalog, creature).includes(skill)) { throw new Error(`${creature.id} cannot take up ${skill}`); }
    creature.state.skills = [...creature.state.skills ?? [], skill];
    creature.state.advances!.qualities--;
  }
  // Taught a skill by someone who has it (Resolve tutor: a herb-wife's hour in the woods, for coin): from then on the
  // member brings it, as one trained in it, with no development spent. False where they bring it already.
  static tutor(catalog: ItemCatalog, creature: Creature, skill: string): boolean {
    if (creature.state.hp === 0 || PartyCapabilities.brings(catalog, skill, creature)) { return false; }
    creature.state.skills = [...creature.state.skills ?? [], skill];
    return true;
  }
  static improve(creature: Creature, quality: Attribute) {
    const advances = creature.state.advances;
    if (!advances?.qualities || !ActorValues.attributes.includes(quality) || creature.state.hp === 0) {
      throw new Error(`${creature.id} has no quality to raise`);
    }
    creature.base[quality]++; advances.qualities--;
  }
  // A Manual's gift: a quality raised by one, two or three (by_one…by_three), never past twenty-five (a first-level
  // companion may already have twenty-one); how much it rose.
  static readonly ceiling = 25;
  static degree(id: string): number {
    const n = ({ by_one: 1, by_two: 2, by_three: 3 } as Record<string, number>)[id.replace(/^.*__/, '')];
    if (!n) { throw new Error(`Unknown degree ${id}`); }
    return n;
  }
  static endow(creature: Creature, quality: Attribute, by: number): number {
    if (!ActorValues.attributes.includes(quality) || creature.state.hp === 0) {
      throw new Error(`${creature.id} cannot be endowed with ${quality}`);
    }
    const before = creature.base[quality];
    creature.base[quality] = Math.max(before, Math.min(this.ceiling, before + by));
    return creature.base[quality] - before;
  }
  // A spell or technique taught by someone in the world (a master, a book, a song learned by ear), outside the level's
  // development: taken into what they know at no cost, of any tradition, to be prepared once they can cast its level;
  // a spell is taught only to one who casts spells (the Book of Faces' BOF-04: a module could not teach one at all).
  // Whether it was taken in: not again, nor a spell by one who casts none.
  static teach(creature: Creature, ability: string): boolean {
    const known = [...creature.base.abilities, ...creature.state.learnedAbilities];
    if (known.includes(ability) || (Spellcasting.levelOf(ability) > 0 && !this.specialist(creature))) { return false; }
    creature.state.learnedAbilities.push(ability);
    return true;
  }
  static learn(creature: Creature, spell: string) {
    if (!this.learnable(creature).includes(spell)) { throw new Error(`${creature.id} cannot learn ${spell}`); }
    creature.state.learnedAbilities.push(spell); creature.state.advances!.spells--;
  }
}
