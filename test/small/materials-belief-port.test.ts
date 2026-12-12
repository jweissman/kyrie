import { describe, expect, it } from 'bun:test';
import { Canon, FantasyRules } from '../../src/canon/canon';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { Materials, type MaterialsDomain } from '../../src/ports/materials';
import { Belief, type BeliefDomain } from '../../src/ports/belief';
import { ItemCatalog } from '../../src/item-catalog';

// The runtime asks what things are made of and what the gods are of through ports the setting answers (platform
// separation's stage 3, canon-ports.md: the fantasy rules' own, after the bestiary): the fantasy rules answer from
// the canon where it is loaded; a made-up setting (a forge whose only stuff is moonsteel, a chapel of one domain)
// answers the same rules within its own scope, and the canon's answer is untouched after.
const forge: MaterialsDomain = {
  material: id => id === 'moonsteel' ? { name: 'moonsteel', kind: 'metal', hardness: 7, looks: 'pale',
    source: {}, passes: 'silver' } : undefined,
};
const chapel: BeliefDomain = { domain: id => id === 'tide' ? { ...Canon.domains.light!, name: 'Tide' } : undefined };
const elsewhere: InstalledDomain = { ...FantasyRules, id: 'elsewhere', materials: forge, belief: chapel };
describe('the materials and belief ports', () => {
  it('are the fantasy rules\' canon where the canon is loaded', () => {
    expect(Materials.of('silver')).toBe(Canon.materials.silver);
    expect([Materials.known('iron'), Materials.known('mithril'), Materials.known('toString')]).toEqual([true, false, false]);
    expect(Belief.domain('light')).toBe(Canon.domains.light);
    expect(Belief.domain('constructor')).toBeUndefined();
  });
  it('answer the runtime\'s rules from the installation in scope, and leave the canon\'s as they were', () => {
    const tags = () => ItemCatalog.canon.weapon('longsword', undefined, 'moonsteel').tags ?? [];
    expect(tags()).not.toContain('silver');
    expect(Installed.within(elsewhere, () => [tags().includes('silver'), Belief.domain('tide')?.name,
      Belief.domain('light')])).toEqual([true, 'Tide', undefined]);
    expect(Belief.domain('light')).toBe(Canon.domains.light);
  });
  it('say so of an installation that brings none', () => {
    expect(() => Installed.within({ id: 'allotment' }, () => Materials.of('iron'))).toThrow(/allotment installs no materials/);
    expect(() => Installed.within({ id: 'allotment' }, () => Belief.domain('light'))).toThrow(/allotment installs no belief/);
  });
});
