import { describe, expect, it } from 'bun:test';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Tiny } from '../support/tiny';

// Where the aim's fight is beyond the company and whoever would go along is in the town, the way out to them leads
// before the ways on to the unseen (OR-10869; test/gold-rounds-c, a warrior of talirawe: at the adit's mouth, told to
// ask Thamior in the town, she had been led back in, out again, in again, and then nowhere).
const row = (more = '') => `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors.
  Place workings "the workings" is site.
  Place mouth "the adit mouth" is room within workings outdoors.
  Place adit "the adit" is room within workings underground.
  Place stope "the stope" is room within workings underground.
  Place hall "the troll's hall" is room within workings underground.
  Place ford "the ford" is room outdoors.
  Passage lane "the lane" is path between green and ford taking 10 minutes.
  Passage track "the track" is path between ford and mouth taking 10 minutes.
  Passage way_in "the way in" is path between mouth and adit.
  Passage drift "the drift" is path between adit and stope.
  Passage arch "the arch" is path between adit and hall.
  Person hob "Hob" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Person troll "the troll" at hall { Role "a troll". Species troll. Level 6. }
  Entity named: fact "Holm keeps a green, where hands are hired.".
  Initially Assert established(named). Initially Assert knows(party, named). Initially Assert leadsTo(named, green).
  Initially Assert willing(hob, party). Initially Set hire(hob) to 0.
  Objective slay when not dead(troll) toward troll "Put down {troll}.".
  Company party "You" of 1 at green.
  ${more}
  Goal false.`;

// The adit dark, and an hour's work in it.
const work = `
  Initially Assert unlit(adit).
  Relation walled(place). Relation levered(place). Initially Assert walled(adit).
  Action lever(actor: group, site: place) "Lever the small stones out of the wall" {
    Requires able(actor) and at(actor, site) and walled(site) and not levered(site). Time 60 minutes.
    On success { Assert levered(site). }
  }`;

