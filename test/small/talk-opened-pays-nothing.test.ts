import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { FourAsks } from '../../src/presentation/four-asks';
import { Runner } from '../../src/cli/runner';
import type { Frame } from '../../src/creation/protocol';

// A talk opened is never an act with a cost (the careful reader's cold run of 24 December, OR-9890): at Myriil's
// store, the aim "pay it at Myriil's store" led the talk with Myriil for its word, Pay Myriil your debt, and every
// press that opened her talk (the person's row under "Talk: who is here", pressed to ask what the debt was for) paid
// fifty coin of fifty-one, unchosen. Paying is a row the player chooses inside the talk, said with its price.
const store = `
  Place shop "the store" is room at 0, 0.
  Company party "You" of 1 at shop.
  Person keeper "Myriil" at shop { Role "a store-keeper". Ancestry human. Peaceable. Pronouns she. }
  Entity loan: debt "What you owe".
  Kind debt. Measure owed(debt).
  Initially Set owed(loan) to 50. Initially Set quantity(party, gold) to 51.
  Topic pay with keeper "Pay Myriil your debt" when owed(loan) > 0 and quantity(actor, gold) >= owed(loan) once {
    Says "Myriil counts it twice. 'We're square.'".
    On discuss { Decrease quantity(actor, gold) by owed(loan). Set owed(loan) to 0. }
  }
  Objective owing when owed(loan) > 0 toward keeper "You have the {owed(loan)} coin you owe Myriil: pay it.".
  Goal false.`;
// Nor does it answer for the player (OR-10432): a word that rules out others said to the same person ("Hold the boy for
// the keeper", asked once, on a new life's road into town) is chosen with them before the player, not said as the talk
// opens nor what the talk is called by.
const road = `
  Place road "the road" is room at 0, 0.
  Company party "You" of 1 at road.
  Relation answered(group).
  Person boy "the boy" at road { Role "a boy down in the bracken". Ancestry human. Peaceable. Pronouns he. }
  Topic hold with boy "Hold the boy for the keeper" when not answered(actor) once {
    Says "The keeper gives you two coin.". On discuss { Assert answered(actor). } }
  Topic leave with boy "Leave the boy to it" when not answered(actor) once {
    Says "Behind you, somebody yells.". On discuss { Assert answered(actor). } }
  Objective settle when not answered(party) toward boy "Settle with the boy.".
  Goal false.`;
describe('a talk opened', () => {
  it('answers nothing for the player: a word that rules out another is chosen inside it', async () => {
    const t = await Tiny.start(road, { horizon: ['probing', 'inhabitants'] });
    t.follow('settle');
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const q = MenuTree.question(framed, { kind: 'place', page: 0 })!.place!;
    const talk = q.rows.find(r => r.command === 'talk_to(t__boy)')!;
    expect(FourAsks.after({ glance: t.glance, screen: t.screen, place: q }, talk.command!)).toBeUndefined();
    expect(q.depths?.[talk.id]?.title ?? talk.label).toBe('Talk to the boy');
    // Nor by the runner's row, which had done the word it is led for.
    const row = new Runner(t.session).said().offer.primary.find(o => o.id === talk.id);
    expect([row?.label, row?.does]).toEqual(['Talk to the boy', 'talk_to(t__boy)']);
    await t.perform('talk_to(t__boy)');
    const words = t.session.campaign.offered().map(o => o.id.split('(')[0]);
    expect(words).toEqual(expect.arrayContaining(['t__hold', 't__leave']));
  });
  it('pays nothing: the payment is its own row in the talk, said with its price', async () => {
    const t = await Tiny.start(store, { horizon: ['probing', 'inhabitants'] });
    await t.perform('wait');
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const q = MenuTree.question(framed, { kind: 'place', page: 0 })!.place!;
    const talk = q.rows.find(r => r.command === 'talk_to(t__keeper)')!;
    expect(talk).toBeDefined();
    // Opening her talk says no word that costs coin, by any row that opens it.
    expect(FourAsks.after({ glance: t.glance, screen: t.screen, place: q }, talk.command!)).toBeUndefined();
    const title = q.depths?.[talk.id]?.title ?? talk.label;
    expect(title).not.toMatch(/^Pay/);
    await t.perform('talk_to(t__keeper)');
    expect(t.journey.measure('quantity', 'party', 'gold')).toBe(51);
    // Inside it, the payment is a row of its own, said with its price, and it pays when chosen.
    await t.perform('t__pay');
    expect(t.journey.measure('quantity', 'party', 'gold')).toBe(1);
  });
});
