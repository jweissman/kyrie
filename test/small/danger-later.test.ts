import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { DangerSense } from '../../src/presentation/danger-sense';
import { FightBudget } from '../../src/presentation/fight-budget';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';

// A fight's reckoning made after its frame has gone (DangerSense.later, OR-1351) is made only while the host still
// waits on that fight: one gone on from (its turn answered, the fight over, a new game begun) had been reckoned anew
// with its fighters let go of, and thrown "Invalid combatant" between commands (test/compositions, red main after
// OR-1451).
// What a case that fails has put in the place of a reckoning is taken away all the same: the next had been told "new".
afterEach(() => { mock.restore(); });
describe('a fight reckoned later', () => {
  it('is not reckoned once the host has gone on from it', async () => {
    const battle = {} as Battle;
    spyOn(DangerSense, 'known').mockReturnValue({ fresh: false });
    const of = spyOn(DangerSense, 'of').mockImplementation(() => { throw new Error('Invalid combatant'); });
    let moved = 0;
    DangerSense.later(battle, () => { moved++; }, () => false);
    await new Promise(resolve => setTimeout(resolve, 5));
    expect([of.mock.calls.length, moved]).toEqual([0, 0]);
    of.mockReturnValue({ text: 'new' } as ReturnType<typeof DangerSense.of>);
    DangerSense.later(battle, () => { moved++; }, () => true);
    await new Promise(resolve => setTimeout(resolve, 5));
    expect(moved).toBe(1);
  });
  // Whole, it was 1.2 s and up to 3.3 of a mage's fight at the eleventh level, and a press made meanwhile waited for it
  // (OR-13663): what is asked between two steps is answered between them, and the standing is still told once. The
  // clock stands still: a step's eight milliseconds were gone after one fight of three on a runner with much to do.
  it('is reckoned a step at a time, and gives way to a press between them', async () => {
    const at = performance.now();
    spyOn(performance, 'now').mockReturnValue(at);
    spyOn(DangerSense, 'known').mockReturnValue({ fresh: false });
    let left = 8, moved = 0;
    const of = spyOn(DangerSense, 'of').mockImplementation(() => {
      for (; left; left--) { FightBudget.play(); }
      return { text: 'new' } as ReturnType<typeof DangerSense.of>;
    });
    DangerSense.later({} as Battle, () => { moved++; }, () => true);
    const pressed = await new Promise<number>(resolve => setTimeout(() => { resolve(left); }, 0));
    expect(pressed).toBe(5);
    for (let i = 0; i < 20 && !moved; i++) { await new Promise(resolve => setTimeout(resolve, 1)); }
    expect([left, moved, of.mock.calls.length]).toEqual([0, 1, 3]);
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
