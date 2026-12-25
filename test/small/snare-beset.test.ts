import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A snare on the way on is seen to only where nothing would fall on whoever stays to do it (OR-8125): a mage of s4 and
// her friend, come down to a shaft's bottom where the ghouls of the next room had come too, were led to push the switch
// in with a pole, and the ghouls fell on them; the way back up stood second. Beside a band that lets whoever stays be,
// however its fight would go, the snare is still the step (the goblins of talirawe's adit).
type Temper = 'savage' | 'wary';
const works = (beset?: Temper) => `
  Place moor "the moor" is room at 0, 0 outdoors.
  Place works "the workings" is site at 0, 1.
  Place mouth "the mouth" is room within works at 0, 1 outdoors.
  Place shaft "the shaft bottom" is room within works at 0, 2 indoors.
  Place hall "the hall" is room within works at 0, 3 indoors.
  Place den "the den" is room within works at 1, 2 indoors.
  Passage track "the track" is path between moor and mouth.
  Passage way_in "the way in" is path between mouth and shaft.
  Passage run "the run" is path between shaft and hall.
  Hazard blade "A scything blade" means "Deal (3d6) physical damage to ally unless dexterity save against (12).".
  Thing switch "the hidden switch" on run is scenery {
    State set dangerous "A boss is set in the wall where a hand would find it.".
    State sprung "The switch has gone off, on nothing.".
    Hurts with blade when set then sprung.
    Change push "Push the switch in with the pole's end, standing clear" from set to sprung.
  }
  Initially Assert state(switch, set).
  ${beset ? `Person ogre "the ogre" at den { Role "an ogre". Species ogre. Level 6. Temperament ${beset}. }
  Initially Assert drawable(ogre).` : ''}
  Thing jar "the jar of day" at hall { State kept "A jar stands sealed.". }
  Relation brought(entity).
  Objective find when not brought(jar) toward jar "Find the jar of day, down in {works}.".
  Company party "You" of 1 at mouth.
  Goal false.`;
const party = [{ name: 'Alma', raceId: 'human' as const, classId: 'warrior' as const }];
const come = async (beset?: Temper): Promise<Tiny> => {
  const t = await Tiny.start(works(beset), { party, horizon: ['conflict', 'probing', 'inhabitants'] });
  t.follow('find');
  await t.perform('go(t__way_in,t__shaft)');
  if (beset) {
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: { kind: 'call', name: 'at', args: ['t__ogre', 't__shaft'] } }]));
    t.campaign.refreshProjection();
  }
  return t.look();
};
const led = (t: Tiny) => t.glance.acts.map(a => `${a.why} ${a.label}`);

describe('a snare on the way on', () => {
  it('is seen to, in gold, where nothing else stands by', async () => {
    const t = await come();
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/switch/)]);
  });
  it('is left be with a band there that would fall on whoever stays: the way back leads', async () => {
    const t = await come('savage');
    expect(led(t)[0]).toMatch(/^retreat .*mouth/);
    expect(t.gold).toEqual([]);
  });
  it('is seen to beside a wary band, which falls on nobody who stays', async () => {
    const t = await come('wary');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/switch/)]);
  });
});
