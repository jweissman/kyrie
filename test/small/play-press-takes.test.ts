import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';

// In play a press takes; a hold is asked only of a grave act (OR-10023; the owner's OR-1975: a touch that reads and a
// hold that takes are creation's). The careful reader's second run, P26 and P31-32: "Turn your back to the draught"
// (its act Press hold.) and the last match (Press long.) answered a first press with their aside alone and were taken
// at a second, gold rows that seemed to do nothing. An act's press holds its row only where the act is grave.
const pit = `
  Place pit "the pit" is room at 0, 0 underground.
  Action shelter(actor: group) "Turn your back to the draught" { Press hold. Requires true. Result "You crouch.". }
  Action last(actor: group) "Strike the last match" { Press long. Requires true. Result "It takes.". }
  Action leap(actor: group) "Leap into the well" { Press hold. Grave "There is no climbing back.".
    Requires true. Result "You fall.". }
  Company party "You" of 1 at pit.
  Goal false.`;
const rows = (t: Tiny): Choice[] => {
  const flat = (cs: Choice[]): Choice[] => cs.flatMap(c => [c, ...flat(c.children ?? [])]);
  return flat(ChoiceList.explore(t.screen).flatMap(s => s.choices));
};
describe('a row of play', () => {
  it('is taken at a press, unless its act is grave', async () => {
    const t = await Tiny.start(pit, { horizon: [], party: [{ name: 'Gytha', raceId: 'human', classId: 'ranger' }] });
    const press = (label: string) => rows(t).find(c => c.label === label)?.press;
    expect([press('Turn your back to the draught'), press('Strike the last match')]).toEqual([undefined, undefined]);
    expect(press('Leap into the well')).toEqual({ kind: 'hold', ms: 650, take: 'Leap into the well' });
  });
});
