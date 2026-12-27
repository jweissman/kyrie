import { describe, expect, it, spyOn } from 'bun:test';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';

// A fight's reckoning made after its frame has gone (DangerSense.later, OR-1351) is made only while the host still
// waits on that fight: one gone on from (its turn answered, the fight over, a new game begun) had been reckoned anew
// with its fighters let go of, and thrown "Invalid combatant" between commands (test/compositions, red main after
// OR-1451).
describe('a fight reckoned later', () => {
  it('is not reckoned once the host has gone on from it', async () => {
    const battle = {} as Battle;
    const known = spyOn(DangerSense, 'known').mockReturnValue({ fresh: false });
    const of = spyOn(DangerSense, 'of').mockImplementation(() => { throw new Error('Invalid combatant'); });
    let moved = 0;
    DangerSense.later(battle, () => { moved++; }, () => false);
    await new Promise(resolve => setTimeout(resolve, 5));
    expect([of.mock.calls.length, moved]).toEqual([0, 0]);
    of.mockReturnValue({ text: 'new' } as ReturnType<typeof DangerSense.of>);
    DangerSense.later(battle, () => { moved++; }, () => true);
    await new Promise(resolve => setTimeout(resolve, 5));
    expect(moved).toBe(1);
    known.mockRestore(); of.mockRestore();
  });
});

// "The hounds are in there. the pedlar reckons they are more than the company can take" (returner-v3-1, P228:
// OR-12397).
describe('a fight reckoned by another of the company', () => {
  it('is told in a sentence that begins as one, whatever they are called', () => {
    const content = new Content('pedlar'), catalog = ItemCatalog.canon;
    const [you, pedlar] = [['Ilse', 1], ['the pedlar', 5]].map(([name, level], i) => content.createCreature(
      catalog, `c${i}`, { name: String(name), raceId: 'human', classId: 'warrior', level: Number(level) }));
    const foe = content.createCreature(catalog, 'g', { raceId: 'goblin' });
    const battle = Battle.encounter(new CreatureStore(catalog, [you!, pedlar!, foe]), [you!, pedlar!, foe]
      .map(c => ({ creatureId: c.id, team: c === foe ? 'goblins' as const : 'fighters' as const })), { seed: 'pedlar' });
    expect(DangerSense.of(battle)?.text).toMatch(/^The pedlar reckons /);
  });
});
