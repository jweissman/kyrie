import { describe, expect, it } from 'bun:test';
import { Content } from '../../../src/content';
import { CreatureStore } from '../../../src/creature-store';
import { ItemCatalog } from '../../../src/item-catalog';
import { Battle } from '../../../src/battle';
import { BandMatch } from '../../../src/rules/band-match';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › Fights that cost (OR-7545, the danger
// round of 5 December): the deep's dwellers are written for a company of one, and the reference loop's first cold
// round met them with three warriors, so most bands were dead before they swung (the life's low 89%). A band is read
// against the company at the fight's start (BandMatch, in Battle.encounter and so in its forecast): kin of its own
// are added for a company of more than one, never past deadly for the company's size and level, and none for one.
const content = new Content('bands-matched');
const make = (id: string, raceId: string, team: 'fighters' | 'goblins', classId?: string) =>
  content.createCreature(ItemCatalog.canon, id, { raceId, level: 1, ...classId ? { classId } : {} });
const company = (n: number) => Array.from({ length: n }, (_, i) => make(`w${i}`, 'human', 'fighters', 'warrior'));
const band = () => ['b0', 'b1'].map(id => make(id, 'beetle', 'goblins'));
const fight = (n: number, seed = 'matched') => {
  const ours = company(n), foes = band();
  const store = new CreatureStore(ItemCatalog.canon, [...ours, ...foes]);
  return Battle.encounter(store, [...ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
    ...foes.map(c => ({ creatureId: c.id, team: 'goblins' as const }))], { seed, match: f => BandMatch.matched(f), rehearsed: true });
};
const foes = (b: Battle) => b.view.combatants.filter(f => f.team !== 'fighters');
describe('Conflict › Fights that cost', () => {
  it('matches the band to a company of one, two and three: the same for one, more of its kind for more', () => {
    const counts = [1, 2, 3].map(n => foes(fight(n)).length);
    expect(counts).toEqual([2, 3, 6]);
    expect(counts[1]).toBeGreaterThan(counts[0]!);
    expect(counts[2]).toBeGreaterThan(counts[1]!);
    // The kin are the band's own kind, at their full strength.
    expect(foes(fight(3)).every(f => f.raceId === 'beetle' && f.hp === f.maxHp)).toBe(true);
  });
  it('never sets a band past deadly for the company\'s size and level', () => {
    for (const n of [2, 3, 4]) {
      const matched = foes(fight(n)), levels = Array.from({ length: n }, () => 1);
      expect(BandMatch.adjusted(matched, n)).toBeLessThanOrEqual(BandMatch.threshold(levels, 3));
    }
  });
  it('is the same band in a replay and in a fight of another seed: nothing is drawn', () => {
    expect(foes(fight(3, 'a')).map(f => f.id)).toEqual(foes(fight(3, 'b')).map(f => f.id));
  });
  it('leaves a fight not read against its company (an arena\'s) as it was', () => {
    const ours = company(3), them = band(), store = new CreatureStore(ItemCatalog.canon, [...ours, ...them]);
    const b = Battle.encounter(store, [...ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
      ...them.map(c => ({ creatureId: c.id, team: 'goblins' as const }))], { seed: 'arena', rehearsed: true });
    expect(foes(b).length).toBe(2);
  });
});
