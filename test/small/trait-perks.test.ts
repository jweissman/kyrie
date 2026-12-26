import { describe, expect, it } from 'bun:test';
import { PerkForms } from '../../src/canon/perk-forms';
import { PerkNames } from '../../src/canon/perk-names';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { Advancement } from '../../src/rules/advancement';
import { TraitPerks } from '../../src/rules/trait-perks';
import { Persona } from '../../src/ports/persona';
import { Traits } from '../../src/ports/traits';
import { PerkAsked } from '../../src/presentation/perk-asked';
import type { Screen } from '../../src/presentation/screen-types';
import { PerkText } from '../../src/presentation/perk-text';
import { QualityWords } from '../../src/presentation/quality-words';
import type { Creature } from '../../src/creature';
import { MercyPerks } from 'kyr-lang';

// A perk for each trait of the persona (OR-11094, DR-394; the owner, 28 December: "very direct and would help
// differentiation"): offered to one whose own word stands in the upper half of its scale, one of a level's three
// places kept for the strongest of them, and none that would teach what its taker knows.
const content = new Content('trait-perks'), catalog = ItemCatalog.canon;
const plain = Object.fromEntries(Persona.order.map(w => [w, 2]));
// One who has gained their second level, every word and quality of theirs plain but those given.
const person = (words: Record<string, number> = {}, more: { classId?: 'warrior' | 'thief' | 'cleric';
  base?: Partial<Creature['base']>; id?: string } = {}): Creature => {
  const c = content.createCreature(catalog, more.id ?? 'someone', { raceId: 'human', classId: more.classId ?? 'warrior',
    persona: { ...plain, ...words } });
  Object.assign(c.base, { strength: 11, dexterity: 11, constitution: 11, intelligence: 11, wisdom: 11, charisma: 11 },
    more.base);
  c.state.experience = Advancement.threshold(2);
  Advancement.train(c, 'trait-perks');
  return c;
};
const ofTraits = (c: Creature, company = {}) => Advancement.perks(c, company)
  .filter(id => TraitPerks.of(Traits.of(id)));

