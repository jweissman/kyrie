import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Guarded } from '../../src/presentation/guarded';

// A band beyond the company said as many (OR-10191; impatient-presser-v3-1, P79: "The adit: the goblins is beyond it").
describe('a keeper beyond the company, said', () => {
  it('is said as many where the band is', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room.
      Company party "You" of 1 at yard.
      Person wolves "the wolves" at yard { Role "grey wolves". Species wolf. Level 1. Numbers 3. Pronouns they. }
      Person boar "the boar" at yard { Role "a boar". Species boar. Level 1. }
      Goal false.`, { horizon: ['inhabitants'] });
    expect([Guarded.many(t.campaign, 'the wolves'), Guarded.many(t.campaign, 'the boar')]).toEqual([true, false]);
    expect(Guarded.said('the adit', 'the wolves', { many: true }))
      .toBe('The adit: the wolves are beyond it, and beyond the company as it is; more hands, or more seasoning, first.');
  });
  // The page had called a fight beyond the company whose own row said that the company would likely win it.
  it('is said to be beyond the company only where its own reckoning says so, else one you could fall in', async () => {
    const said = new Map<boolean, Set<string>>();
    for (const foes of ['Level 1. Numbers 2.', 'Level 1. Numbers 3.', 'Level 1. Numbers 4.', 'Level 3. Numbers 6.']) {
      const t = await Tiny.start(`
        Place yard "the yard" is room. Place stope "the long stope" is room.
        Passage arch "the arch" is path between yard and stope.
        Company party "You" of 2 at yard. Initially Assert been(party, stope).
        Person goblins "the goblins" at stope { Role "goblins". Species goblin. ${foes} Pronouns they. }
        Goal false.`, { horizon: ['inhabitants'], party: ['Alma', 'Bron'].map(name =>
        ({ name, raceId: 'human', classId: 'warrior' })) });
      const beyond = DangerSense.beyond(t.campaign, 't__goblins'), keeper = Guarded.beyond(t.campaign, 't__stope');
      if (keeper) {
        said.set(beyond, (said.get(beyond) ?? new Set()).add(Guarded.at(t.campaign, { room: 't__stope', here: 't__yard' }, keeper)));
      }
    }
    expect(Object.fromEntries([...said].map(([k, v]) => [k, [...v]]))).toEqual({
      false: ['The long stope: the goblins are beyond it, and you could fall in that fight; more hands, or more seasoning, first.'],
      true: ['The long stope: the goblins are beyond it, and beyond the company as it is; more hands, or more seasoning, first.'] });
  }, 60000);
});
