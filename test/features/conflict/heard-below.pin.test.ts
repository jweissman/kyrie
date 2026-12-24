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
  Place top "the back-stone" is room at 0, 0 underground 1 down.
  Place foot "the foot of the stair" is room at 1, 0 underground 2 down.
  Place court "the cross-chamber" is room at 0, 1 underground 1 down.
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
  it('draws no one out down a drop the company stands under and could not go up by (OR-10951)', async () => {
    const drawn = async (oneWay: string) => {
      const t = await Tiny.start(`
        Place shelf "the shelf" is room at 0, 0 underground 1 down.
        Place den "the den" is room at 1, 0 underground 1 down.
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
