import { describe, expect, it } from 'bun:test';
import { Canon, FantasyRules } from '../../src/canon/canon';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { Bestiary, type BestiaryDomain } from '../../src/ports/bestiary';
import { Summoning } from '../../src/summoning';

// The runtime asks the creatures, their temperaments and the kinds of country they live in through a port the setting
// answers (platform separation's stage 3, canon-ports.md: the fantasy rules' own, bodies and creatures first): the
// fantasy rules answer from the canon where it is loaded; a made-up bestiary (a ship's, whose only country is the hold)
// answers the same rules within its own scope, and the canon's answer is untouched after.
const fantasy = FantasyRules.bestiary!;
const hold: BestiaryDomain = { ...fantasy, habitats: () => ({ hold: { name: 'the hold', sites: ['cargo'] } }) };
const ship: InstalledDomain = { ...FantasyRules, id: 'ship', bestiary: hold };
describe('the bestiary port', () => {
  it('is the fantasy rules\' canon where the canon is loaded', () => {
    const id = Canon.catalogued[0]!;
    expect(Bestiary.creature(id)).toBe(Canon.creature(id));
    expect(Bestiary.catalogued).toEqual(Canon.catalogued);
    expect(Bestiary.temperament(id)).toBe(Canon.temperament(id));
    expect([Bestiary.isSpecies(id), Bestiary.isSpecies('no-such-kind'), Bestiary.resolve('no-such-kind')])
      .toEqual([Canon.isSpecies(id), false, 'no-such-kind']);
    expect([Bestiary.habitats, Bestiary.species, Bestiary.variations, Bestiary.plants])
      .toEqual([Canon.habitats, Canon.species, Canon.variations, Canon.plants]);
  });
  it('answers the runtime\'s rules from the installation in scope, and leaves the canon\'s as it was', () => {
    const before = Summoning.habitat('urban');
    expect(Installed.within(ship, () => [Summoning.habitat('cargo'), Summoning.habitat('forest')]))
      .toEqual(['hold', undefined]);
    expect(Summoning.habitat('urban')).toBe(before);
  });
  it('says so of an installation that brings none', () => {
    expect(() => Installed.within({ id: 'allotment' }, () => Summoning.habitat('forest')))
      .toThrow(/allotment installs no bestiary/);
  });
});
