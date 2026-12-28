import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim that leads nowhere the company knows of is no row to take up: it is held, and in the Notes. The Rì's
// commission found on the first town's green, "Resolve to slay Hrasc" was the page's first row, and taken up, the page
// said only that nothing there bore on it.
const country = (aims: string) => `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place smithy "the smithy" is room within town indoors.
  Passage smithy_door "the smithy door" is door between yard and smithy.
  Company party "You" of 1 at yard.
  Relation heard(group). Relation slain(group).
  ${aims}
  Goal false.`;
const dragon = 'Objective slay when not slain(party) until slain(party) "Slay Hrasc, the dragon of the high country."';
const smithy = 'Objective ask when not heard(party) toward smithy "Ask at {smithy}."';
const offered = async (...aims: string[]) => {
  const t = await Tiny.start(country(aims.map(a => `${a}.`).join('\n')), { horizon: ['services'],
    party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
  return t.glance.acts.filter(a => a.aim).map(a => a.label);
};
describe('the aim offered to be taken up', () => {
  it('is one that leads somewhere, never one held first that leads nowhere', async () => {
    expect(await offered(dragon, smithy)).toEqual(['Set out to ask at the smithy']);
  });
  it('is none where the only one held leads nowhere', async () => {
    expect(await offered(dragon)).toEqual([]);
  });
});
