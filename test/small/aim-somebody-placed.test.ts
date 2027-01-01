import { describe, expect, it } from 'bun:test';
import { PlayerView } from '../../src/presentation/player-view';
import { Tiny } from '../support/tiny';

// An aim whose end is somebody's being in a place is led to by what takes them there, and by what that waits on, as
// any other end is (OR-12077; DR-470). Where the company is, every way changes, and no act had been read as bringing
// about where anyone is: a favour in Tethys was written for a fact of its own instead (kept(dova)).
const dock = (end: string) => `
  Place town "the town" is settlement.
  Place square "the square" is room within town outdoors.
  Place office "the harbour office" is room within town.
  Place quay "the quay" is room within town outdoors.
  Passage step "the step" is path between square and office.
  Passage hard "the hard" is path between square and quay.
  Person dova "Dova" at square { Role "an engineer". Ancestry human. Peaceable. }
  Relation asked(group).
  Entity berth: fact "Berth nine is empty.".
  Query aboard() means at(dova, quay).
  Company party "You" of 1 at square.
  Action read "Read the berth book" at office { Requires not knows(actor, berth). Time 1.
    On success { Assert knows(actor, berth). } Result "Berth nine is empty.". }
  Action send "Have Dova sent to the quay" at office { Requires knows(actor, berth) and not at(dova, quay). Time 1.
    On success { Assert at(dova, quay). } Result "She goes.". }
  Action sweep "Sweep the office floor" at office { Time 1. Result "Swept.". }
  Objective berth when not asked(party) until ${end} toward office "Get Dova to the quay.".
  Goal false.`;
const led = (t: Tiny) => t.look().gold.map(a => a.label);
const press = (t: Tiny, name: string) =>
  t.perform(PlayerView.choices(t.campaign).find(c => c.choice.name === name)!.choice.id);
describe('an aim for somebody\'s being in a place', () => {
  for (const end of ['at(dova, quay)', 'aboard()']) {
    it(`is led by the act that waits, then by the one that takes them there, and is met (until ${end})`, async () => {
      const t = await Tiny.start(dock(end), { horizon: ['services', 'needs', 'probing'], follow: 'berth', unread: true });
      await t.perform('go(party,t__step,t__square,t__office)');
      expect(led(t)).toEqual(['Read the berth book']);
      await press(t, 'Read the berth book');
      expect(led(t)).toEqual(['Have Dova sent to the quay']);
      await press(t, 'Have Dova sent to the quay');
      expect((t.campaign.history.at(-1)!.consequences ?? []).flatMap(c => c.kind === 'aim' ? [[c.aim, c.ended]] : []))
        .toEqual([['t__berth', 'met']]);
    });
  }
});
