import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { Frame } from '../../src/creation/protocol';

// A trial put in a talk (the owner, 28 December: "skill checks posable 'live' in conversation"; DR-523, OR-13320). A
// Riddle's answer may be tried `by` a check: the riddle is solved where the check is made and answered wrong where it
// is not, and answered either way, so that a trial is met once. Each way of meeting it is a row of the talk that says
// how it looks. A smith who will lend his cart to whoever shifts his anvil, by an arm, by a lever or by a word.
const forge = `
  Place forge "the forge" is room.
  Company party "You" of 1 at forge.
  Person smith "Wat Coll" at forge { Role "the smith". Ancestry human. Peaceable. Pronouns he. }
  Entity trial_set: fact "the smith's trial". Entity anvil_heavy: fact "the anvil wants more than an arm".
  Entity cart_lent: fact "the loan of the cart". Entity lever_found: fact "a bar that would do for a lever".
  Riddle anvil with smith "Ask the smith for the loan of his cart" when true until knows(actor, cart_lent) {
    Asks "'Shift that anvil off the block,' says Wat Coll, 'and the cart is yours for the day.'" teaches trial_set.
    Answer anvil_lift "Lift it" by check(actor, brawn, dc_fair) "It comes up, and he whistles." otherwise "It stays.".
    Answer anvil_lever "Rig a bar under it" by check(actor, mending, dc_easy) "It tips, and slides." otherwise "The bar slips.".
    Answer anvil_word "Say that he never said how" by check(actor, persuasion, dc_hard) "He laughs, and shifts it himself."
      otherwise "'Shift it,' he says.".
    Again anvil_again "Show him the bar" when wrong(actor) and knows(actor, lever_found) "'That will do it,' says Wat Coll.".
    Wrong teaches anvil_heavy.
    Solved { Assert knows(actor, cart_lent). }
  }
  Topic bar with smith "Ask about the bar by the door" when anvil_doubted(actor) once {
    Says "'Take it,' says Wat Coll.". On discuss { Assert knows(actor, lever_found). }
  }
  Goal false.`;
class Forge {
  static async put(): Promise<Tiny> {
    const t = await Tiny.start(forge, { horizon: [] });
    await t.play('Talk to Wat Coll', 'Ask the smith for the loan of his cart');
    return t;
  }
  static rows(t: Tiny): string[] {
    const asked = QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame);
    return asked.talk?.rows.map(r => r.label) ?? [];
  }
  static knows(t: Tiny, fact: string): boolean {
    return t.world.test({ kind: 'call', name: 'knows', args: ['party', fact] });
  }
  static ways(t: Tiny): string[] { return t.campaign.offered().filter(o => /^t__anvil_/.test(o.id)).map(o => o.name); }
}
describe('a trial put in a talk', () => {
  it('is a riddle whose answers are tried, each by its own check', () => {
    const m = ModuleParser.parse(`Module f "f" {${forge}}`);
    const tried = m.actions.filter(a => a.answers === 'anvil');
    expect(tried.map(a => [a.id, a.resolve?.args[1], !!a.topic])).toEqual([['anvil_lift', 'brawn', true],
      ['anvil_lever', 'mending', true], ['anvil_word', 'persuasion', true]]);
  });
  it('is offered as three ways once it is set, and not before', async () => {
    const t = await Tiny.start(forge, { horizon: [] });
    await t.play('Talk to Wat Coll');
    expect(Forge.ways(t)).toEqual([]);
    await t.play('Ask the smith for the loan of his cart');
    expect(t.journey.latest).toContain('Shift that anvil off the block');
    expect(Forge.ways(t)).toEqual(['Lift it', 'Rig a bar under it', 'Say that he never said how']);
  });
  it('says on each row how the try looks', async () => {
    const rows = Forge.rows(await Forge.put());
    expect(rows.filter(r => /^(Lift it|Rig a bar|Say that he)/.test(r)).every(r => / · /.test(r))).toBe(true);
  });
  it('is solved by a way that comes off, in the words of that way, and the world keeps it', async () => {
    const t = await Forge.put();
    t.journey.roll('pass');
    await t.play('Rig a bar under it');
    expect(t.journey.latest).toContain('It tips, and slides.');
    expect([Forge.knows(t, 't__cart_lent'), Forge.ways(t)]).toEqual([true, []]);
  });
  it('is met once: a way that fails answers it wrong, and it is tried again only on new grounds', async () => {
    const t = await Forge.put();
    t.journey.roll('fail');
    await t.play('Lift it');
    expect(t.journey.latest).toContain('It stays.');
    expect([Forge.knows(t, 't__cart_lent'), Forge.knows(t, 't__anvil_heavy'), Forge.ways(t)]).toEqual([false, true, []]);
    expect(t.campaign.offered().map(o => o.name)).not.toContain('Show him the bar');
    await t.play('Ask about the bar by the door', 'Show him the bar');
    expect(t.journey.latest).toContain('That will do it');
    expect(Forge.knows(t, 't__cart_lent')).toBe(true);
  });
});
