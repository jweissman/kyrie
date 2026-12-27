import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { ScreenModel } from '../../../src/ui/screen-model';
import { ChoiceList, type Choice } from '../../../src/presentation/choice-list';
import { Marks } from '../../../src/presentation/marks';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › A band heard below, reckoned on the way
// down (OR-2662). At the barrow's back-stone the halls' restless dead were heard below ("a breath let out, and out,
// and never drawn in"), but a way into what is heard was reckoned only by drawing it out, and they could not be drawn
// up the gap over the portal stone: the way down was led as the aim's, and a lone seer went down into them and died.
// On a fragment: a band that falls on whoever comes in, heard from here, beyond a way it does not know; the way down
// to it carries the fight as the company reckons it, is said to be met as one goes in, and is not led.
const world = `
  Place top "the back-stone" is room underground 1 down.
  Place foot "the foot of the stair" is room underground 2 down.
  Place court "the cross-chamber" is room underground 1 down.
  Entity gap_known: fact "Where the gap over the portal stone is".
  Passage gap "the gap over the portal stone" is passage between top and foot hidden until gap_known.
  Passage arm "the far arm" is passage between court and top.
  Person dead "the restless dead" at foot { Role "two of the laid dead, who do not lie still". Species spirit. Numbers 2. Level 2. Temperament savage. Lair foot. }
  Initially Assert drawable(dead).
  Observe dead_heard_foot_top at top as sound when able(dead) and at(dead, foot) "From {foot} comes a cold you can feel on your face, and a sound like a breath let out, and out, and never drawn in.".
  Initially Assert established(gap_known). Initially Assert knows(party, gap_known).
  Company party "You" of 1 at top.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'mage' as const }];
const down = (cs: Choice[]): Choice[] => cs.flatMap(c => [...c.command?.startsWith('go(t__gap,') ? [c] : [],
  ...down(c.children ?? [])]);

describe('Conflict › A band heard below, reckoned on the way down', () => {
  it('reckons the fight on the way down to it and says it is met going in, the way still a way', async () => {
    const t = await Tiny.start(world, { party, horizon: ['inhabitants', 'canon'] });
    const screen = ScreenModel.build(t.campaign), exit = screen.exits.find(e => e.destination.id === 't__foot')!;
    // Nothing can be drawn up the gap: the dead do not know of it.
    expect(t.journey.choices().some(c => c.command.startsWith('draw_out('))).toBe(false);
    const go = exit.acts.flatMap(a => [a, ...a.children ?? []]).find(a => a.command?.startsWith('go(t__gap,'));
    expect(go?.reckoned && Marks.asks(go.reckoned)).toBe(true);
    expect(go!.reckoned!.text).toMatch(/^By the sound of it/);
    // Still a way, not a risk withheld from the lead: withheld, the aim had led back to it from outside, round and
    // round (OR-2761); a ward is led before it instead (Character › A ward before).
    expect(Marks.dreaded(exit.acts, screen.party)).toBe(false);
    expect(go!.risk).toBeUndefined();
    const [ways] = Marks.on(screen, [ChoiceList.ways(screen.exits)]);
    const marks = down(ways!.choices).flatMap(c => c.marks ?? []).map(m => m.kind);
    expect(marks).toEqual(expect.arrayContaining(['fight', 'heard']));
  });
  // One alone was warned of the revenant under the great pipe; the same way, with two more beside her, had nothing on
  // it, and it fell on the three of them as they came down (impatient-presser-v3-8, P104; OR-12811).
  // As heard there, no fight the aim keeps from: the gold had turned round at an adit's mouth for three old wolves.
  it('marks the way down to it for a company that would beat it too, as heard, and does not ask them twice', async () => {
    const calling = { raceId: 'human' as const, classId: 'warrior' as const };
    const strong = ['Wenna', 'Odo', 'Ulf'].map(name => ({ name, ...calling }));
    const t = await Tiny.start(world.replace(/Species spirit\. Numbers 2\. Level 2\./, 'Species rat. Level 1.')
      .replace('of 1 at top', 'of 3 at top'), { party: strong, horizon: ['inhabitants', 'canon'] });
    const screen = ScreenModel.build(t.campaign), [ways] = Marks.on(screen, [ChoiceList.ways(screen.exits)]);
    const go = down(ways!.choices).find(c => c.command?.startsWith('go('))!;
    expect(go.marks).toEqual([{ kind: 'heard', danger: 'slight', brief: 'easily won',
      said: 'What is in there may come at you as you go in. By the sound of it, what is in there is no match for you.' }]);
  });
  it('draws no one out down a drop the company stands under and could not go up by (OR-10951)', async () => {
    const drawn = async (oneWay: string) => {
      const t = await Tiny.start(`
        Place shelf "the shelf" is room underground 1 down.
        Place den "the den" is room underground 1 down.
        Passage chute "the worn chute" is crawl between den and shelf${oneWay} taking 1 minutes.
        Person dead "the restless dead" at den { Role "the laid dead". Species spirit. Numbers 2. Level 2. Temperament savage. }
        Initially Assert drawable(dead).
        Company party "You" of 1 at shelf.
        Goal false.`, { party, horizon: ['inhabitants', 'canon'] });
      return t.journey.choices().some(c => c.command.startsWith('draw_out('));
    };
    expect([await drawn(''), await drawn(' one way')]).toEqual([true, false]);
  });
});
