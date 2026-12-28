import { describe, expect, it } from 'bun:test';
import { Undertakings } from '../../src/presentation/undertakings';
import { WhyAim } from '../../src/cli/why-aim';
import { Tiny } from '../support/tiny';

// Why one aim ended and another followed, told by the inspector to an author who has not read the engine (OR-12937):
// what ended it, which aims could have followed, which did, and why none did. An answer opens two aims at
// once, the errand's next stage and one of something else; what the stages are called, and what each is until, vary.
const favour = (first: string, next: string, { until = 'told(party)', and = '' } = {}) => `
  Place quay "the quay" is room outdoors.
  Company party "You" of 1 at quay.
  Relation asked(group). Relation told(group). Relation rung(group).
  Action ask "Ask her where she sailed from" at quay { Requires not asked(actor). Time 1.
    On success { Assert asked(actor). } Result "She tells you.". }
  Action tell "Tell the harbourmaster" at quay { Requires asked(actor) and not told(actor). Time 1.
    On success { Assert told(actor). } Result "He nods.". }
  Objective ${first} when not told(party)${and} until ${until} toward quay "Ask her where she sailed from.".
  Objective ${next} when asked(party) until told(party) toward quay "Tell the harbourmaster of her.".
  Objective ship_bell when asked(party) until rung(party) toward quay "Find who rang the bell.".
  Goal false.`;
const packs = ['services', 'needs', 'probing'];
const why = async (kyr: string, aim: string, ...steps: string[]) => {
  const t = await Tiny.start(kyr, { horizon: packs });
  const o = WhyAim.found(t.campaign.module, aim)[0]!, endings = await WhyAim.play(t.journey, steps, o.id);
  return { told: (await WhyAim.report(t.journey, o, endings)).map(l => l.trim()),
    followed: Undertakings.followed(t.campaign)?.id };
};
const ask = 'Ask her where she sailed from';
describe('an aim that ended, asked why', () => {
  // Named alike but for the last word, two aims had been one job by their names alone, and renamed they were not.
  it('says that nothing ties two stages named alike, as it does of two that are not', async () => {
    const kyr = favour('ship_ask', 'ship_tell', { until: 'asked(party)' });
    const { told, followed } = await why(kyr, 'ship_ask', ask);
    expect(followed).toBeUndefined();
    expect(told).toContain(`ended: ship_ask, by "${ask}" (watch 1): met, by asked(party)`);
    expect(told).toContain('ship_tell: arose with its going; nothing ties it to this one');
    expect(told).toContain('ship_bell: arose with its going; nothing ties it to this one');
  });
  it('says that none is followed, and why', async () => {
    const { told, followed } = await why(favour('ask_her', 'harbourmaster', { until: 'asked(party)' }), 'ask_her', ask);
    expect(followed).toBeUndefined();
    expect(told).toContain('harbourmaster: arose with its going; nothing ties it to this one');
    expect(told).toContain('followed: none');
    expect(told.at(-1)).toBe('why none: 2 aims arose with its going, and nothing says which of them is next; for '
      + 'harbourmaster to be, write Objective harbourmaster after ask_her, or give both one end: '
      + 'ask_her when not told(party) and not asked(party) until told(party)');
  });
  it('says what to write for it to go on, and written so, either way, it does', async () => {
    const kyr = favour('ask_her', 'harbourmaster', { until: 'asked(party)' }), { told } = await why(kyr, 'ask_her', ask);
    const [, after, end] = /write (Objective \w+ after \w+), or give both one end: (.*)$/.exec(told.at(-1)!)!;
    const step = await why(kyr.replace('Objective harbourmaster', after!), 'ask_her', ask);
    const one = await why(kyr.replace(/Objective ask_her when .*? until \S+/, `Objective ${end}`), 'ask_her', ask);
    expect([step.followed, one.followed]).toEqual(['t__harbourmaster', 't__harbourmaster']);
    expect(step.told).toContain('followed: harbourmaster, as it is written as its next step (after)');
  });
  it('is not begun where it is after no aim of the module, or after itself', async () => {
    const kyr = favour('ask_her', 'harbourmaster after nobody', { until: 'asked(party)' });
    await expect(Tiny.start(kyr, { horizon: packs })).rejects.toThrow('is after nobody, which is no aim of the module');
    await expect(Tiny.start(favour('ask_her after ship_bell', 'harbourmaster').replace('Objective ship_bell',
      'Objective ship_bell after ask_her'), { horizon: packs })).rejects
      .toThrow('is after itself: ask_her after ship_bell after ask_her');
  });
  it('says that one end ties the two, whatever they are called', async () => {
    const { told, followed } = await why(favour('ask_her', 'harbourmaster', { and: ' and not asked(party)' }), 'ask_her', ask);
    expect(followed).toBe('t__harbourmaster');
    expect(told).toContain('harbourmaster: has the same end (until)');
    expect(told).toContain('followed: harbourmaster, as it has the same end (until)');
  });
  // The installation had been counted among a name's words, so that any two of one word were alike (Tethys's clamped
  // and report): the unrelated one, the only one so, would have been followed.
  it('goes on into no aim of one word from another of one word', async () => {
    const kyr = favour('clamped', 'her_ship', { until: 'asked(party)' }).replace('ship_bell', 'report');
    const { told, followed } = await why(kyr, 'clamped', ask);
    expect(followed).toBeUndefined();
    expect(told).toContain('report: arose with its going; nothing ties it to this one');
  });
  it('says of an errand done, with nothing arisen, that nothing arose', async () => {
    const { told } = await why(favour('ask_her', 'harbourmaster', { and: ' and not asked(party)' }), 'ask_her', ask,
      'Tell the harbourmaster');
    expect(told).toContain('ended: harbourmaster, by "Tell the harbourmaster" (watch 2): met, by told(party)');
    expect(told.at(-1)).toBe('why none: no aim arose with its going; an aim held then with the same end (until) would be followed');
  });
  it('says what ends it, and that it has not, where the steps played did not end it', async () => {
    const { told, followed } = await why(favour('ask_her', 'harbourmaster', { until: 'asked(party)' }), 'ask_her');
    expect([followed, told.at(-1)]).toEqual(['t__ask_her', 'ended: not in the steps played; it is held now']);
    expect(told).toContain('ends: when asked(party) (until)');
  });
});