describe('a perk for a trait', () => {
  it('is one for each of the persona\'s twenty-six words, and each gives something to do or to notice', () => {
    const of = PerkForms.declared().filter(p => TraitPerks.from(p.offered));
    // A quality's perk stands for the word its score says (might is strength's).
    const words = of.map(p => TraitPerks.from(p.offered)!.values[0]!)
      .map(w => { const quality = TraitPerks.quality(w); return quality ? QualityWords.faculty[quality] : w; });
    expect(words.sort()).toEqual([...Persona.order].sort());
    // Never a number alone: a perk with no effect of its own is a rule's (test/small/perks-read).
    const something = ['teach', 'prove', 'grant', 'reroll', 'search'];
    expect(of.filter(p => p.effects.length && p.id !== 'iron_gut'
      && !p.effects.some(e => something.includes(e.verb))).map(p => p.id)).toEqual([]);
  });
  it('is offered by a word in the upper half of its scale and by none below it, first of the three', () => {
    for (const p of PerkForms.declared()) {
      const from = TraitPerks.from(p.offered), word = from?.values[0];
      if (!word) { continue; }
      const quality = TraitPerks.quality(word), [below, enough] = quality ? [13, 14] : [3, 4];
      const at = (n: number, classId: 'cleric' | 'thief') => quality
        ? person({}, { classId, base: { [quality]: n } }) : person({ [word]: n }, { classId });
      // What a cleric's calling teaches already, a thief is asked of.
      const calling = TraitPerks.adds(at(enough, 'cleric'), Traits.of(p.id)!) ? 'cleric' : 'thief';
      expect({ perk: p.id, below: ofTraits(at(below, calling)), first: Advancement.perks(at(enough, calling))[0] })
        .toEqual({ perk: p.id, below: [], first: p.id });
      expect(Advancement.perks(at(enough, calling)).length).toBe(Advancement.perksAtOnce);
    }
  });
  it('takes one place of three, the strongest word\'s; words as strong are drawn between, by who they are', () => {
    expect(ofTraits(person({ cunning: 4, faith: 5, worldliness: 6, justice: 4 }))).toEqual(['knows_the_road']);
    const drawn = new Set(Array.from({ length: 24 }, (_, i) =>
      ofTraits(person({ cunning: 4, faith: 5, worldliness: 4 }, { id: `one_${i}` }))[0]!));
    expect([...drawn].sort()).toEqual(['back_way', 'keeps_the_hours', 'knows_the_road']);
    // One person's are the same however often they are asked.
    const c = person({ cunning: 4, faith: 5 });
    expect(Advancement.perks(c)).toEqual(Advancement.perks(structuredClone(c)));
  });
  it('is none that teaches what they know already: a thief goes unseen, a warrior has brawn', () => {
    expect(ofTraits(person({ cunning: 6 }, { classId: 'thief' }))).toEqual([]);
    expect(ofTraits(person({ cunning: 6 }))).toEqual(['back_way']);
    expect(ofTraits(person({}, { base: { strength: 18 } }))).toEqual([]);
    expect(ofTraits(person({}, { classId: 'cleric', base: { strength: 18 } }))).toEqual(['ox_shouldered']);
  });
  it('reads a word as the person has it, but their wealth and sway as the company gives them', () => {
    const rich = { kind: 'quality' as const, values: ['wealth'], compare: '>=' as const, n: 4 };
    const c = person({ wealth: 6, wit: 5 });
    expect(Advancement.holds(c, { ...rich, values: ['wit'] })).toBe(true);
    expect(Advancement.holds(c, rich, { wealth: 1 })).toBe(false);
    expect(Advancement.holds(person({ wealth: 1 }), rich, { wealth: 4 })).toBe(true);
    // A wolf has no words at all: none above a step, nor below it.
    const wolf = content.createCreature(catalog, 'wolf', { raceId: 'wolf' });
    expect([Advancement.holds(wolf, rich), Advancement.holds(wolf, { ...rich, compare: '<=' })]).toEqual([false, false]);
  });
  it('goes by no name the rules do not hold: a word misspelt had been offered to no one, unsaid', () => {
    const read = (offered: string, effect: string) => PerkNames.unknown(MercyPerks.read(
      `Perk sly "Sly" minor grant offered when ${offered} says "You go unseen." { ${effect} }`, 'sly.mercy'), 'sly.mercy');
    expect(read('level >= 2 and cunning >= 4', 'Teach stealth.')).toEqual([]);
    expect(read('level >= 2 and cuning >= 4', 'Teach stealth.')).toEqual([
      'sly.mercy:1: perk sly is offered on cuning, which is no quality and no word of the persona']);
    expect(read('level >= 2', 'Teach stelth.')).toEqual([
      'sly.mercy:1: perk sly goes by the skill stelth, which is none of data/catalog/skills.json']);
    expect(read('level >= 2', 'Grant second_wnd.')).toEqual([
      'sly.mercy:1: perk sly grants second_wnd, which is no ability of the catalog']);
    expect(PerkForms.read().length).toBeGreaterThan(0);
  });
  // Its own sentence is told as it is taken, and not its change on the sheet alone (OR-11688).
  it('says as it is taken what it lets them do, whatever it changes on the sheet', () => {
    const taken = (id: string, who?: string) => PerkText.taken(Traits.of(id)!, who);
    expect(taken('back_way')).toBe('You can lead the company quietly past a watcher, with no fight and no bargain '
      + '(skilled in stealth).');
    expect(taken('back_way', 'Wenna')).toBe('With Wenna along, you can lead the company quietly past a watcher, with no '
      + 'fight and no bargain (skilled in stealth).');
    for (const p of PerkForms.declared().filter(d => TraitPerks.from(d.offered))) {
      expect(taken(p.id)).toStartWith(Traits.of(p.id)!.description!.replace(/\.$/, ''));
    }
    expect([taken('iron_will'), taken('iron_will', 'Wenna')])
      .toEqual(['Iron Will (+2 to will saves).', 'Wenna: Iron Will (+2 to will saves).']);
  });
  // Every row that takes one says something of it, or it is told above the rows (PerkAsked.told).
  it('leaves no perk a bare name on the row that takes it', () => {
    const perks = Object.values(Traits.table()).filter(t => t.category === 'perk');
    expect(perks.filter(t => !TraitPerks.of(t) && !PerkText.row(t)).map(t => t.name)).toEqual([]);
    expect(PerkText.row(perks.find(t => t.name === 'Cleave')!)).toBe('a blow that fells one foe goes on into the next');
  });
});

// The level's perks asked as one choice, over their rows (OR-11884: "Take Blade focus" had stood among a shrine's rows
// with no word that it came of the level, nor that taking it put the other away).
describe('a level\'s perks', () => {
  const take = (choice: string) => ({ id: choice, label: `Take ${choice}`, does: 'take_perk', command: `take(${choice})`,
    binds: { choice } });
  const told = (perks: string[], who = 0) => PerkAsked.told({ party: ['Tilda', 'Edwy'].map((name, i) => ({ name,
    acts: i === who ? perks.map(take) : [] })) } as unknown as Screen, perks.map(p => ({ command: `take(${p})` })));
  it('are asked as a choice of one, and whose they are is said', () => {
    expect(told(['a', 'b'])).toBe('You have a perk to choose, one of these.');
    expect(told(['a'])).toBe('You have a perk to choose.');
    expect(told(['a', 'b'], 1)).toBe('Edwy has a perk to choose, one of these.');
    expect(told([])).toBeUndefined();
  });
});