describe('the way out to whoever would go along', () => {
  it('leads from a site before its ways on to the unseen', async () => {
    const t = await Tiny.start(row(), { horizon: ['conflict'], party: [{ name: 'Alma', raceId: 'human', classId: 'warrior' }] });
    t.follow('slay');
    for (const step of ['go(t__lane,t__ford)', 'go(t__track,t__mouth)', 'go(t__way_in,t__adit)', 'go(t__way_in,t__mouth)']) {
      await t.perform(step);
    }
    expect(t.glance.continuance?.said).toBe('Your aim\'s fight is beyond you alone: ask Hob, at the green, to go with you.');
    expect(t.glance.acts.map(a => a.label)).toEqual(['Out to the ford']);
    // The way there is the step, gold (OR-11544): in a deep's far hall it had stood plain, the fourth of the four.
    expect(t.gold.map(a => a.label)).toEqual(['Out to the ford']);
  }, 60000);
  // For a fight the company could win as it stands, the help is said to better it, never that it is beyond them: the
  // page had said "beyond" of foes whose own row said that they could be beaten.
  it('is said to better a fight they could win, and only of one they could not that it is beyond them', async () => {
    const said: Record<string, boolean[]> = {};
    for (const foes of ['Species goblin. Level 1. Numbers 2. Pronouns they.', 'Species goblin. Level 3.', 'Species troll. Level 6.']) {
      const t = await Tiny.start(row().replace('Species troll. Level 6.', foes).replace(/troll/g, 'beasts')
        .replace('Species beasts', 'Species troll').replace(/(Place hall .*) underground/, '$1'),
      { horizon: ['conflict'], party: [{ name: 'Alma', raceId: 'human', classId: 'warrior' }] });
      const why = t.follow('slay').glance.continuance!.said!.split(':')[0]!;
      (said[why] ??= []).push(DangerSense.beyond(t.campaign, 't__beasts'));
    }
    expect(said).toEqual({ 'Your aim\'s fight would go better with someone beside you': [false],
      'Your aim\'s fight is beyond you alone': [true, true] });
  }, 60000);
  // Nor does an hour's work there keep them, that the light would give out in the middle of.
  it('leads before a long work the light will not last through', async () => {
    const t = await Tiny.start(row(work), { horizon: ['conflict', 'belongings'],
      party: [{ name: 'Alma', raceId: 'human', classId: 'warrior' }] });
    t.follow('slay');
    for (const step of ['go(t__lane,t__ford)', 'go(t__track,t__mouth)', 'go(t__way_in,t__adit)',
      'light_item(t__party_1__torch)', 'go(t__drift,t__stope)', 'go(t__drift,t__adit)', 'wait']) { await t.perform(step); }
    expect(t.glance.continuance?.said).toContain('ask Hob, at the green, to go with you');
    // Out in one row, as every walk over ground already walked is (AimMeanwhile.walk).
    expect(t.glance.acts.map(a => a.label)).toEqual(['Out to the ford']);
    expect(t.gold.map(a => a.label)).toEqual(['Out to the ford']);
  }, 60000);
  // One alone goes in with whoever stands at the way in and would go along, asked before and not after (OR-11319): four
  // led lives of sixteen had gone down past them, met what was there, come straight back up and asked.
  const at = (hob: string) => row()
    .replace('"Hob" at green', `"Hob" at ${hob}`).replace('Person troll "the troll" at hall { Role "a troll". Species troll. Level 6. }', '')
    .replace('Objective slay when not dead(troll) toward troll "Put down {troll}."', 'Thing cup "a cup" at hall { State kept "A cup.". }\n  '
      + 'Objective cup when at(cup, hall) toward workings "Find the cup, in the workings."');
  const seeking = async (kyr: string) => (await Tiny.start(kyr, { horizon: ['conflict', 'probing', 'belongings'],
    party: [{ name: 'Alma', raceId: 'human', classId: 'warrior' }] })).follow('cup');
  it('is not gone past: one alone is led to ask whoever waits at the way in, before going in', async () => {
    const led = async (hob: string) => (await seeking(at(hob))).perform('go(t__lane,t__ford)');
    const met = await led('ford');
    expect(met.glance.continuance?.said).toBe('Before you go in alone, ask Hob, at the ford, to go with you.');
    expect(met.gold.map(a => a.label)).toEqual(['Talk to Hob']);
    // With them along, in; and with nobody here, in: nobody is gone back for.
    await met.perform('recruit(t__hob)');
    expect(met.gold.map(a => a.exit)).toEqual(['exit:t__mouth']);
    expect((await led('green')).gold.map(a => a.exit)).toEqual(['exit:t__mouth']);
  }, 60000);
  // So in a house an hour from the way in at most, before the gold leads out of it: led to the stones over the town, a
  // warrior was told there that nothing was open to one alone, and led straight back down to ask (OR-12449). From a
  // town across the country the setting out is not held up for it. The row opens on the asking, before what else
  // there is to hear of them.
  it('is asked in the town under the way in, and not in one a journey from it', async () => {
    const towers = `Entity seen: fact "a light is seen in the tower".
      Topic hob_towers with hob "Ask {hob} about the towers" when not knows(party, seen) once {
        Says "'There is a light in it some nights,' says {hob}.". On discuss { Assert knows(party, seen). } }
      Goal false.`;
    const up = at('green').replace('at(cup, hall) toward workings "Find the cup, in the workings."', 'not at(party, ford) toward ford "Go up to the ford."');
    const near = await seeking(up.replace('Goal false.', towers));
    expect(near.glance.continuance?.said).toBe('Before you go in alone, ask Hob, at the green, to go with you.');
    expect(near.gold.map(a => a.for)).toEqual(['recruit(t__hob)']);
    await near.perform('recruit(t__hob)');
    expect(near.gold.map(a => a.exit)).toEqual(['exit:t__ford']);
    const far = await seeking(up.replace(/taking 10 minutes/g, 'taking 90 minutes'));
    expect(far.gold.map(a => a.exit)).toEqual(['exit:t__ford']);
  }, 60000);
});
