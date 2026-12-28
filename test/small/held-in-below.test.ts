import { describe, expect, it } from 'bun:test';
import { AimAside } from '../../src/presentation/aim-aside';
import { AimGrown } from '../../src/presentation/aim-grown';
import { CompanyLodging } from '../../src/presentation/company-lodging';
import { GlanceLeads } from '../../src/presentation/glance-leads';
import { GlancePage } from '../../src/presentation/glance-page';
import { LevelEarned } from '../support/level-earned';
import { Tiny } from '../support/tiny';

// A company whose one way out of a place under the ground goes through what is beyond it (WayPast, OR-13190). At the
// bottom of the old workings, mud elementals come to the foot of the winze behind them, a mage and his three were told
// for thirteen pages to sleep under a roof first, and led on between the long haulage and a sealed stair whose keeper
// had turned them back, till nothing was led at all; a row on the page would have taken them through unseen.
const under = `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place works "the old workings" is site.
  Place head "the head of the winze" is room within works underground.
  Place foot "the foot of the winze" is room within works underground 1 down.
  Place haulage "the haulage way" is room within works underground 1 down.
  Place farther "the long haulage" is room within works underground 1 down.
  Place seal "the sealed stair" is room within works underground 1 down.
  Place den "the den" is room within works underground 3 down.
  Place drowned "the drowned stair" is room within works underground 2 down.
  Passage adit "the adit" is path between green and head taking 10 minutes.
  Passage winze "the winze" is path between head and foot.
  Passage gap "the gap" is path between foot and haulage.
  Passage drift "the drift" is path between haulage and farther.
  Passage arch "the arch" is path between farther and seal.
  Passage stair "the stair" is path between seal and drowned.
  Person mud "the mud elementals" at den { Role "what lies in the wet". Species ghoul. Numbers 5. Level 6.
    Temperament savage. Lair foot. }
  Rule behind_them when at(party, farther) once { Retract at(mud, den). Assert at(mud, foot). }
  Person hauler "the old hauler" at seal { Role "an automaton". Species rat. Numbers 1. Level 1.
    Temperament territorial. Lair seal. Warns "The old hauler turns its head.". }
  Company party "You" of 2 at green.
  Initially Set quantity(party, rations) to 6.
  Goal false.`;
// Nothing of the place left to see, the aim the way home, and they met on the way in.
const home = 'Objective home when not at(party, green) toward green "Get home.". Goal false.';
const two = (classId: 'thief' | 'warrior') => ['Wenna', 'Thea'].map((name, n) =>
  ({ name, raceId: 'human' as const, classId: n ? classId : 'warrior' as const, outfit: 'own' as const }));
const go = async (t: Tiny, ...to: string[]) => {
  for (const place of to) {
    await t.perform(t.screen.exits.find(e => e.destination.id === `t__${place}`)!.acts.find(a => a.does === 'go')!.command!);
    expect(t.where()).toBe(`t__${place}`);
  }
};
const below = async (classId: 'thief' | 'warrior', goal?: string) => {
  const t = await Tiny.start(goal ? under.replace(/^.*drowned.*$/gm, '').replace('Goal false.', goal)
    .replace('at den {', 'at foot {').replace('Temperament savage', 'Temperament territorial') : under, { party: two(classId), seed: 'shock0',
    horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants'] });
  await go(t, 'head', 'foot', 'haulage', 'farther', 'seal', 'farther');
  return t;
};
const led = (t: Tiny) => t.glance.acts.map(a => a.label), out = 'The way out is by the foot of the winze, ';
describe('a company held in below by what is beyond it', () => {
  it('is led to the way out, and not back in to whoever turned it away', async () => {
    const t = await below('thief');
    expect([led(t), t.gold, t.glance.need?.some(n => n.startsWith(out))]).toEqual([['To the haulage way'], [], true]);
  });
  it('is led through unseen where one of it moves quietly, at the odds its row says', async () => {
    const t = await below('thief');
    await go(t, 'haulage');
    expect(led(t)[0]).toMatch(/^Steal through the foot of the winze to the head of the winze · /);
    expect([t.gold, t.glance.need?.some(n => n.startsWith(out))]).toEqual([[], true]);
  });
  it('is led to the door itself where none does, plain', async () => {
    const t = await below('warrior');
    await go(t, 'haulage');
    expect([led(t)[0], t.gold]).toEqual(['To the foot of the winze', []]);
  });
  // "A night under a roof first, for you are ready for level 2": the only roof lay past them.
  it('is told of no bed that only lies past it, nor of anything still to be found, and of a day waited for still', async () => {
    const t = await below('warrior', home);
    const page = new GlancePage(t.campaign, t.screen, undefined, { kept: [], known: false, changed: [] });
    const said = `${out}where the mud elementals are.`, day = 'Your aim waits for the third day.';
    const told = (stands: string) => GlanceLeads.past({ acts: [], continuance: { kind: 'frontier', said: stands } }, page)
      .continuance;
    LevelEarned.by(t.campaign);
    for (const stands of [`The foot of the winze: ${AimGrown.first(CompanyLodging.earned(t.campaign))}`, AimAside.unfound]) {
      expect(told(stands)).toMatchObject({ kind: 'led', said });
    }
    expect(told(day)).toMatchObject({ kind: 'frontier', said: day });
    t.follow('home');
    expect([led(t), t.glance.need]).toEqual([['To the haulage way'], [said]]);
  });
});
