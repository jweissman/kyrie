import { describe, expect, it } from 'bun:test';
import { SceneTold } from '../../src/frame/scene-told';
import { Tiny } from '../support/tiny';

// A way shut that opens once a count is run down, and what runs it (WayClears, AimClears; OR-13050). A level under
// water, its sluice at the head of the workings and its pumps two rooms on; the edge of the water past them.
const works = `
  Place works "the old cisterns" is site.
  Place sluice "the sluice" is room within works indoors.
  Place wheel "the great wheel" is room within works indoors.
  Place edge "the landing" is room within works indoors.
  Place hall "the drowned hall" is room within works indoors.
  Passage race "the race" is stair between sluice and wheel taking 1 minutes.
  Passage steps "the steps" is stair between wheel and edge taking 1 minutes.
  Measure water(place). Measure drawn(place).
  Initially Set water(hall) to 4.
  Passage walkway "the walkway" is path between edge and hall taking 1 minutes
    opening when water(hall) <= 3 "Black water fills the hall to its roof."
    opening when water(hall) == 0 "The water still stands deep between the pillars.".
  Thing gate "the sluice-gate" at sluice {
    State shut "The sluice-gate is shut.". State open "The sluice-gate is open.".
    Change open "Swing the sluice-gate across" from shut to open.
  }
  Thing rods "the pump-rods" at wheel {
    State slack "The pump-rods hang slack.". State engaged "The pump-rods rise and fall.".
    Change engage "Couple the pump-rods" from slack to engaged.
  }
  Rule pumping when state(gate, open) and state(rods, engaged) and water(hall) > 0 and drawn(wheel) < watch(clock) {
    Decrease water(hall) by 1. Set drawn(wheel) to watch(clock).
  }
  Company party "You" of 1 at sluice.
  Relation brought(group).
  Objective glass when not brought(party) toward works "Bring the reading-glass up out of {works}.".
  Goal false.`;
const start = async (kyr = works, packages = ['needs', 'probing']) =>
  (await Tiny.start(kyr, { horizon: packages })).follow('glass');
const golds = (t: Tiny) => t.gold.map(a => a.label);
const said = (t: Tiny) => SceneTold.wanted(t.glance).join(' ');

describe('a way that something set going clears', () => {
  it('leads to each of its works, the nearest first, waits beside it, and goes on in', async () => {
    const t = await start(), acts: string[] = [], why: string[] = [];
    for (let n = 0; n < 14 && t.where() !== 't__hall' && t.gold.length; n++) {
      const [act] = t.gold;
      acts.push(act!.label); why.push(said(t));
      await t.perform(act!.command ?? act!.choice);
    }
    expect(acts).toEqual(['To the great wheel', 'To the landing', 'To the great wheel', 'Look at the pump-rods',
      'To the sluice', 'Look at the sluice-gate', 'To the landing', 'Wait an hour', 'To the drowned hall']);
    expect(why.slice(2)).toEqual([
      'The walkway: black water fills the hall to its roof '
        + 'To clear the way to the drowned hall, see to the pump-rods, at the great wheel.',
      'To clear the way to the drowned hall, see to the pump-rods.',
      'To clear the way to the drowned hall, see to the sluice-gate, at the sluice.',
      'To clear the way to the drowned hall, see to the sluice-gate.',
      'The way on, to the drowned hall, will be open in 30 minutes.',
      'The walkway: the water still stands deep between the pillars '
        + 'The way on, to the drowned hall, will be open in 30 minutes. Wait for it here.', '']);
  });
  it('says that what opens it is to be found, where a part of its works is not known', async () => {
    const t = await start(works.replace(/ {2}Passage race .*\n/, '').replace('of 1 at sluice', 'of 1 at wheel'));
    await t.play('To the landing');
    const why = 'What would open the way to the drowned hall is still to be found.';
    expect([golds(t), t.glance.continuance]).toEqual([[], { kind: 'frontier', said: why }]);
    // And from the next room, all else seen; on each page after, in short.
    const told: string[] = [];
    for (const to of ['great wheel', 'landing', 'great wheel']) { await t.play(`To the ${to}`); told.push(said(t)); }
    expect(told.map(x => x.includes(why))).toEqual([true, true, true]);
  });
  // Something there that will not let the company stand and wait: both said, and what to do (P74 of that run).
  it('says how long, and that it is no place to wait, beside a threat', async () => {
    const going = works.replace('State shut "The sluice-gate is shut.". State open "The sluice-gate is open.".',
      'State open "The sluice-gate is open.". State shut "The sluice-gate is shut.".')
      .replace('State slack "The pump-rods hang slack.". State engaged "The pump-rods rise and fall.".',
        'State engaged "The pump-rods rise and fall.". State slack "The pump-rods hang slack.".');
    const t = await start(`${going}
      Person weed "the water elemental" at edge { Role "what lives in the water". Species wolf. Level 6. Lair edge.
        Temperament territorial. }`, ['needs', 'probing', 'inhabitants']);
    await t.play('To the great wheel', 'To the landing');
    expect(t.screen.warned?.by).toBe('the water elemental');
    expect(said(t)).toMatch(new RegExp('The way on, to the drowned hall, will be open in [2-4]0 minutes\\. '
      + 'The water elemental will not let you wait here: fight it, or wait somewhere else\\.'));
    expect(golds(t)).toEqual([]);
  });
});
