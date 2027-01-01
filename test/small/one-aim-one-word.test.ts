import { describe, expect, it } from 'bun:test';
import { Typography } from '../../src/presentation/typography';
import { Tiny } from '../support/tiny';

// What the company means to do, at each of the five steps an aim goes by (OR-12477; DR-544): a lead heard, asked about,
// chosen, set aside for another and taken up again. The journal, whoever is told of it and the row offered next say the
// same at each, and nobody's word enrols the company in anything until it chooses.
const inn = `
  Place inn "the inn" is room. Place hut "the hut" is room outdoors. Place choir "the choir" is room.
  Passage path "the path" is path between inn and hut. Passage arch "the arch" is path between inn and choir.
  Company party "You" of 1 at inn.
  Person alarion "Alarion" at inn { Role "the innkeeper". Ancestry human. Peaceable. Pronouns he. }
  Discovery lamp "A green lamp is gone from the hut.".
  Relation asked_of(group). Relation lit(group). Relation tuned(group).
  Rule lamp_said when at(party, inn) and not knows(party, lamp) says "'The green lamp is gone from the hut,' says Alarion."
    said by alarion teaches lamp { }
  Topic lamp_asked with alarion "Ask Alarion about the lamp" when knows(actor, lamp) once { Says "'It was there at noon.'". }
  Topic mean with alarion "Tell Alarion what you mean to do" when true {
    Says "He looks up.". On discuss { Assert asked_of(actor). } }
  Rule mean_said when asked_of(party) and bentOn(party, ?why) says "You tell Alarion you mean to {?why}." { Retract asked_of(party). }
  Rule none_said when asked_of(party) and not bentOn(party, ?why) says "You tell Alarion you have settled nothing yet." {
    Retract asked_of(party). }
  Objective light when knows(party, lamp) and not lit(party) toward hut "Find the lamp that hung at the hut.".
  Objective stone when not tuned(party) toward choir "Find the tuning-stone in the choir.".
  Goal false.`;
class Meant {
  // What each of the three says the company means to do: the aim the journal follows, what Alarion is told, and the aim
  // of the row in gold; none where nothing is chosen.
  static async at(t: Tiny): Promise<(string | undefined)[]> {
    const gold = t.gold.map(a => a.exit)[0];
    const journal = t.screen.aims?.find(a => a.followed)?.id;
    await t.perform('t__mean');
    const lines = t.leaf.exchange!.lines.map(l => Typography.plain(l.text)).join(' ');
    const told = /settled nothing yet/.test(lines) ? undefined : /you mean to (find the \S+)/.exec(lines)?.[1] ?? lines;
    return [journal, told, gold];
  }
}
const none = [undefined, undefined, undefined];
const lamp = ['t__light', 'find the lamp', 'exit:t__hut'], stone = ['t__stone', 'find the tuning-stone', 'exit:t__choir'];
describe('what the company means to do', () => {
  it('is one thing to its journal, to whoever it tells and to the row led, at each step of an aim', async () => {
    const t = await Tiny.start(inn, { horizon: ['people', 'probing', 'inhabitants'], unread: true });
    await t.perform('wait');
    expect(t.screen.aims?.map(a => a.id)).toContain('t__light');
    expect(await Meant.at(t)).toEqual(none);
    await t.perform('t__lamp_asked');
    expect(await Meant.at(t)).toEqual(none);
    for (const [press, meant] of [['light', lamp], ['stone', stone], ['light', lamp]] as const) {
      await t.perform(`follow:t__${press}`);
      expect(await Meant.at(t)).toEqual(meant);
    }
  });
});
