import { describe, expect, it } from 'bun:test';
import { PlayerView } from '../../src/presentation/player-view';
import { Tiny } from '../support/tiny';

// How an aim ended, on the record of the act that ended it, and said by the page from there (OR-11552, DR-470): done,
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
        said: ['Your aim is past doing: light the beacon for the watch.'] });
    });
    it(`set aside, is said nothing of, whatever becomes of it (${how})`, async () => {
      expect((await after(aim, 'Light the beacon', false)).said).toEqual([]);
      expect((await after(aim, 'Send the watch home', false)).said).toEqual([]);
    });
  }
});
// Its author not saying, its end is the one thing its condition denies: met as the act brings that about, by its own
// hand or by a rule that answers it, and said nothing of where the hour brought it or its guard went (OR-13180:
// a lamp hung, a man brought home and a road asked after had each ended with "Your aim is over: …").
describe('an aim that denies one thing, and says no more', () => {
  const one = (aim: string, rule = '') => beacon(aim).replace('Goal false.', `Relation smoke(place). ${rule} Goal false.`);
  const by = async (kyr: string, act: string) => {
    const t = (await Tiny.start(kyr, { horizon: ['services', 'needs', 'probing'] })).follow('signal');
    await t.perform(PlayerView.choices(t.campaign).find(c => c.choice.name.startsWith(act))!.choice.id);
    return { ended: ended(t), said: (t.leaf.exchange?.lines ?? []).map(l => l.text).filter(l => /aim/i.test(l)) };
  };
  const over = { ended: [], said: ['Your aim is over: light the beacon for the watch.'] };
  for (const aim of ['posted(gate) and not lit(leads)', 'watchKept() and not beaconLit()']) {
    it(`is met by that, brought about by the act: ${aim}`, async () => {
      expect(await by(one(aim), 'Light the beacon')).toEqual({ ended: [['t__signal', 'met', 't__lit(t__leads)']],
        said: ['Your aim is met.'] });
    });
    it(`is only over where its guard goes: ${aim}`, async () => {
      expect(await by(one(aim), 'Send the watch home')).toEqual(over);
    });
  }
  it('is met by what a rule does in answer to the act, and not by what a rule does at its hour', async () => {
    const smoke = (when: string) => one('posted(gate) and not smoke(leads)',
      `Rule rises when ${when} and not smoke(leads) { Assert smoke(leads). }`);
    expect((await by(smoke('lit(leads)'), 'Light the beacon')).ended).toEqual([['t__signal', 'met', 't__smoke(t__leads)']]);
    expect(await by(smoke('watch(clock) >= 1'), 'Light the beacon')).toEqual(over);
  });
  it('is only over where it denies two things, and its author has not said which it is for', async () => {
    expect(await by(one('posted(gate) and not lit(leads) and not smoke(leads)'), 'Light the beacon')).toEqual(over);
  });
});
// Another taken up while the first may still be done: no act ended it, so nothing is said of it nor kept; and taken up
// again it is led as it was, and met (the review of 26 December, DR-471).
describe('an aim set aside for another, and taken up again', () => {
  for (const [how, aim] of Object.entries(spelt)) {
    it(`is as it was, and is met (${how})`, async () => {
      const t = (await Tiny.start(beacon(aim).replace('Goal false.', `Objective rest when not rested() toward gate
        "Rest at the gate.". Relation rested(). Goal false.`), { horizon: ['services', 'needs', 'probing'] })).follow('signal');
      const led = () => t.look().glance.acts.filter(a => a.continues).map(a => a.label);
      const first = led();
      expect(first).toEqual(['Light the beacon']);
      const kept = t.campaign.history.length;
      t.follow('rest');
      expect([t.campaign.history.length, (t.screen.aims ?? []).map(a => a.id).sort()])
        .toEqual([kept, ['t__rest', 't__signal']]);
      t.follow('signal');
      expect(led()).toEqual(first);
      await t.perform(PlayerView.choices(t.campaign).find(c => c.choice.name === 'Light the beacon')!.choice.id);
      expect(ended(t)).toEqual([['t__signal', 'met', 't__lit(t__leads)']]);
    });
  }
});
// Two steps of one errand, each an aim for the same end: the first is led on to the second, which is followed in its
// place; nothing is lost by it, whatever the two are called (OR-12076; Dova Osei's favour in Tethys had read "Your aim
// is past doing" as she was spoken to).
describe('an aim led on to the next step of its errand', () => {
  const errand = (first: string, second: string) => `
    Place gate "the gate" is settlement.
    Place leads "the leads" is room within gate outdoors.
    Company party "You" of 1 at leads.
    Relation asked(). Relation lit(place).
    Query beaconLit() means lit(leads).
    Action ask "Ask for the key" at leads { Requires not asked(). Time 1.
      On success { Assert asked(). } Result "It is in your hand.". }
    Action light "Light the beacon" at leads { Requires asked() and not lit(leads). Time 1.
      On success { Assert lit(leads). } Result "It burns.". }
    Objective key when not asked() until ${first} toward leads "Ask for the key of the beacon.".
    Objective signal when asked() until ${second} toward leads "Light the beacon for the watch.".
    Goal false.`;
  for (const [first, second] of [['lit(leads)', 'lit(leads)'], ['beaconLit()', 'lit(leads)'],
    ['beaconLit()', 'beaconLit()']] as const) {
    it(`is not lost, and the next is followed: ${first}, ${second}`, async () => {
      const t = (await Tiny.start(errand(first, second), { horizon: ['services', 'needs', 'probing'] })).follow('key');
      const press = (name: string) => t.perform(PlayerView.choices(t.campaign)
        .find(c => c.choice.name === name)!.choice.id);
      const said = () => (t.leaf.exchange?.lines ?? []).map(l => l.text).filter(l => /aim/i.test(l));
      await press('Ask for the key');
      expect(ended(t)).toEqual([['t__key', 'led-on', 't__signal']]);
      expect(said()).toEqual(['Your aim now: Light the beacon for the watch.']);
      await press('Light the beacon');
      expect(ended(t)).toEqual([['t__signal', 'met', 't__lit(t__leads)']]);
      expect(said()).toEqual(['Your aim is met.']);
    });
  }
});
// One that goes on without a thing, the thing taken up and to be dealt with first: it waits, and is not past doing
// ("Your aim is past doing: go through the broken wall", as the founder's silver was gathered up beside it, and the
// broken wall among the company's aims thirty pages on: returner-v3-3, P49 and P82; OR-13478).
describe('an aim put off by what is taken up', () => {
  const vault = (sell: string) => `
    Place top "the vault" is room outdoors. Place deep "the old workings" is room outdoors.
    Passage wall "the broken wall" is path between top and deep.
    Item cup "a silver cup" is cloak_pin at top. Company party "You" of 1 at top.
    Relation sold(item). Query laden() means carries(party, cup).
    Objective on when not laden() and not been(party, deep) until been(party, deep) toward deep "Go through the broken wall.".
    ${sell} Goal false.`;
  const taken = async (sell: string) => {
    const t = (await Tiny.start(vault(sell), { horizon: ['belongings'] })).follow('on');
    await t.perform('take_item(t__cup,t__member_party_1)');
    return { ended: ended(t).map(e => e.slice(0, 2)),
      said: (t.leaf.exchange?.lines ?? []).map(l => l.text).filter(l => /aim/i.test(l)) };
  };
  it('waits, where another aim is held for that thing, and is past doing where none is', async () => {
    expect(await taken('Objective sell when laden() until sold(cup) toward top "Sell the cup.".')).toEqual({
      ended: [['t__on', 'put-off']], said: ['Your aim waits: go through the broken wall. Your aim now: Sell the cup.'] });
    expect(await taken('')).toEqual({ ended: [['t__on', 'lapsed']],
      said: ['Your aim is past doing: go through the broken wall.'] });
  });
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
// An aim to go out to somebody about their trouble, met by hearing of it from them: "Your aim is met." had stood under
// their good day, in three of eight led lives, with the trouble not yet spoken of (OR-12972).
describe('an aim to go to somebody about their trouble', () => {
  it('is met when they tell it, and not by their greeting', async () => {
    const t = (await Tiny.start(`
      Place hut "the hut" is room indoors.
      Company party "You" of 1 at hut.
      Person fisher "Ivel" at hut { Role "a fisher". Ancestry human. Peaceable. Pronouns he. }
      Entity trouble: fact "A green lamp hung over the door, and is gone.".
      Topic fisher_lamp with fisher "Ask Ivel about the lamp" when true once { Says "'It is gone,' says Ivel.".
        On discuss { Assert knows(party, trouble). Assert toldBy(party, fisher, trouble). } }
      Objective out when not heardFrom(party, fisher) toward hut "Go out to Ivel about the green lamp.".
      Goal false.`, { horizon: [] })).follow('out');
    const said = () => (t.leaf.exchange?.lines ?? []).map(l => l.text).filter(l => /aim/i.test(l));
    const press = (name: string) => t.perform(PlayerView.choices(t.campaign)
      .find(c => c.choice.name.startsWith(name))!.choice.id);
    await press('Talk to Ivel');
    expect([ended(t), said()]).toEqual([[], []]);
    await press('Ask Ivel about the lamp');
    expect(ended(t).map(e => e.slice(0, 2))).toEqual([['t__out', 'met']]);
    expect(said()).toEqual(['Your aim is met.']);
  });
});
