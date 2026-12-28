import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Words to a band whose failure is a fight are led first only where they are likely to come off. At a toss they are the
// player's to choose, whatever the fight would come to: s4's thief, three beside her, was led to ask the goblins of the
// adit to let her by, at an even chance and one try, before the blow at a band the company should beat (OR-13194;
// OR-2091 for a band that could end her, test/features/conflict/words-at-a-cost).
const ford = 'when not knows(party, word)', let_by = 'when not tolerates(man, party)';
const at = async (callings: string[], aim = ford) => {
  const t = await Tiny.start(`
    Place bank "the bank" is room outdoors. Place ford "the ford" is room outdoors.
    Passage slope "the slope" is path between bank and ford taking 1 minute.
    Person man "the ferryman" at ford { Role "a thin man with a stick". Ancestry human. Calling commoner. Level 1.
      Numbers 1. Temperament territorial. Lair ford. }
    Entity word: fact "What was dropped at the ford".
    Objective aim ${aim} toward ford "See about the ford.".
    Company party "You" of ${callings.length} at bank.
    Goal false.`, { horizon: ['inhabitants', 'canon'], party: callings.map((classId, i) =>
    ({ name: ['Wren', 'Ash', 'Bryn'][i]!, raceId: 'human', classId })) });
  await t.follow('aim').perform('go(t__slope,t__ford)');
  return { acts: t.glance.acts.filter(a => a.subject === 't__man').map(a => [a.label, !!a.continues]),
    said: t.glance.continuance?.said };
};
const asked = (odds: string) => `Ask the ferryman to let you by · ${odds} · one try`, blow = 'Attack the ferryman';
describe('words at a toss, whose failure is a fight', () => {
  it('come after the blow at a band the company should beat, and are never the aim\'s gold', async () => {
    expect(await at(['warrior', 'thief', 'cleric'])).toEqual({
      acts: [[blow, false], [asked('Ash tries it · an even chance'), false]],
      said: 'The ferryman warns you off here, but does not bar the way out.' });
  });
  it('are led first, and gold, where they are likely to come off', async () => {
    expect((await at(['bard', 'warrior', 'thief'])).acts).toEqual([[asked('likely'), true], [blow, false]]);
  });
  it('are led first at any odds where the aim waits on what they win', async () => {
    expect((await at(['warrior', 'thief'], let_by)).acts)
      .toEqual([[asked('Ash tries it · an even chance'), true], [blow, false]]);
  });
});
