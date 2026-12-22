import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Whoever is asleep is asked nothing, and answers nothing (OR-10490: a sleeping keeper had taken a fine). An act said
// to someone, by its `with`, its Speaker or a Speaker it binds, is offered while they are awake, as talk is; what is
// done to a sleeper is done `before` them, spoken with no one.
const pound = (more = '') => `
  Place pound "the pound" is room at 0, 0.
  Company party "You" of 1 at pound.
  Person abel "Abel" at pound { Role "the pound's keeper". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert willing(abel, party). Initially Set hire(abel) to 0.
  Relation fined(group). Relation nudged(group).
  Action pay "Pay Abel the fine" with abel { On success { Assert fined(abel). } Result "Abel writes it down.". }
  Action plead(actor: group, site: place) "Plead with Abel" {
    Speaker abel. Requires able(actor) and at(actor, site) and at(abel, site).
    On success { Assert fined(abel). } Result "Abel hears you out.".
  }
  Action nod "Let Abel nod off" at pound { On success { Assert asleep(abel). } }
  Action rouse "Shake Abel awake" before abel { Requires asleep(abel). On success { Retract asleep(abel). } }
  Action pick "Go through Abel's pocket" before abel { Requires asleep(abel). On success { Assert nudged(abel). } }
  Topic weather with abel "Ask Abel about the weather" when true { Says "'Rain,' says Abel.". }
${more}  Goal false.`;
const said = ['Pay Abel', 'Plead with Abel', 'Ask Abel to join', 'Talk to Abel'], done = ['Shake Abel', 'Go through'];
class Pound {
  static offers(t: Tiny, labels: string[]): boolean[] {
    const offered = t.campaign.offered().map(o => o.name);
    return labels.map(l => offered.some(o => o.startsWith(l)));
  }
}
describe('somebody asleep', () => {
  it('is said nothing to, and may have done to them what is done to a sleeper', async () => {
    const t = await Tiny.start(pound(), { horizon: ['people'] });
    expect(Pound.offers(t, [...said, ...done])).toEqual([true, true, true, true, false, false]);
    await t.perform('talk_to(party,t__abel,t__pound)');
    expect(t.world.related('addressed')).toHaveLength(1);
    const act = (id: string) => t.campaign.offered().find(o => o.schema === `t__${id}`)!.id;
    await t.perform(act('nod'));
    expect(t.world.related('addressed')).toEqual([]);
    expect(Pound.offers(t, [...said, ...done])).toEqual([false, false, false, false, true, true]);
    await t.perform(act('rouse'));
    expect(Pound.offers(t, [...said, ...done])).toEqual([true, true, true, true, false, false]);
  });
  it('is refused a word its own condition says they sleep through', () => {
    const asked = (kyr: string) => () => Tiny.start(pound(kyr), { horizon: ['people'] });
    expect(asked('  Topic hush with abel "Whisper to Abel" when asleep(abel) { Says "Nothing.". }\n'))
      .toThrow('is said to abel asleep');
    expect(asked('  Action hush "Whisper to Abel" with abel { Requires asleep(abel). Result "Nothing.". }\n'))
      .toThrow('is said to abel asleep');
  });
});
