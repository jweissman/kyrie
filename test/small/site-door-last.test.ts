import { describe, expect, it } from 'bun:test';
import { DangerSense } from '../../src/presentation/danger-sense';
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
  const t = await Tiny.start(kyr, { horizon: ['inhabitants', 'probing', 'belongings'], follow: 'bell', unread: true });
  await t.through(...['mouth,t__culvert', 'duct,t__hall'].map(s => `go(t__${s})`));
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

// The way on into a fight heard from the way in, fair begun by the company and one it could fall in begun by them, is
// passed by as any such fight is, and said (Guarded.dreading, OR-12837). At the back-stone of a barrow a warrior read
// "the barrow under the beeches is still to be explored" with nothing gold, over the stair down to the restless dead,
// "a hard fight"; and in the cross-chamber the same again, a plain recess unseen beside the held one.
const heard = (recess = '') => `
  Place moor "the moor" is room outdoors.
  Place hold "the hold" is site.
  Place hall "the hall" is room within hold indoors.
  Place foot "the pit" is room within hold indoors.
  Place vault "the vault" is room within hold indoors.
  Place passage "the passage" is room within hold indoors.
  Passage way_in "the way in" is door between moor and passage.
  Passage gap "a gap" is path between passage and hall.
  Passage stair "a stair down" is path between hall and foot.
  Passage arch "an arch" is path between foot and vault.
  ${recess}
  Person dead "the restless dead" at foot { Role "the dead". Species rat. Numbers 5. Level 1.
    Temperament savage. Lair foot. }
  Initially Assert drawable(dead).
  Observe breath at hall as sound when able(dead) and at(dead, foot) "A breath let out, and out, and never drawn in.".
  Objective bottom when not been(party, vault) toward hold "Find the bottom of {hold}.".
  Company party "You" of 1 at moor.
  Goal false.`;
const recess = (from: string) => `Place recess "the south recess" is room within hold indoors.
  Passage turn "a turn in the wall" is path between ${from} and recess taking 30 minutes.`;
const down = async (kyr: string) => {
  const t = await Tiny.start(kyr, { horizon: ['probing', 'inhabitants', 'belongings', 'conflict'], follow: 'bottom', unread: true });
  await t.play('Into the hold', 'To the hall');
  // A fight that is asked of again as they fall on the company, and not as it would fall on them: five rats, engaged in
  // active time (OR-13041), where a wolf had been such a one fought by rounds.
  expect([false, true].map(coming => DangerSense.asks(t.campaign, 't__dead', coming))).toEqual([false, true]);
  return t;
};
const read = (t: Tiny) => ({ gold: t.gold.map(a => a.label), said: t.glance.continuance?.said });
describe('a way on held by a fight that is only heard', () => {
  it('is said to be the way on, at a risk, where nothing else is left', async () => {
    expect(read(await down(heard()))).toEqual({ gold: [], said: 'Your aim\'s way on is to the pit, at a risk.' });
  });
  it('is passed by for a room beside it with no such fight', async () => {
    expect(read(await down(heard(recess('hall')))).gold).toEqual(['To the south recess']);
  });
  it('is turned back from to a room not yet seen, and the page says why', async () => {
    expect(read(await down(heard(recess('passage'))))).toEqual({ gold: ['To the passage'],
      said: 'In the pit is a fight you could fall in. Not yet seen: the south recess.' });
  });
  // Turned back from it over and over, the way there led once already and not again (OR-12839, the held census on s0's
  // cleric): "the barrow under the beeches is still to be explored" had been said, every room of it seen but that one.
  it('is what the page says still, once it has been turned back from', async () => {
    const t = (await Tiny.start(heard(), { horizon: ['probing', 'inhabitants', 'belongings', 'conflict'] }))
      .follow('bottom'), said: (string | undefined)[] = [];
    for (const way of ['Into the hold', 'To the hall', 'To the passage', 'To the hall', 'To the passage']) {
      await t.play(way); said.push(read(t).said);
    }
    expect(said.slice(1)).toEqual(['Your aim\'s way on is to the pit, at a risk.',
      'Your aim\'s way goes on by the pit, at a risk.', 'Your aim\'s way on is to the pit, at a risk.',
      'Your aim\'s way goes on by the pit, at a risk.']);
  });
});
