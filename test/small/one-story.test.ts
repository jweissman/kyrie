import { describe, expect, it } from 'bun:test';
import { OneStory } from '../../src/campaign/one-story';
import { Tiny } from '../support/tiny';

// One page tells one story at length, and the next waits for the company's next act (OR-12853; src/campaign/one-story):
// a night in an inn, after which a horse has been by, the innkeeper has a word about a herb, and somebody a favour.
class Inn {
  static readonly horse = 'A white horse goes by with nobody on it. Ansa goes into the ditch. She says nothing.';
  static readonly wort = "'Woundwort closes cuts,' says Hob. 'It grows on the ride. Bring me a bunch.'";
  static readonly short = "'You slept,' says Hob.";
  static start(more = '', { wort = 'risen(party)', horizon = [] as string[] } = {}): Promise<Tiny> {
    return Tiny.start(`Place taproom "the taproom" is room. Place green "the green" is room outdoors.
  Passage door "the door" is path between taproom and green taking 1 minute.
  Person hob "Hob Ware" at taproom { Role "an innkeeper". Ancestry human. Peaceable. Pronouns he. }
  Person ansa "Ansa Pell" at taproom { Role "a carter". Ancestry human. Peaceable. Pronouns she. }
  Company party "You" of 1 at taproom.
  Relation slept(group). Relation risen(group). Relation bolted(group). Relation asked(group). Relation paid(group).
  Relation said(group). Relation looked(group).
  Action rest "Sleep on the bench" at taproom { Requires not slept(actor). Time 40. On success { Assert slept(actor). } }
  Action look "Look at the fire" at taproom { Requires able(actor). On success { Assert looked(actor). } Result "It burns.". }
  Action pay "Pay Hob" at taproom { Requires not paid(actor). On success { Assert paid(actor). } Result "You pay.". }
  Rule morning when slept(party) and not risen(party) { Assert risen(party). }
  Event horse near ansa when risen(party) and not bolted(party) "${this.horse}" then { Assert bolted(party). }
  Event wort near hob when (${wort}) and not asked(party) "${this.wort}" then { Assert asked(party). }
  Event nod near hob when risen(party) and not said(party) "${this.short}" then { Assert said(party). }
  ${more}`, { horizon });
  }
  // What the last command told of what happened.
  static told(t: Tiny): string[] {
    return (t.campaign.history.at(-1)!.perceptions ?? []).filter(p => p.kind === 'event').map(p => p.text);
  }
}

describe('one page tells one story at length', () => {
  it('tells the first of them and what is short, and the next at the company\'s next act, whatever it is', async () => {
    const t = await Inn.start();
    await t.play('Sleep on the bench');
    expect(Inn.told(t)).toEqual([Inn.horse, Inn.short]);
    // Not told, it is not done either: a favour with hours to it would have them all from when it is asked.
    expect(t.journey.holds('asked', 'party')).toBe(false);
    await t.play('Look at the fire');
    expect([Inn.told(t), t.journey.holds('asked', 'party')]).toEqual([[Inn.wort], true]);
    await t.play('Look at the fire');
    expect(Inn.told(t)).toEqual([]);
  });
  it('tells it to a company that leaves, as it goes', async () => {
    const t = await Inn.start();
    await t.play('Sleep on the bench', 'To the green');
    expect(Inn.told(t)).toEqual([Inn.wort]);
  });
  // A question put to somebody who has a word of their own as well: the answer is what was asked for. The word is one
  // that what the question wrote has a part in too, and it held before it was asked.
  it('tells first what the act itself brings out, and the word that can wait after it', async () => {
    const told = "'A dragon,' says Hob. 'Our drover saw it. The fire came after.'";
    const t = await Inn.start(`Relation told(group).
  Event dragon near hob when paid(party) and risen(party) and not told(party) "${told}" then { Assert told(party). }`,
    { wort: 'risen(party) or paid(party)' });
    await t.play('Sleep on the bench', 'Pay Hob');
    expect([Inn.told(t), t.journey.holds('asked', 'party')]).toEqual([[told], false]);
    await t.play('Look at the fire');
    expect(Inn.told(t)).toEqual([Inn.wort]);
  });
  it('holds back nothing that answers the act, nothing the clock has a part in, and nothing done to the company', async () => {
    const said = (n: string) => `'${n},' says Hob. 'It is late. The fire is low.'`;
    const t = await Inn.start(`Relation rung(group). Relation thanked(group). Relation challenged(group).
  Event thanks near hob when paid(party) and not thanked(party) "${said('Thanks')}" then { Assert thanked(party). }
  Event bell near hob when bolted(party) and hour(clock) >= 0 and not rung(party) "${said('Hark')}" then { Assert rung(party). }
  Event stand near hob when bolted(party) and not challenged(party) "${said('Stand')}" then { Assert challenged(party). Assert warned(hob, party). }`, { horizon: ['inhabitants'] });
    await t.play('Sleep on the bench');
    expect(Inn.told(t)).toEqual([Inn.horse, Inn.short, said('Hark'), said('Stand')]);
    await t.play('Pay Hob');
    expect(Inn.told(t)).toEqual([said('Thanks')]);
  });
  it('counts sentences, a quotation\'s and its own', () => {
    expect([Inn.horse, Inn.wort, Inn.short, 'It costs 3.5 coin. No more.', 'No? No! No.'].map(s => OneStory.long(s)))
      .toEqual([true, true, false, false, true]);
  });
});
