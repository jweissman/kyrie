import { describe, expect, it } from 'bun:test';
import { ModuleParser, type KindsMade } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Canon } from '../../src/canon/canon';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import type { Ancestry } from '../../src/rules/catalog-schema';

// A people declared in Kyr (OR-8713;
// doc/architecture/mission-22/beta/design-people-in-kyr.md (archived: docs-prune-2026-12-28)): a module's People, in
// a perk's words, lowered by the setting to the record ancestries.json gives, and read by the making of a life through
// the campaign's catalog. The catalog's human, written so, is ancestries.json's human but for its prose and
// provenance (the encyclopedia's), and a life made of it is the life made of the JSON's, byte for byte.
const human = `People kyr_human "Human" playable from valley {
  Raise strength, dexterity, constitution, intelligence, wisdom, charisma by 1.
  Grant humanoid, adaptable, lineage_versatile.
  Take up warrior, mage, thief, cleric, bard, ranger, monk, mystic, commoner, noble.
}`;
const read = (text: string): KindsMade => ModuleParser.parseWithin(CanonVocabulary.context(),
  `Module peoples "Peoples" { ${text} }`).catalog!;
const prose = ['description', 'account', 'build', 'ages', 'source', 'combatRoles'];
const life = (a: Ancestry) => Object.fromEntries(Object.entries(a).filter(([k]) => !prose.includes(k)));
describe('a people in Kyr', () => {
  it('writes the catalog\'s human as ancestries.json has it, and a life of it is the same life', () => {
    const lowered = read(human).peoples!.kyr_human as Ancestry;
    expect(life(lowered)).toEqual(life(Canon.ancestries.human!));
    // The campaign's own human in place of the installation's: the same draws, the same life.
    const own = ItemCatalog.of({ peoples: { human: lowered } } as KindsMade);
    expect(own.ancestry('human')).toBe(lowered);
    const made = (catalog: ItemCatalog) => JSON.stringify(new Content('people-in-kyr').createCreature(catalog, 'ama',
      { name: 'Ama', raceId: 'human', classId: 'warrior' }));
    expect(made(own)).toBe(made(ItemCatalog.canon));
    // (Read, not passed over: a human of the campaign's that is stronger makes a stronger life.)
    const stronger = { ...lowered, attributes: { ...lowered.attributes, strength: 3 } };
    const strong = ItemCatalog.of({ peoples: { human: stronger } } as KindsMade);
    expect(JSON.parse(made(strong)).base.strength).toBe(JSON.parse(made(own)).base.strength + 2);
  });
  it('says the name it does not know, by what it was asked to be', () => {
    expect(() => read('People p "P" { Grant gills. }')).toThrow('People p: gills is no trait');
    expect(() => read('People p "P" { Take up astronaut. }')).toThrow('People p: astronaut is no calling');
    expect(() => read('People p "P" { Raise luck by 1. }')).toThrow('People p: luck is no quality');
    expect(() => read('People elf "Elf" { Grant humanoid. }')).toThrow('The people elf is already in the catalog');
  });
  it('lowers each statement to its field: born knowing, shut to, its names', () => {
    const p = read(`People scaled "Scaled" named as goblin described "Scaled folk." {
      Lower charisma by 1. Raise charisma by 2. Teach bite_and_blade. Never necromancer. Take up warrior. }`)
      .peoples!.scaled as Ancestry;
    expect(p).toMatchObject({ name: 'Scaled', nameGroup: 'goblin', description: 'Scaled folk.',
      attributes: { charisma: 1 }, techniques: ['bite_and_blade'], forbiddenTraits: ['necromancer'],
      classes: ['warrior'] });
    expect(p.playable).toBeUndefined();
  });
});
