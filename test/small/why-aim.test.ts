import { describe, expect, it } from 'bun:test';
import { Undertakings } from '../../src/presentation/undertakings';
import { WhyAim } from '../../src/cli/why-aim';
import { Tiny } from '../support/tiny';

// Why one aim ended and another followed, told by the inspector to an author who has not read the engine (OR-12937):
// what ended it, which aims could have followed, which did, and whether a name chose it. An answer opens two aims at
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
const why = async (kyr: string, aim: string, ...steps: string[]) => {
  const t = await Tiny.start(kyr, { horizon: ['services', 'needs', 'probing'] });
  const o = WhyAim.found(t.campaign.module, aim)[0]!, endings = await WhyAim.play(t.journey, steps, o.id);
  return { told: (await WhyAim.report(t.journey, o, endings)).map(l => l.trim()),
    followed: Undertakings.followed(t.campaign)?.id };
};
const ask = 'Ask her where she sailed from';
describe('an aim that ended, asked why', () => {
  it('says that a name chose the next, and that renamed none would be followed', async () => {
    const { told, followed } = await why(favour('her_ship_ask', 'her_ship_tell', { until: 'asked(party)' }), 'her_ship_ask', ask);
    expect(followed).toBe('t__her_ship_tell');
    expect(told).toContain('her_ship_tell: is named alike but for its last word');
    expect(told).toContain(`ended: her_ship_ask, by "${ask}" (watch 1): met, by asked(party)`);
    expect(told).toContain('ship_bell: arose with its going; nothing ties it to this one');
    expect(told).toContain('followed: her_ship_tell, as it is named alike but for its last word');
    expect(told).toContain('chosen by a name: yes; renamed, none would be followed');
  });
  it('says that nothing ties the stage renamed to it, and that none is followed', async () => {
    const { told, followed } = await why(favour('ask_her', 'harbourmaster', { until: 'asked(party)' }), 'ask_her', ask);
    expect(followed).toBeUndefined();
    expect(told).toContain('harbourmaster: arose with its going; nothing ties it to this one');
    expect(told).toContain('followed: none');
    expect(told.at(-1)).toBe('why none: 2 aims arose with its going, and nothing says which of them is next; one end (until) '
      + 'ties one of its story to it, as harbourmaster: ask_her when not told(party) and not asked(party) until told(party)');
  });
  it('says what to write for it to go on, and written so it does', async () => {
    const kyr = favour('ask_her', 'harbourmaster', { until: 'asked(party)' }), { told } = await why(kyr, 'ask_her', ask);
    const written = told.at(-1)!.split('harbourmaster: ')[1]!;
    const { followed } = await why(kyr.replace(/Objective ask_her when .*? until \S+/, `Objective ${written}`), 'ask_her', ask);
    expect([written.startsWith('ask_her when '), followed]).toEqual([true, 't__harbourmaster']);
  });
  it('says that one end ties the two, whatever they are called, and that no name chose it', async () => {
    const { told, followed } = await why(favour('ask_her', 'harbourmaster', { and: ' and not asked(party)' }), 'ask_her', ask);
    expect(followed).toBe('t__harbourmaster');
    expect(told).toContain('harbourmaster: has the same end (until)');
    expect(told).toContain('followed: harbourmaster, as it has the same end (until)');
    expect(told).toContain('chosen by a name: no');
  });
  // The installation had been counted among a name's words, so that any two of one word were alike (Tethys's clamped
  // and report): the unrelated one, the only one so, would have been followed.
  it('takes two aims of one word each for no part of one another', async () => {
    const kyr = favour('clamped', 'her_ship', { until: 'asked(party)' }).replace('ship_bell', 'report');
    const { told, followed } = await why(kyr, 'clamped', ask);
    expect(followed).toBeUndefined();
    expect(told).toContain('report: arose with its going; nothing ties it to this one');
  });
  it('says what ends it, and that it has not, where the steps played did not end it', async () => {
    const { told, followed } = await why(favour('ask_her', 'harbourmaster', { until: 'asked(party)' }), 'ask_her');
    expect([followed, told.at(-1)]).toEqual(['t__ask_her', 'ended: not in the steps played; it is held now']);
    expect(told).toContain('ends: when asked(party) (until)');
  });
});
