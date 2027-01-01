import { describe, expect, it } from 'bun:test';
import { RowDepth } from '../../src/frame/row-depth';
import { GoldKept } from '../../src/presentation/gold-kept';
import type { Promoted } from '../../src/presentation/glance-types';
import { Tiny } from '../support/tiny';

// The way to whoever owes the company coin says so (Debts, OR-12256): home from under the stones with its work for the
// healer done, a company had stood on the green with the way to her house bare among the ways, eleven coin waiting.
const town = (owed = 'Objective owed when lit(lamp) and not paid(lamp) toward ada "Tell Ada at the board: 11 coin are owed.".') => `
  Place town "Holm" is settlement.
  Place green "the green" is room within town outdoors.
  Place house "Ada's house" is room within town indoors.
  Place smithy "the smithy" is room within town indoors.
  Place mouth "the mouth of the workings" is room underground 1 down.
  Place hall "the long hall" is room underground 1 down.
  Passage door "the door" is door between green and house.
  Passage forge "the forge door" is door between green and smithy.
  Passage steps "the steps" is stair between green and mouth.
  Passage arch "the arch" is path between mouth and hall.
  Person ada "Ada" at house { Profession priest. Peaceable. }
  Entity lamp: fact "The lamp on the ledge is out.". Relation lit(entity). Relation paid(entity).
  Initially Assert lit(lamp).
  Objective deep when not been(party, hall) toward hall "Find the bottom of the workings.".
  ${owed}
  Topic claim with ada "Tell Ada the lamp is lit" when lit(lamp) and not paid(lamp) once {
    Says "'Eleven coin.'".
    On discuss { Increase quantity(actor, gold) by 11. Assert paid(lamp). }
  }
  Company party "You" of 1 at green. Goal false.`;
const come = async (kyr: string) =>
  await Tiny.start(kyr, { horizon: ['services', 'needs', 'inhabitants', 'probing', 'belongings'], follow: 'deep' });
const rows = (t: Tiny) => t.glance.acts.map(a => ({ label: a.label, aspects: [...a.aspects].join() }));

describe('coin owed to the company', () => {
  it('is marked on the way to whoever pays it, before the aim goes out, and no more once it is had', async () => {
    const t = await come(town());
    expect(rows(t)[0]).toEqual({ label: 'To Ada\'s house, to claim 11 coin', aspects: 'payoff' });
    expect(t.gold.map(a => a.label)).toEqual(['To the mouth of the workings']);
    // Kept where a row is made shorter, on a phone and on the Spectrum: "To Arannis's house" alone had stood there.
    expect(RowDepth.intent('To Arannis\'s house, to claim 11 coin')).toBe('Go to claim 11 coin');
    await t.perform('go(t__door,t__house)');
    await t.perform(t.glance.acts[0]!.command!);
    await t.perform('go(t__door,t__green)');
    expect(rows(t).map(r => r.label).join()).not.toContain('claim');
  });
  // Nor is whoever pays gone by, as the company stands beside them with its aim a walk across the town: kite's cleric
  // had gone into the inn past the surveyor's son, out by another way, and never come by him again (OR-14247).
  it('is had of whoever stands here before the aim goes across the town', async () => {
    const t = await come(town().replace('at house { Profession', 'at green { Profession')
      .replace('when not been(party, hall) toward hall', 'when not been(party, smithy) toward smithy'));
    expect(t.glance.acts.slice(0, 2).map(a => a.label)).toEqual(['Tell Ada the lamp is lit', 'To the smithy']);
    expect(t.gold.map(a => a.label)).toEqual(['To the smithy']);
  });
  // And once: the talk that was led for it had stood beside it, one act in two rows of the four (OR-14272).
  it('is one row, with no talk beside it that is led for the same words', async () => {
    const t = await come(town().replace('at house { Profession', 'at green { Profession')
      .replace('when not been(party, hall) toward hall', 'when not been(party, smithy) toward smithy')
      .replace('  Company party', '  Topic news with ada "Ask Ada for news" when lit(lamp) once { Says "\'None.\'". }\n  Company party'));
    const doing = t.glance.acts.flatMap(a => [a.command, a.inside?.[0]?.command]).filter(c => c?.includes('claim'));
    expect(t.glance.acts[0]!.label).toBe('Tell Ada the lamp is lit');
    expect(doing).toHaveLength(1);
  });
  // And where that act is the aim's own, it is the gold: the talk gone, the page had named as its step a row it did
  // not draw (OR-14275: kite's warrior, home and weary, told to talk to whoever let the beds and was owed the news).
  it('is the aim\'s step itself, where the aim is to have it, of whoever lets a bed besides', async () => {
    const t = await Tiny.start(town().replace('at house { Profession priest. Peaceable.',
      'at green { Profession priest. Peaceable. Offers lodging "a pallet" for 1 coin.')
      .replace('  Company party', '  Initially Set quantity(party, gold) to 5. Initially Assert weary(party).\n  Company party'),
    { horizon: ['services', 'needs', 'inhabitants', 'probing', 'belongings'], follow: 'owed' });
    const { acts, continuance } = t.glance;
    expect(acts.filter(a => a.continues).map(a => [a.label, a.choice]))
      .toEqual([['Tell Ada the lamp is lit', (continuance as { witness: string }).witness]]);
  });
  // Whichever pass puts one row in another's place, a step that none of them does is drawn still.
  it('never puts the aim\'s step off the page', () => {
    const row = (choice: string) => ({ choice, command: choice, aspects: [] }) as unknown as Promoted;
    const step = { ...row('step'), continues: true as const }, four = ['a', 'b', 'c', 'd'].map(row);
    const on = { kind: 'step' as const, witness: 'step' };
    const kept = GoldKept.over({ acts: [step, ...four.slice(1)], continuance: on }, four);
    expect([kept.acts.map(a => a.choice), kept.continuance]).toEqual([['a', 'b', 'c', 'step'], on]);
  });
  // What the company holds no aim of is nothing it knows: thanks are not told before they are given.
  it('is said of nothing the company does not know', async () => {
    expect(rows(await come(town(''))).map(r => r.label).join()).not.toContain('claim');
  });
});
