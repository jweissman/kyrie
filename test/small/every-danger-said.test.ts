import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Whatever here could be fought is said to be here (OR-12448): at pufopude's sluice "Attack the frogs" stood first of
// the rows, and the page told only of the eels that had come in after the company.
const sluice = `
  Place hall "the hall" is room outdoors.
  Place basin "the sluice" is room outdoors.
  Passage race "the race" is path between hall and basin.
  Person eels "the eels" at basin { Role "eels". Level 1. Species wolf. Temperament wary. }
  Person frogs "the frogs" at basin { Role "frogs". Level 1. Species rat. Temperament wary. }
  Person dead "the restless dead" at basin { Role "the dead". Numbers 2. Level 9. Species zombie. Temperament wary. }
  Company party "You" of 1 at hall.
  Goal false.`;
it('says every danger here, not the first alone', async () => {
  const t = await Tiny.start(sluice, { horizon: ['conflict', 'inhabitants'],
    party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }], unread: true });
  await t.perform('go(t__race,t__basin)');
  const fought = t.screen.people.filter(p => p.reckoning).map(p => p.name.split(', ')[0]!);
  expect(fought).toEqual(['the eels', 'the frogs', 'the restless dead']);
  for (const who of fought) { expect(t.glance.life?.text).toMatch(new RegExp(`${who} (is|are) here`, 'i')); }
  // And of those the company could not fight, that it could not (OR-13856).
  expect(t.glance.need).toEqual(['The restless dead are more than you can take.']);
});
