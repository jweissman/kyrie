import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { ChoiceList, type Choice } from '../../../src/presentation/choice-list';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › Words that could cost a life (OR-2091,
// OR-2092; the owner's rulings: danger is genuine, an unwarned fight is rarely lethal, the place forebodes it). In the
// reference barrow the page had led a lone thief into the robbers' captain's parley at an even chance ("Ask the
// robbers' captain to let you by · an even chance · one try"); failed, the captain came at her and one blow of 7 killed
// her. And a lone mage of four hit points, offered to draw out what was heard in the robbers' camp, drew out the
// forecourt's dead unwarned and died to them. Now a row whose failure brings a fight that could end a life says so,
// and asks before it is chosen, and the page leads the way back instead; and what is drawn out says, by the sound of
// it, how the fight it brings would go, without naming what has not been seen. The danger is the same: the parley and
// the fight are there to be chosen.
const den = `
  Place hall "the hall" is room at 0, 0 underground.
  Place den "the den" is room at 1, 0 underground.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Person cap "the captain" at den { Role "a robber". Ancestry human. Calling warrior. Level 3. Numbers 1. Temperament territorial. }
  Company party "You" of 1 at hall.
  Goal false.`;
const camp = `
  Place yard "the forecourt" is room at 0, 0 underground.
  Place camp "the robbers' camp" is room at 1, 0 underground.
  Passage run "the low way" is passage between yard and camp.
  Person dead "the dead of the mound" at camp { Role "the barrow's dead". Species zombie. Numbers 3. Level 1. Temperament savage. }
  Initially Assert drawable(dead).
  Company party "You" of 1 at yard.
  Goal false.`;
const one = (classId: string) => [{ name: 'Aud', raceId: 'human', classId }];
// Every row the page draws here, as its menu reads them, with the marks each carries.
const rows = (t: Tiny): Choice[] => ChoiceList.explore(t.screen).flatMap(s => s.choices)
  .flatMap(function leaves(c: Choice): Choice[] { return c.children ? c.children.flatMap(leaves) : [c]; });
const row = (t: Tiny, label: RegExp) => rows(t).find(c => label.test(c.label));
const fight = (t: Tiny, label: RegExp) => row(t, label)?.marks?.find(m => m.kind === 'fight');
describe('Conflict › Words that could cost a life', () => {
  it('says a parley whose failure is a fight that could end a lone thief is one, asks, and leads the way back', async () => {
    const t = await Tiny.start(den, { party: one('thief'), horizon: ['inhabitants', 'canon'] });
    await t.perform('go(t__arch,t__den)');
    const ask = fight(t, /^Ask the captain to let you by/);
    expect(ask?.ask).toBe(true);
    expect(ask?.said).toContain('Failed, it comes to a fight');
    // The other fight it is, theirs, said first, its chances after (impatient-presser-v3-3, P92).
    expect(ask?.said)
      .toMatch(/^Failed, it comes to a fight: they fall on you first(, unless you go at once)?\. [A-Z]\w+[^:]*: /);
    expect(row(t, /^Ask the captain to let you by/)?.note).toBe('a fight if it fails');
    expect(t.glance.acts.map(a => a.label).filter(l => /^Ask the captain to let you by/.test(l))).toEqual([]);
    expect(t.glance.acts[0]?.command).toBe('go(t__arch,t__hall)');
  });
  it('tells a lone mage, by the sound of it, that what she would draw out could end her, and leads her neither in nor at it', async () => {
    const t = await Tiny.start(camp, { party: one('mage'), horizon: ['inhabitants', 'canon'] });
    const drawn = fight(t, /draw out what is in there/);
    expect(drawn?.ask).toBe(true);
    expect(drawn?.said).toContain('By the sound of it');
    expect(drawn?.said).not.toContain('dead');
    expect(t.glance.acts.map(a => a.command).filter(c => /t__camp/.test(c ?? ''))).toEqual([]);
  });
});
