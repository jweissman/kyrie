import { describe, expect, it } from 'bun:test';
import { PlayerView } from '../../src/presentation/player-view';
import { Tiny } from '../support/tiny';

// How an aim ended, on the record of the act that ended it, and said by the page from there (OR-11552, DR-469): done,
// as what its author says it is for comes about; past doing, as what it stood on goes; and of one set aside, nothing,
// for no act did it. Each the same with its conditions written out and by their names.
const beacon = (aim: string) => `
  Place gate "the gate" is settlement.
  Place leads "the leads" is room within gate outdoors.
  Company party "You" of 1 at leads.
  Relation lit(place). Relation posted(place).
  Initially Assert posted(gate).
  Query beaconLit() means lit(leads).
  Query watchKept() means posted(gate).
  Action light "Light the beacon" at leads { Requires not lit(leads). Time 1.
    On success { Assert lit(leads). } Result "It burns.". }
  Action dismiss "Send the watch home" at leads { Requires posted(gate). Time 1.
    On success { Retract posted(gate). } Result "They go down singing.". }
  Objective signal when ${aim} toward leads "Light the beacon for the watch.".
  Goal false.`;
const spelt = { written: 'posted(gate) until lit(leads)', named: 'watchKept() until beaconLit()' };
const ended = (t: Tiny) => (t.campaign.history.at(-1)!.consequences ?? [])
  .flatMap(c => c.kind === 'aim' ? [[c.aim, c.ended, c.by]] : []);
const after = async (aim: string, act: string, follow = true) => {
  const t = await Tiny.start(beacon(aim), { horizon: ['services', 'needs', 'probing'] });
  t.follow(follow ? 'signal' : undefined);
  await t.perform(PlayerView.choices(t.campaign).find(c => c.choice.name === act)!.choice.id);
  return { ended: ended(t),
    said: (t.leaf.exchange?.lines ?? []).map(l => l.text).filter(l => /aim/i.test(l)) };
};
describe('an aim ended, written out and by its names', () => {
  for (const [how, aim] of Object.entries(spelt)) {
    it(`is met by what it is for, and by nothing else (${how})`, async () => {
      expect(await after(aim, 'Light the beacon')).toEqual({ ended: [['t__signal', 'met', 't__lit(t__leads)']],
        said: ['Your aim is met.'] });
    });
    it(`lapses as what it stood on goes, and is never said met (${how})`, async () => {
      expect(await after(aim, 'Send the watch home')).toEqual({ ended: [['t__signal', 'lapsed', 't__posted(t__gate)']],
        said: ['Your aim is past doing.'] });
    });
    it(`set aside, is said nothing of, whatever becomes of it (${how})`, async () => {
      expect((await after(aim, 'Light the beacon', false)).said).toEqual([]);
      expect((await after(aim, 'Send the watch home', false)).said).toEqual([]);
    });
  }
});
// The aim and the milestone that turn on one thing, either of them by its name: with only one named, the aim was gone
// and nothing said.
describe('an aim met by a milestone', () => {
  const pin = (aim: string, milestone: string) => `
    Place top "the head of the shaft" is room outdoors.
    Item pin "your sister's cloak-pin" is cloak_pin at top.
    Company party "You" of 1 at top.
    Query found() means carries(party, pin).
    Objective gone when not ${aim} toward top "Search {top} for any sign of her.".
    Milestone m_pin "found your sister's cloak-pin" worth 100 when ${milestone}.
    Goal false.`;
  for (const [aim, milestone] of [['carries(party, pin)', 'carries(party, pin)'], ['found()', 'carries(party, pin)'],
    ['carries(party, pin)', 'found()'], ['found()', 'found()']] as const) {
    it(`is said to be met: the aim until ${aim}, the milestone when ${milestone}`, async () => {
      const t = (await Tiny.start(pin(aim, milestone), { horizon: ['belongings'] })).follow('gone');
      await t.perform('take_item(t__pin,t__member_party_1)');
      expect(ended(t)).toEqual([['t__gone', 'met', 't__m_pin']]);
      expect((t.leaf.exchange?.lines ?? []).map(l => l.text)).toContain('Your aim is met.');
    });
  }
});
