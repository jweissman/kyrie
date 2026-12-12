import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { CanonRuntime } from '../../src/canon/canon-runtime';
import { FantasyCreatures } from '../../src/canon/fantasy-creatures';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { Creatures } from '../../src/ports/creatures';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import variants from '../../data/catalog/orsino/variants.json';

// The content makes a creature by asking a port the setting answers (the lead's decision of 15 December, OR-8590:
// the runtime keeps the generic Creature, SRD/Orsino an installable domain beside it): the fantasy rules' peoples,
// conditions, abilities and sized arms where the canon is loaded; an installation's own within its scope (one where
// no people may begin a life); one that brings none refused by name.
const root = (): InstalledDomain => Installed.current();
describe('the creatures port', () => {
  it('is the fantasy rules\' where the canon is loaded', () => {
    expect(Creatures.ancestry('human')).toBe(Canon.ancestries.human);
    expect([Creatures.ancestry('constructor'), Creatures.ancestry('wolf')]).toEqual([undefined, undefined]);
    const playable = Object.entries(Canon.ancestries).filter(([, a]) => a.playable).map(([id]) => id);
    expect(Content.playableRaces).toEqual(playable);
    expect(Content.statuses).toBe(CanonRuntime.statusTable());
    expect(Content.abilities).toBe(CanonRuntime.arena());
    expect(Creatures.wielded('halfling', 'longsword')).toBe(CanonRuntime.wielded('halfling', 'longsword'));
    expect(Creatures.variants).toBe(variants as unknown as typeof Creatures.variants);
  });
  it('is the installation\'s in scope, and the canon\'s after', () => {
    const none: InstalledDomain = { ...root(), id: 'no-heirs',
      creatures: { ...FantasyCreatures.domain, playable: () => [] } };
    expect(Installed.within(none, () => Content.playableRaces)).toEqual([]);
    expect(Content.playableRaces.length).toBeGreaterThan(0);
  });
  it('says so of an installation that brings none', () => {
    const bare: InstalledDomain = { ...root(), id: 'allotment', creatures: undefined };
    expect(() => Installed.within(bare, () => new Content('seed').createCreature(ItemCatalog.canon, 'x',
      { classId: 'warrior', raceId: 'human' }))).toThrow(/allotment installs no creatures/);
  });
});
