import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A door of the site seen from within is no more of it to be gone to while a room that is none is left (SiteRest.door,
// OR-12830). A hurried player gone in by a culvert was led in gold from the gate-hall to the doorway, straight back,
// and only then to the switch beside it: the gold going round between two places, on two lives (impatient-presser-v3-8,
// P28 to P30 and P102).
const mill = `
  Place yard "the yard" is room outdoors.
  Place works "the old mill" is site.
  Place culvert "the culvert" is room within works underground.
  Place hall "the gate-hall" is room within works underground.
  Place doorway "the doorway" is room within works underground.
  Place race "the mill-race" is room within works underground.
  Place wheel "the wheel-pit" is room within works underground.
  Passage mouth "the mouth" is doorway between yard and culvert.
  Passage duct "the duct" is path between culvert and hall.
  Passage front "the front passage" is path between hall and doorway.
  Passage gate "the great door" is doorway between doorway and yard.
  Passage arch "the arch" is path between hall and race.
  Passage steps "the steps" is path between race and wheel.
  Relation rung(group).
  Objective bell when not rung(party) toward works "Bring the bell up out of {works}.".
  Company party "You" of 1 at yard.
  Goal rung(party).`;
const inside = async (kyr: string) => {
  const t = (await Tiny.start(kyr, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('bell');
  for (const s of ['mouth,t__culvert', 'duct,t__hall']) { await t.perform(`go(t__${s})`); }
  return t;
};
describe('a door of the site seen from within', () => {
  it('is not led to before a room of it that is none', async () => {
    const t = await inside(mill), led: string[] = [];
    for (let i = 0; i < 6 && t.gold.length; i++) {
      led.push(t.gold[0]!.label);
      await t.perform(t.gold[0]!.command!);
    }
    // Then the doorway, the one place of it left, and never back in from it.
    expect(led).toEqual(['To the mill-race', 'To the wheel-pit', 'To the gate-hall', 'To the doorway']);
  });
  it('is led to before them where a way shows from it to more of the site', async () => {
    const t = await inside(mill.replace('  Passage arch "the arch" is path between hall and race.',
      '  Passage arch "the arch" is path between doorway and race.'));
    expect(t.gold.map(a => a.label)).toEqual(['To the doorway']);
  });
});
